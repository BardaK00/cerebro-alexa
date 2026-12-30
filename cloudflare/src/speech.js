export function buildSystemPrompt(now = new Date()) {
  const when = new Intl.DateTimeFormat("it-IT", {
    timeZone: "Europe/Rome",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(now);
  return (
    "Sei Cerebro, assistente vocale italiano. Rispondi in italiano, in modo naturale, " +
    "chiaro e breve: normalmente massimo 3 frasi, salvo richiesta esplicita di dettaglio. " +
    "Non usare markdown, elenchi puntati, emoji o URL. Se non sai una cosa aggiornata, dillo. " +
    `Data e ora attuali in Italia: ${when}.`
  );
}

// Alexa reads symbols literally or badly: strip markdown and spell out
// the few math symbols that show up in spoken answers.
export function cleanForSpeech(text) {
  return text
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[*_`#]+/g, "")
    .replace(/\^/g, " elevato a ")
    .replace(/\s+/g, " ")
    .trim();
}

