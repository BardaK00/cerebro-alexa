import { buildSystemPrompt, cleanForSpeech } from "./speech.js";

export const DEFAULT_MODELS = [
  "openai/gpt-oss-120b",
  "qwen/qwen3.8-27b",
  "openai/gpt-oss-20b",
];

const MODEL_TIMEOUTS_MS = [3200, 2000, 2000];
const MAX_HISTORY_TURNS = 4;
const MAX_ANSWER_CHARS = 1800;

export function configuredModels(env = {}) {
  const configured = [env.GROQ_MODEL, ...(env.GROQ_FALLBACK_MODELS || "").split(",")]
    .map((model) => model?.trim())
    .filter(Boolean);
  return [...new Set(configured.length ? configured : DEFAULT_MODELS)];
}

function validHistory(history) {
  if (!Array.isArray(history)) return [];
  return history
    .filter(
      (turn) =>
        Array.isArray(turn) &&
        turn.length === 2 &&
        turn.every((text) => typeof text === "string" && text.trim()),
    )
    .slice(-MAX_HISTORY_TURNS);
}

async function postJson(url, payload, headers, timeoutMs) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) throw new Error(`provider ${response.status}`);
  return response.json();
}

async function askGroq(env, question, history, model, timeoutMs) {
  if (!env.GROQ_API_KEY) throw new Error("Groq key missing");

  const messages = [{ role: "system", content: buildSystemPrompt() }];
  for (const [user, assistant] of validHistory(history)) {
    messages.push({ role: "user", content: user });
    messages.push({ role: "assistant", content: assistant });
  }
  messages.push({ role: "user", content: question });

  const data = await postJson(
    "https://api.groq.com/openai/v1/chat/completions",
    {
      model,
      messages,
      max_tokens: 350,
      temperature: 0.7,
    },
    { Authorization: `Bearer ${env.GROQ_API_KEY}` },
    timeoutMs,
  );
  return (data?.choices?.[0]?.message?.content || "").trim();
}

export async function askAi(env, question, history) {
  const errors = [];

  for (const [index, model] of configuredModels(env).entries()) {
    try {
      const timeoutMs = MODEL_TIMEOUTS_MS[index] || 2000;
      const answer = await askGroq(env, question, history, model, timeoutMs);
      if (answer) return cleanForSpeech(answer).slice(0, MAX_ANSWER_CHARS);
      errors.push(`${model}: empty answer`);
    } catch (error) {
      const message = error?.message || "provider error";
      errors.push(`${model}: ${message}`);
      console.error(JSON.stringify({ event: "groq_model_failed", model, error: message }));
    }
  }

  throw new Error(errors.join(", "));
}
