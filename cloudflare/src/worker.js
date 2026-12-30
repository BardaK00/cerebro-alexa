import { handleEnvelope } from "./alexa.js";
import { verifyAlexaRequest } from "./alexa-verify.js";

export { handleEnvelope } from "./alexa.js";
export { verifyAlexaRequest } from "./alexa-verify.js";
export { askAi } from "./groq.js";
export { buildSystemPrompt, cleanForSpeech } from "./speech.js";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "GET" && url.pathname === "/health") {
      return new Response("ok");
    }
    if (request.method !== "POST" || url.pathname !== "/alexa") {
      return new Response("not found", { status: 404 });
    }
    const rawBody = new Uint8Array(await request.arrayBuffer());
    if (!rawBody.length || rawBody.length > 131072) {
      return new Response("bad request", { status: 400 });
    }
    try {
      const envelope = await verifyAlexaRequest(request, rawBody, env);
      return handleEnvelope(envelope, env);
    } catch {
      return new Response("unauthorized", { status: 401 });
    }
  },
};
