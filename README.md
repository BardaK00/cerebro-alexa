# 🧠 Cerebro for Alexa

**Give Alexa a free AI brain.**

Cerebro is a private Italian Alexa skill that answers free-form questions with open-weight AI models running on [Groq](https://groq.com). It works on Echo devices and on Alexa-enabled devices that support custom skills. It was built and tested on a Fastweb NeXXt modem with Alexa built in.

> **Alexa, apri cerebro**  
> *“Ciao, Cerebro attivo. Dimmi pure.”*

Then ask anything, in Italian, and say **“basta”** when you are done.

## ✨ Why Cerebro?

- 🆓 **Really free to run** — no credit card required for the setup described here.
- ⚡ **Fast answers** — Groq's inference infrastructure is built for low latency.
- 🧠 **Strong open-weight models** — GPT-OSS 120B first, with automatic fallbacks.
- 🇮🇹 **Italian-first** — Italian interaction model, Italian answers, Italian date and time awareness.
- ☁️ **No server to keep on** — the backend runs on Cloudflare Workers.
- 🔐 **Private by design** — your skill, your Cloudflare account, your Groq key.
- 🗣️ **Voice-friendly output** — markdown and symbols are cleaned before Alexa speaks, so `e^x` is read as “e elevato a x”.

## 💸 How can it be free?

Cerebro does not call a paid AI API. It uses **Groq's free plan**, which provides rate-limited access to hosted open-weight models without requiring a credit card.

The backend tries these free Groq models in order:

| Priority | Model | Role |
| --- | --- | --- |
| 1 | `openai/gpt-oss-120b` | Main model, best quality |
| 2 | `qwen/qwen3.8-27b` | First fallback |
| 3 | `openai/gpt-oss-20b` | Second fallback |

Each model has its own free rate limits. If the main model is temporarily limited, Cerebro automatically tries the next one. When every free limit is exhausted, Cerebro simply stops answering until the allowance resets — **it does not silently switch to a paid plan**.

Free-plan limits can change over time. Check your exact limits in the [Groq Console](https://console.groq.com/settings/limits).

## 🏗️ How it works

```text
You speak
   │
   ▼
Alexa device / Fastweb NeXXt
   │  Alexa skill request
   ▼
Cloudflare Worker  ── verifies Alexa signature, certificate, timestamp and Skill ID
   │
   ▼
Groq free API      ── GPT-OSS 120B → Qwen 3.8 27B → GPT-OSS 20B
   │
   ▼
Alexa speaks the answer
```

The Cloudflare Worker also keeps a short conversation history inside the Alexa session, injects the current Italian date and time into the prompt, limits answer length for voice, and cleans markdown/symbols before returning speech.

## ✅ What you need

- An Alexa device, or a device with Alexa built in that supports skills.
- A free [Amazon Developer](https://developer.amazon.com/alexa/console/ask) account using **the same Amazon account** linked to your Alexa device.
- A free [Cloudflare](https://dash.cloudflare.com/sign-up) account.
- A free [Groq](https://console.groq.com/keys) account and API key.
- [Node.js](https://nodejs.org) installed on your computer.

No credit card is required for this free setup. Never share your API key: every person must use their own.

## 🚀 Setup

### 1. Create the Alexa skill

1. Open the [Alexa Developer Console](https://developer.amazon.com/alexa/console/ask).
2. Create a skill named **cerebro**.
3. Choose **Italian (IT)** as the language.
4. Choose the **Custom** model.
5. Choose **Provision your own** hosting.
6. Start from an empty template.
7. Copy the **Skill ID** shown by the console.
8. Open **Interaction Model → JSON Editor**.
9. Paste the contents of `skill-package/interactionModels/custom/it-IT.json`.
10. Save and click **Build Model**.

The invocation name is:

```text
Alexa, apri cerebro
```

### 2. Configure and deploy Cloudflare

Open a terminal in the `cloudflare` folder.

Edit `wrangler.toml` and replace the placeholder with your Skill ID:

```toml
ALEXA_SKILL_ID = "amzn1.ask.skill.your-skill-id"
```

Then log in and deploy:

```bash
npx wrangler login
npx wrangler deploy
```

On the first deploy, Cloudflare may ask you to register a `workers.dev` subdomain. Choose an available name.

Write down the deployed URL, for example:

```text
https://cerebro-alexa.yourname.workers.dev
```

### 3. Add your free Groq key

Create a free key in the [Groq Console](https://console.groq.com/keys).

From the `cloudflare` folder, store it as a Cloudflare secret:

```bash
npx wrangler secret put GROQ_API_KEY
```

Paste the key only when the terminal asks for it. Do not put it in a file, commit it to Git, or send it in chat.

### 4. Connect Alexa to the backend

In the Alexa Developer Console:

1. Open the **cerebro** skill.
2. Go to **Endpoint**.
3. Choose **HTTPS**.
4. Enter your Cloudflare URL with `/alexa` at the end:

```text
https://cerebro-alexa.yourname.workers.dev/alexa
```

5. For the certificate type, choose **My development endpoint is a sub-domain of a domain that has a wildcard certificate from a certificate authority**.
6. Save.
7. Go to **Test**, enable testing for the development skill, and make sure the skill is enabled on the same Amazon account as your device.

### 5. Talk to Cerebro

Say:

> **Alexa, apri cerebro**

Then ask a free-form question, for example:

> Perché il cielo è blu?

> Quanto vale l'integrale di e alla x in dx?

> Che giorno è domani?

Say **“basta”** to close the session.

## 🧪 Local tests

From the `cloudflare` folder:

```bash
node --test
```

## 🔐 Security notes

- The Worker verifies the Alexa request signature, certificate chain, timestamp, and Skill ID.
- The Groq API key stays in Cloudflare secrets.
- This repository contains no personal Skill ID, endpoint, or API key.
- This is a private development skill, not a published Alexa store skill.
- Anyone who installs Cerebro uses their own Amazon, Cloudflare, and Groq accounts.

## ⚠️ Limitations

- Answers depend on Groq's free-plan availability and rate limits.
- The model has no live web browsing; for current events it may not know the latest information.
- Alexa custom skills require the wake phrase and invocation name: “Alexa, apri cerebro”.
- Cerebro is an independent project and is not affiliated with Amazon, Alexa, Groq, OpenAI, or Fastweb.

## 📄 License

MIT — see [LICENSE](LICENSE).

---

# 🇮🇹 Cerebro per Alexa

**Dai ad Alexa un cervello AI gratuito.**

Cerebro è una skill Alexa privata in italiano che risponde a domande libere usando modelli AI open-weight eseguiti su [Groq](https://groq.com). Funziona su dispositivi Echo e su dispositivi con Alexa integrata che supportano le skill personalizzate. È stata creata e provata su un modem Fastweb NeXXt con Alexa integrata.

> **Alexa, apri cerebro**  
> *“Ciao, Cerebro attivo. Dimmi pure.”*

Poi chiedi quello che vuoi, in italiano, e di' **“basta”** quando hai finito.

## ✨ Perché Cerebro?

- 🆓 **Davvero gratis** — nessuna carta di credito richiesta per la configurazione descritta qui.
- ⚡ **Risposte veloci** — l'infrastruttura Groq è pensata per bassa latenza.
- 🧠 **Modelli open-weight potenti** — prima GPT-OSS 120B, con fallback automatici.
- 🇮🇹 **Pensata in italiano** — modello di interazione italiano, risposte in italiano, consapevolezza di data e ora italiane.
- ☁️ **Nessun server da tenere acceso** — il backend gira su Cloudflare Workers.
- 🔐 **Privata per design** — la tua skill, il tuo account Cloudflare, la tua chiave Groq.
- 🗣️ **Output adatto alla voce** — markdown e simboli vengono puliti prima che Alexa parli, così `e^x` viene letto “e elevato a x”.

## 💸 Come fa a essere gratis?

Cerebro non chiama un'API AI a pagamento. Usa il **piano gratuito di Groq**, che offre accesso con limiti di frequenza a modelli open-weight ospitati, senza richiedere una carta di credito.

Il backend prova questi modelli gratuiti Groq in sequenza:

| Priorità | Modello | Ruolo |
| --- | --- | --- |
| 1 | `openai/gpt-oss-120b` | Modello principale, qualità migliore |
| 2 | `qwen/qwen3.8-27b` | Primo fallback |
| 3 | `openai/gpt-oss-20b` | Secondo fallback |

Ogni modello ha i propri limiti gratuiti. Se il modello principale è temporaneamente limitato, Cerebro prova automaticamente il successivo. Quando tutti i limiti gratuiti sono esauriti, Cerebro smette semplicemente di rispondere finché la quota non si ripristina — **non passa in silenzio a un piano a pagamento**.

I limiti del piano gratuito possono cambiare nel tempo. Controlla i tuoi limiti esatti nella [Console Groq](https://console.groq.com/settings/limits).

## 🏗️ Come funziona

```text
Tu parli
   │
   ▼
Dispositivo Alexa / Fastweb NeXXt
   │  richiesta skill Alexa
   ▼
Cloudflare Worker  ── verifica firma Alexa, certificato, timestamp e Skill ID
   │
   ▼
API gratuita Groq  ── GPT-OSS 120B → Qwen 3.8 27B → GPT-OSS 20B
   │
   ▼
Alexa pronuncia la risposta
```

Il Worker Cloudflare mantiene anche una breve cronologia della conversazione nella sessione Alexa, inserisce data e ora italiane correnti nel prompt, limita la lunghezza delle risposte per la voce e pulisce markdown e simboli prima di restituire il parlato.

## ✅ Cosa serve

- Un dispositivo Alexa, o un dispositivo con Alexa integrata che supporta le skill.
- Un account gratuito [Amazon Developer](https://developer.amazon.com/alexa/console/ask) con **lo stesso account Amazon** collegato al dispositivo Alexa.
- Un account gratuito [Cloudflare](https://dash.cloudflare.com/sign-up).
- Un account gratuito [Groq](https://console.groq.com/keys) e una API key.
- [Node.js](https://nodejs.org) installato sul computer.

Per questa configurazione gratuita non serve carta di credito. Non condividere mai la tua API key: ogni persona deve usare la propria.

## 🚀 Installazione

### 1. Crea la skill Alexa

1. Apri la [Console Alexa Developer](https://developer.amazon.com/alexa/console/ask).
2. Crea una skill chiamata **cerebro**.
3. Scegli **Italiano (IT)** come lingua.
4. Scegli il modello **Custom**.
5. Scegli hosting **Provision your own**.
6. Parti da un template vuoto.
7. Copia lo **Skill ID** mostrato dalla console.
8. Apri **Interaction Model → JSON Editor**.
9. Incolla il contenuto di `skill-package/interactionModels/custom/it-IT.json`.
10. Salva e premi **Build Model**.

Il nome di invocazione è:

```text
Alexa, apri cerebro
```

### 2. Configura e pubblica Cloudflare

Apri un terminale nella cartella `cloudflare`.

Modifica `wrangler.toml` e sostituisci il segnaposto con il tuo Skill ID:

```toml
ALEXA_SKILL_ID = "amzn1.ask.skill.il-tuo-skill-id"
```

Poi accedi e pubblica:

```bash
npx wrangler login
npx wrangler deploy
```

Al primo deploy, Cloudflare potrebbe chiederti di registrare un sottodominio `workers.dev`. Scegli un nome disponibile.

Annota l'URL pubblicato, per esempio:

```text
https://cerebro-alexa.tuonome.workers.dev
```

### 3. Inserisci la chiave Groq gratuita

Crea una chiave gratuita nella [Console Groq](https://console.groq.com/keys).

Dalla cartella `cloudflare`, salvala come secret Cloudflare:

```bash
npx wrangler secret put GROQ_API_KEY
```

Incolla la chiave solo quando il terminale la chiede. Non metterla in un file, non committarla su Git e non mandarla in chat.

### 4. Collega Alexa al backend

Nella Console Alexa Developer:

1. Apri la skill **cerebro**.
2. Vai su **Endpoint**.
3. Scegli **HTTPS**.
4. Inserisci il tuo URL Cloudflare con `/alexa` alla fine:

```text
https://cerebro-alexa.tuonome.workers.dev/alexa
```

5. Come tipo di certificato scegli **My development endpoint is a sub-domain of a domain that has a wildcard certificate from a certificate authority**.
6. Salva.
7. Vai su **Test**, attiva il test per la skill in sviluppo e assicurati che la skill sia abilitata sullo stesso account Amazon del dispositivo.

### 5. Parla con Cerebro

Di':

> **Alexa, apri cerebro**

Poi fai una domanda libera, per esempio:

> Perché il cielo è blu?

> Quanto vale l'integrale di e alla x in dx?

> Che giorno è domani?

Di' **“basta”** per chiudere la sessione.

## 🧪 Test locali

Dalla cartella `cloudflare`:

```bash
node --test
```

## 🔐 Note di sicurezza

- Il Worker verifica firma della richiesta Alexa, catena del certificato, timestamp e Skill ID.
- La API key Groq resta nei secret Cloudflare.
- Questo repository non contiene Skill ID personali, endpoint personali o API key.
- È una skill privata di sviluppo, non una skill pubblicata nello store Alexa.
- Chi installa Cerebro usa i propri account Amazon, Cloudflare e Groq.

## ⚠️ Limiti

- Le risposte dipendono da disponibilità e limiti del piano gratuito Groq.
- Il modello non naviga sul web in tempo reale; per eventi recenti potrebbe non conoscere le ultime informazioni.
- Le skill personalizzate Alexa richiedono frase di attivazione e nome di invocazione: “Alexa, apri cerebro”.
- Cerebro è un progetto indipendente e non è affiliato ad Amazon, Alexa, Groq, OpenAI o Fastweb.

## 📄 Licenza

MIT — vedi [LICENSE](LICENSE).
