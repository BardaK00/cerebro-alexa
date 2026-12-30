import assert from "node:assert/strict";
import test from "node:test";
import { askAi, buildSystemPrompt, cleanForSpeech, handleEnvelope } from "../src/worker.js";

test("Launch response keeps session open", async () => {
  const response = await handleEnvelope({ request: { type: "LaunchRequest" } }, {});
  const body = await response.json();
  assert.match(body.response.outputSpeech.text, /Cerebro attivo/);
  assert.equal(body.response.shouldEndSession, false);
});

test("Groq free model fallbacks are tried in order", async () => {
  const originalFetch = globalThis.fetch;
  const models = [];
  globalThis.fetch = async (_url, options) => {
    models.push(JSON.parse(options.body).model);
    if (models.length < 3) return new Response("limited", { status: 429 });
    return Response.json({ choices: [{ message: { content: "Terzo modello ok" } }] });
  };
  try {
    assert.equal(await askAi({ GROQ_API_KEY: "test" }, "ciao", []), "Terzo modello ok");
    assert.deepEqual(models, [
      "openai/gpt-oss-120b",
      "qwen/qwen3.8-27b",
      "openai/gpt-oss-20b",
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("System prompt carries the Italian date and time", () => {
  // 2026-12-31 23:30 UTC is already 2027-01-01 00:30 in Rome.
  const prompt = buildSystemPrompt(new Date("2026-12-31T23:30:00Z"));
  assert.match(prompt, /1 gennaio 2027/);
  assert.match(prompt, /00:30/);
});

test("Speech cleanup strips markdown and spells out powers", () => {
  assert.equal(
    cleanForSpeech("L'integrale di **e^x** è e^x + c. Vedi [qui](https://example.com)"),
    "L'integrale di e elevato a x è e elevato a x + c. Vedi qui",
  );
});
