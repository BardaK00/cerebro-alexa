import { askAi } from "./groq.js";

function alexaResponse(speech, reprompt, sessionAttributes = {}) {
  const response = {
    version: "1.0",
    sessionAttributes,
    response: {
      outputSpeech: { type: "PlainText", text: speech },
      shouldEndSession: !reprompt,
    },
  };
  if (reprompt) {
    response.response.reprompt = {
      outputSpeech: { type: "PlainText", text: reprompt },
    };
  }
  return Response.json(response);
}

export async function handleEnvelope(envelope, env) {
  const request = envelope.request || {};
  const attrs = envelope.session?.attributes || {};
  const history = Array.isArray(attrs.history) ? attrs.history : [];

  if (request.type === "LaunchRequest") {
    return alexaResponse("Ciao, Cerebro attivo. Dimmi pure.", "Ti ascolto.", {
      history: [],
    });
  }
  if (request.type === "SessionEndedRequest") {
    return Response.json({ version: "1.0", response: {} });
  }
  if (request.type !== "IntentRequest") {
    return alexaResponse("Non ho capito. Prova a dirlo in un altro modo.", "Ti ascolto.", attrs);
  }

  const intent = request.intent?.name;
  if (intent === "AMAZON.HelpIntent") {
    return alexaResponse("Fammi una domanda libera. Per chiudere dì basta.", "Ti ascolto.", attrs);
  }
  if (["AMAZON.StopIntent", "AMAZON.CancelIntent", "AMAZON.NavigateHomeIntent"].includes(intent)) {
    return alexaResponse("A dopo.", null, {});
  }
  if (intent !== "AskIntent") {
    return alexaResponse("Non ho capito. Prova a dirlo in un altro modo.", "Ti ascolto.", attrs);
  }

  let question = (request.intent?.slots?.query?.value || "").trim();
  question = question.replace(/^(chiedi|domanda|dimmi)\s+/i, "").trim();
  if (!question) {
    return alexaResponse("Non ho capito la domanda. Ripetila pure.", "Ti ascolto.", attrs);
  }
  if (["grazie", "basta", "fine", "stop", "esci", "chiudi"].includes(question.toLowerCase())) {
    return alexaResponse("Va bene, chiudo. A dopo.", null, {});
  }

  try {
    const answer = await askAi(env, question, history);
    const nextHistory = [...history, [question, answer]].slice(-4);
    return alexaResponse(answer, "Altro?", { history: nextHistory });
  } catch {
    return alexaResponse(
      "I cervelli gratuiti non rispondono in questo momento. Riprova tra poco.",
      "Vuoi riprovare?",
      attrs,
    );
  }
}

