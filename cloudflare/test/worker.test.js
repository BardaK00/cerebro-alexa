import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import worker, { verifyAlexaRequest } from "../src/worker.js";

test("Health endpoint responds only to GET", async () => {
  const ok = await worker.fetch(new Request("https://example.com/health"), {});
  assert.equal(ok.status, 200);
  assert.equal(await ok.text(), "ok");

  const wrongMethod = await worker.fetch(
    new Request("https://example.com/health", { method: "POST" }),
    {},
  );
  assert.equal(wrongMethod.status, 404);
});

test("Unknown routes and unsigned Alexa requests are rejected", async () => {
  const unknown = await worker.fetch(new Request("https://example.com/nope"), {});
  assert.equal(unknown.status, 404);

  const unsigned = await worker.fetch(
    new Request("https://example.com/alexa", { method: "POST", body: "{}" }),
    {},
  );
  assert.equal(unsigned.status, 401);
});

test("Alexa verification rejects missing signature headers", async () => {
  await assert.rejects(
    () =>
      verifyAlexaRequest(
        new Request("https://example.com/alexa", { method: "POST" }),
        new Uint8Array(),
        {},
      ),
    /missing signature headers/,
  );
});

test("Interaction model contains the Cerebro invocation and AskIntent", async () => {
  const model = JSON.parse(
    await readFile(
      new URL("../../skill-package/interactionModels/custom/it-IT.json", import.meta.url),
      "utf8",
    ),
  );
  assert.equal(model.interactionModel.languageModel.invocationName, "cerebro");
  assert.ok(
    model.interactionModel.languageModel.intents.some((intent) => intent.name === "AskIntent"),
  );
});
