import assert from "node:assert/strict";
import test from "node:test";
import { buildSystemPrompt, cleanForSpeech } from "../src/speech.js";

test("System prompt carries the Italian date and time", () => {
  const prompt = buildSystemPrompt(new Date("2026-12-30T17:30:00Z"));
  assert.match(prompt, /mercoledì 30 dicembre 2026/);
  assert.match(prompt, /18:30/);
});

test("Speech cleanup strips markdown and spells out powers", () => {
  assert.equal(
    cleanForSpeech("**Risultato:** e^x, vedi [qui](https://example.com)"),
    "Risultato: e elevato a x, vedi qui",
  );
});
