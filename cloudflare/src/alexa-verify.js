const certCache = new Map();

function b64ToBytes(value) {
  const clean = value.replace(/\s/g, "");
  const binary = atob(clean);
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}

function bytesEqual(a, b) {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

// Minimal ASN.1 DER reader, enough for X.509 certificates.
function readNode(bytes, offset = 0) {
  let pos = offset;
  const first = bytes[pos++];
  const tagClass = first & 0xc0;
  const constructed = Boolean(first & 0x20);
  let tag = first & 0x1f;
  if (tag === 0x1f) {
    tag = 0;
    let b;
    do {
      b = bytes[pos++];
      tag = (tag << 7) | (b & 0x7f);
    } while (b & 0x80);
  }
  let length = bytes[pos++];
  if (length & 0x80) {
    const count = length & 0x7f;
    if (!count || count > 4) throw new Error("DER length");
    length = 0;
    for (let i = 0; i < count; i++) length = (length << 8) | bytes[pos++];
  }
  const start = pos;
  const end = start + length;
  if (end > bytes.length) throw new Error("DER bounds");
  return {
    tagClass,
    constructed,
    tag,
    start,
    end,
    raw: bytes.slice(offset, end),
    value: bytes.slice(start, end),
    next: end,
  };
}

function children(node) {
  const out = [];
  let pos = node.start;
  // node.value is a slice; reconstruct absolute positions from raw offset.
  const rawHeader = node.raw.length - node.value.length;
  const base = node.start - rawHeader;
  while (pos < node.end) {
    const child = readNode(node.raw, pos - base);
    child.start += base;
    child.end += base;
    child.next += base;
    out.push(child);
    pos = child.next;
  }
  return out;
}

function oidString(bytes) {
  if (!bytes.length) return "";
  const parts = [Math.floor(bytes[0] / 40), bytes[0] % 40];
  let value = 0;
  for (let i = 1; i < bytes.length; i++) {
    value = (value << 7) | (bytes[i] & 0x7f);
    if (!(bytes[i] & 0x80)) {
      parts.push(value);
      value = 0;
    }
  }
  return parts.join(".");
}

function parseTime(node) {
  const s = new TextDecoder().decode(node.value);
  let year, rest;
  if (node.tag === 23) {
    // UTCTime YYMMDDHHMMSSZ
    const yy = Number(s.slice(0, 2));
    year = yy >= 50 ? 1900 + yy : 2000 + yy;
    rest = s.slice(2);
  } else {
    year = Number(s.slice(0, 4));
    rest = s.slice(4);
  }
  const m = rest.match(/^(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})/);
  if (!m) throw new Error("cert time");
  return Date.UTC(year, Number(m[1]) - 1, Number(m[2]), Number(m[3]), Number(m[4]), Number(m[5]));
}

function parseCertificate(der) {
  const cert = readNode(der);
  const parts = children(cert);
  if (parts.length !== 3) throw new Error("cert parts");
  const [tbs, sigAlgNode, sigBits] = parts;
  const tbsParts = children(tbs);
  let i = 0;
  if (tbsParts[0].tagClass === 0x80 && tbsParts[0].tag === 0) i = 1; // version [0]
  i += 2; // serial number and signature algorithm
  const issuer = tbsParts[i++];
  const validity = children(tbsParts[i++]);
  const subject = tbsParts[i++];
  const spki = tbsParts[i++];

  const sigAlg = oidString(children(sigAlgNode)[0].value);
  if (sigBits.value[0] !== 0) throw new Error("cert signature bits");
  const signature = sigBits.value.slice(1);

  // Extensions are [3] explicit in TBSCertificate.
  const dnsNames = [];
  for (let j = i; j < tbsParts.length; j++) {
    const part = tbsParts[j];
    if (part.tagClass === 0x80 && part.tag === 3) {
      const seq = children(part)[0];
      for (const ext of children(seq)) {
        const fields = children(ext);
        if (oidString(fields[0].value) !== "2.5.29.17") continue;
        const sanBytes = fields[fields.length - 1].value;
        const sanSeq = readNode(sanBytes);
        for (const name of children(sanSeq)) {
          if (name.tagClass === 0x80 && name.tag === 2) {
            dnsNames.push(new TextDecoder().decode(name.value));
          }
        }
      }
    }
  }

  return {
    der,
    tbs: tbs.raw,
    sigAlg,
    signature,
    issuer: issuer.raw,
    subject: subject.raw,
    spki: spki.raw,
    notBefore: parseTime(validity[0]),
    notAfter: parseTime(validity[1]),
    dnsNames,
  };
}

const HASH_BY_OID = {
  "1.2.840.113549.1.1.11": "SHA-256", // sha256WithRSAEncryption
  "1.2.840.113549.1.1.12": "SHA-384",
  "1.2.840.113549.1.1.13": "SHA-512",
  "1.2.840.10045.4.3.2": "SHA-256", // ecdsa-with-SHA256
  "1.2.840.10045.4.3.3": "SHA-384",
  "1.2.840.10045.4.3.4": "SHA-512",
};

async function importSpki(spki, hash) {
  // Try RSA first, then ECDSA curves.
  try {
    return await crypto.subtle.importKey(
      "spki",
      spki,
      { name: "RSASSA-PKCS1-v1_5", hash },
      false,
      ["verify"],
    );
  } catch {
    // Try ECDSA below.
  }
  for (const namedCurve of ["P-256", "P-384", "P-521"]) {
    try {
      return await crypto.subtle.importKey(
        "spki",
        spki,
        { name: "ECDSA", namedCurve },
        false,
        ["verify"],
      );
    } catch {
    // Try ECDSA below.
  }
  }
  throw new Error("unsupported public key");
}

async function verifyWithSpki(spki, hash, signature, data) {
  const key = await importSpki(spki, hash);
  const algorithm =
    key.algorithm.name === "ECDSA"
      ? { name: "ECDSA", hash }
      : { name: "RSASSA-PKCS1-v1_5" };
  return crypto.subtle.verify(algorithm, key, signature, data);
}

function parsePemChain(pem) {
  const blocks = [...pem.matchAll(/-----BEGIN CERTIFICATE-----([\s\S]*?)-----END CERTIFICATE-----/g)];
  if (!blocks.length || blocks.length > 8) throw new Error("cert chain");
  return blocks.map((b) => parseCertificate(b64ToBytes(b[1])));
}

async function loadCertChain(url) {
  const cached = certCache.get(url);
  if (cached && cached.expires > Date.now()) return cached.certs;
  const response = await fetch(url, { redirect: "error" });
  if (!response.ok) throw new Error("cert download");
  const pem = await response.text();
  if (pem.length > 65536) throw new Error("cert too large");
  const certs = parsePemChain(pem);
  certCache.set(url, { certs, expires: Date.now() + 6 * 60 * 60 * 1000 });
  return certs;
}

export async function verifyAlexaRequest(request, rawBody, env) {
  const certUrl = request.headers.get("SignatureCertChainUrl") || "";
  const signature256 = request.headers.get("Signature-256") || "";
  if (!certUrl || !signature256) throw new Error("missing signature headers");

  const url = new URL(certUrl);
  const normalizedPath = url.pathname.replace(/\/{2,}/g, "/");
  if (
    url.protocol !== "https:" ||
    url.hostname.toLowerCase() !== "s3.amazonaws.com" ||
    (url.port && url.port !== "443") ||
    url.username ||
    url.password ||
    !normalizedPath.startsWith("/echo.api/")
  ) {
    throw new Error("bad cert url");
  }
  const fetchUrl = `https://s3.amazonaws.com${normalizedPath}`;
  const certs = await loadCertChain(fetchUrl);
  const now = Date.now();

  for (const cert of certs) {
    if (now < cert.notBefore || now > cert.notAfter) throw new Error("cert validity");
  }
  if (!certs[0].dnsNames.includes("echo-api.amazon.com")) {
    throw new Error("cert SAN");
  }
  // Each certificate must be signed by the next one in the chain fetched
  // from Amazon's own echo.api bucket over validated HTTPS.
  for (let i = 0; i < certs.length - 1; i++) {
    const cert = certs[i];
    const issuer = certs[i + 1];
    if (!bytesEqual(cert.issuer, issuer.subject)) throw new Error("cert issuer");
    const hash = HASH_BY_OID[cert.sigAlg];
    if (!hash) throw new Error("cert signature algorithm");
    const ok = await verifyWithSpki(issuer.spki, hash, cert.signature, cert.tbs);
    if (!ok) throw new Error("cert chain signature");
  }

  const bodyOk = await verifyWithSpki(
    certs[0].spki,
    "SHA-256",
    b64ToBytes(signature256),
    rawBody,
  );
  if (!bodyOk) throw new Error("request signature");

  const envelope = JSON.parse(new TextDecoder().decode(rawBody));
  const timestamp = Date.parse(envelope?.request?.timestamp || "");
  if (!Number.isFinite(timestamp) || Math.abs(Date.now() - timestamp) > 150000) {
    throw new Error("request timestamp");
  }
  const applicationId =
    envelope?.context?.System?.application?.applicationId ||
    envelope?.session?.application?.applicationId;
  if (!env.ALEXA_SKILL_ID || applicationId !== env.ALEXA_SKILL_ID) {
    throw new Error("application id");
  }
  return envelope;
}

