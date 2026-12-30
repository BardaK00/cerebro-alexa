import assert from "node:assert/strict";
import test from "node:test";
import { askAi, configuredModels, DEFAULT_MODELS } from "../src/groq.js";

test("Default and configured Groq models are deduplicated", () => {
  assert.deepEqual(configuredModels({}), DEFAULT_MODELS);
  assert.deepEqual(
    configuredModels({
      GROQ_MODEL: "model-a",
      GROQ_FALLBACK_MODELS: "model-b, model-a,model-c",
    }),
    ["model-a", "model-b", "model-c"],
  );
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
    assert.deepEqual(models, DEFAULT_MODELS);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("History is sanitized and limited before calling Groq", async () => {
  const originalFetch = globalThis.fetch;
  let payload;
  globalThis.fetch = async (_url, options) => {
    payload = JSON.parse(options.body);
    return Response.json({ choices: [{ message: { content: "ok" } }] });
  };
  try {
    await askAi(
      { GROQ_API_KEY: "test", GROQ_MODEL: "model-a" },
      "domanda",
      [["bad"], ["q1", "a1"], ["q2", "a2"], ["q3", "a3"], ["q4", "a4"], ["q5", "a5"]],
    );
    assert.deepEqual(
      payload.messages.map((message) => message.content).slice(1),
      ["q2", "a2", "q3", "a3", "q4", "a4", "q5", "a5", "domanda"],
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Missing Groq key fails without a network call", async () => {
  await assert.rejects(() => askAi({}, "ciao", []), /Groq key missing/);
});
