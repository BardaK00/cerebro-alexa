import assert from "node:assert/strict";
import test from "node:test";
import { handleEnvelope } from "../src/alexa.js";

async function body(response) {
  return response.json();
}

test("Launch response keeps the session open and resets history", async () => {
  const result = await body(
    await handleEnvelope(
      {
        request: { type: "LaunchRequest" },
        session: { attributes: { history: [["old", "answer"]] } },
      },
      {},
    ),
  );
  assert.match(result.response.outputSpeech.text, /Cerebro attivo/);
  assert.equal(result.response.shouldEndSession, false);
  assert.deepEqual(result.sessionAttributes.history, []);
});

test("Help, stop, unknown intent, and empty question are handled", async () => {
  const help = await body(
    await handleEnvelope(
      { request: { type: "IntentRequest", intent: { name: "AMAZON.HelpIntent" } } },
      {},
    ),
  );
  assert.match(help.response.outputSpeech.text, /domanda libera/);

  const stop = await body(
    await handleEnvelope(
      { request: { type: "IntentRequest", intent: { name: "AMAZON.StopIntent" } } },
      {},
    ),
  );
  assert.equal(stop.response.shouldEndSession, true);

  const unknown = await body(
    await handleEnvelope(
      { request: { type: "IntentRequest", intent: { name: "SomethingElse" } } },
      {},
    ),
  );
  assert.match(unknown.response.outputSpeech.text, /Non ho capito/);

  const empty = await body(
    await handleEnvelope(
      {
        request: {
          type: "IntentRequest",
          intent: { name: "AskIntent", slots: { query: { value: "  " } } },
        },
      },
      {},
    ),
  );
  assert.match(empty.response.outputSpeech.text, /Ripetila/);
});

test("Closing words end the session without calling the provider", async () => {
  const result = await body(
    await handleEnvelope(
      {
        request: {
          type: "IntentRequest",
          intent: { name: "AskIntent", slots: { query: { value: "basta" } } },
        },
      },
      {},
    ),
  );
  assert.equal(result.response.shouldEndSession, true);
});

test("Provider failure returns a spoken retry message", async () => {
  const result = await body(
    await handleEnvelope(
      {
        request: {
          type: "IntentRequest",
          intent: { name: "AskIntent", slots: { query: { value: "perché piove?" } } },
        },
        session: { attributes: { history: [] } },
      },
      {},
    ),
  );
  assert.match(result.response.outputSpeech.text, /non rispondono/);
  assert.equal(result.response.shouldEndSession, false);
});

test("SessionEndedRequest returns an empty Alexa response", async () => {
  const result = await body(
    await handleEnvelope({ request: { type: "SessionEndedRequest" } }, {}),
  );
  assert.deepEqual(result, { version: "1.0", response: {} });
});
