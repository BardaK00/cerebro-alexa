# Cerebro for Alexa

Cerebro is a private Italian Alexa skill that answers free-form questions using open-weight models hosted by [Groq](https://groq.com). The backend runs on Cloudflare Workers.

It works on Echo devices and other Alexa-enabled devices that support custom skills. It was built and tested on a Fastweb NeXXt modem with Alexa built in.

```text
Alexa, apri cerebro
```

After Cerebro opens, ask a question in Italian. Say `basta` to end the session.

## How it works

```text
Alexa device
    |
    v
Cloudflare Worker
    |  verifies the Alexa signature, certificate, timestamp, and Skill ID
    v
Groq API
    |
    v
Alexa speaks the answer
```

The Worker keeps a short conversation history in the Alexa session, adds the current Italian date and time to the prompt, limits answers for voice output, and removes markdown and symbols that Alexa would read poorly. For example, `e^x` becomes “e elevato a x”.

## Cost

Cerebro uses Groq's free plan. No credit card is required for the setup described here.

Models are tried in this order:

1. `openai/gpt-oss-120b`
2. `qwen/qwen3.8-27b`
3. `openai/gpt-oss-20b`

Each model has separate free rate limits. If one model is limited, the Worker tries the next. If all free limits are exhausted, Cerebro stops answering until the allowance resets. It does not switch to a paid plan.

Groq can change its free-plan limits. Current limits for your account are shown in the [Groq Console](https://console.groq.com/settings/limits).

## Requirements

- An Alexa device that supports custom skills
- A free [Amazon Developer](https://developer.amazon.com/alexa/console/ask) account using the same Amazon account as the Alexa device
- A free [Cloudflare](https://dash.cloudflare.com/sign-up) account
- A free [Groq](https://console.groq.com/keys) account and API key
- [Node.js](https://nodejs.org)

Each installation uses its owner's Amazon, Cloudflare, and Groq accounts. Do not share API keys.

## Setup

### 1. Create the Alexa skill

1. Open the [Alexa Developer Console](https://developer.amazon.com/alexa/console/ask).
2. Create a skill named `cerebro`.
3. Select **Italian (IT)**.
4. Select the **Custom** model.
5. Select **Provision your own** hosting.
6. Start from an empty template.
7. Copy the **Skill ID**.
8. Open **Interaction Model > JSON Editor**.
9. Paste the contents of `skill-package/interactionModels/custom/it-IT.json`.
10. Save and build the model.

### 2. Deploy the Cloudflare Worker

Open a terminal in the `cloudflare` directory.

Edit `wrangler.toml` and replace the placeholder Skill ID:

```toml
ALEXA_SKILL_ID = "amzn1.ask.skill.your-skill-id"
```

Log in to Cloudflare and deploy:

```bash
npx wrangler login
npx wrangler deploy
```

On the first deploy, Cloudflare may ask you to register a `workers.dev` subdomain.

Note the deployed URL, for example:

```text
https://cerebro-alexa.yourname.workers.dev
```

### 3. Add the Groq API key

Create a key in the [Groq Console](https://console.groq.com/keys), then store it as a Cloudflare secret:

```bash
npx wrangler secret put GROQ_API_KEY
```

Paste the key only when prompted. Do not add it to a file or commit it to Git.

### 4. Connect the skill to the Worker

In the Alexa Developer Console:

1. Open the `cerebro` skill.
2. Go to **Endpoint**.
3. Select **HTTPS**.
4. Enter the Worker URL followed by `/alexa`:

```text
https://cerebro-alexa.yourname.workers.dev/alexa
```

5. For the certificate type, select **My development endpoint is a sub-domain of a domain that has a wildcard certificate from a certificate authority**.
6. Save.
7. Go to **Test**, enable testing for the development skill, and confirm that the skill is enabled on the Amazon account linked to the device.

### 5. Test it

```text
Alexa, apri cerebro
Perché il cielo è blu?
Quanto vale l'integrale di e alla x in dx?
Che giorno è domani?
Basta
```

## Development

The Worker is split into focused modules for Alexa handling, request verification, Groq access, and speech cleanup. Development dependencies are pinned, and GitHub Actions runs lint, tests, and a Wrangler dry-run deploy on every push and pull request.

From the `cloudflare` directory:

```bash
npm ci
npm run check
npm run deploy:dry-run
```

## Security

- The Worker verifies the Alexa request signature, certificate chain, timestamp, and Skill ID.
- The Groq API key is stored as a Cloudflare secret.
- This repository contains no personal Skill ID, endpoint, or API key.
- Cerebro is a private development skill, not a published Alexa store skill.

## Limitations

- Availability depends on Groq's free-plan rate limits.
- The model cannot browse the web, so recent information may be missing or outdated.
- Alexa requires the invocation phrase: `Alexa, apri cerebro`.
- Cerebro is an independent project and is not affiliated with Amazon, Alexa, Groq, OpenAI, or Fastweb.

## License

MIT. See [LICENSE](LICENSE).

---

# Cerebro per Alexa

Cerebro è una skill Alexa privata in italiano che risponde a domande libere usando modelli open-weight ospitati da [Groq](https://groq.com). Il backend gira su Cloudflare Workers.

Funziona su dispositivi Echo e su altri dispositivi con Alexa integrata che supportano le skill personalizzate. È stata creata e provata su un modem Fastweb NeXXt con Alexa integrata.

```text
Alexa, apri cerebro
```

Dopo l'apertura, fai una domanda in italiano. Di' `basta` per chiudere la sessione.

## Come funziona

```text
Dispositivo Alexa
    |
    v
Cloudflare Worker
    |  verifica firma Alexa, certificato, timestamp e Skill ID
    v
API Groq
    |
    v
Alexa pronuncia la risposta
```

Il Worker mantiene una breve cronologia della conversazione nella sessione Alexa, aggiunge data e ora italiane correnti al prompt, limita le risposte per l'ascolto vocale e rimuove markdown e simboli che Alexa leggerebbe male. Per esempio, `e^x` diventa “e elevato a x”.

## Costi

Cerebro usa il piano gratuito di Groq. Per la configurazione descritta qui non serve una carta di credito.

I modelli vengono provati in questo ordine:

1. `openai/gpt-oss-120b`
2. `qwen/qwen3.8-27b`
3. `openai/gpt-oss-20b`

Ogni modello ha limiti gratuiti separati. Se un modello raggiunge il limite, il Worker prova il successivo. Se tutti i limiti gratuiti sono esauriti, Cerebro smette di rispondere finché la quota non si ripristina. Non passa a un piano a pagamento.

Groq può modificare i limiti del piano gratuito. I limiti correnti del tuo account sono visibili nella [Console Groq](https://console.groq.com/settings/limits).

## Requisiti

- Un dispositivo Alexa che supporta le skill personalizzate
- Un account gratuito [Amazon Developer](https://developer.amazon.com/alexa/console/ask) con lo stesso account Amazon collegato al dispositivo Alexa
- Un account gratuito [Cloudflare](https://dash.cloudflare.com/sign-up)
- Un account gratuito [Groq](https://console.groq.com/keys) e una API key
- [Node.js](https://nodejs.org)

Ogni installazione usa gli account Amazon, Cloudflare e Groq del proprietario. Non condividere le API key.

## Installazione

### 1. Crea la skill Alexa

1. Apri la [Console Alexa Developer](https://developer.amazon.com/alexa/console/ask).
2. Crea una skill chiamata `cerebro`.
3. Seleziona **Italiano (IT)**.
4. Seleziona il modello **Custom**.
5. Seleziona hosting **Provision your own**.
6. Parti da un template vuoto.
7. Copia lo **Skill ID**.
8. Apri **Interaction Model > JSON Editor**.
9. Incolla il contenuto di `skill-package/interactionModels/custom/it-IT.json`.
10. Salva e compila il modello.

### 2. Pubblica il Worker Cloudflare

Apri un terminale nella cartella `cloudflare`.

Modifica `wrangler.toml` e sostituisci lo Skill ID segnaposto:

```toml
ALEXA_SKILL_ID = "amzn1.ask.skill.il-tuo-skill-id"
```

Accedi a Cloudflare e pubblica:

```bash
npx wrangler login
npx wrangler deploy
```

Al primo deploy, Cloudflare potrebbe chiederti di registrare un sottodominio `workers.dev`.

Annota l'URL pubblicato, per esempio:

```text
https://cerebro-alexa.tuonome.workers.dev
```

### 3. Inserisci la API key Groq

Crea una chiave nella [Console Groq](https://console.groq.com/keys), poi salvala come secret Cloudflare:

```bash
npx wrangler secret put GROQ_API_KEY
```

Incolla la chiave solo quando viene richiesta. Non inserirla in un file e non committarla su Git.

### 4. Collega la skill al Worker

Nella Console Alexa Developer:

1. Apri la skill `cerebro`.
2. Vai su **Endpoint**.
3. Seleziona **HTTPS**.
4. Inserisci l'URL del Worker seguito da `/alexa`:

```text
https://cerebro-alexa.tuonome.workers.dev/alexa
```

5. Come tipo di certificato seleziona **My development endpoint is a sub-domain of a domain that has a wildcard certificate from a certificate authority**.
6. Salva.
7. Vai su **Test**, attiva il test per la skill in sviluppo e verifica che la skill sia abilitata sull'account Amazon collegato al dispositivo.

### 5. Provala

```text
Alexa, apri cerebro
Perché il cielo è blu?
Quanto vale l'integrale di e alla x in dx?
Che giorno è domani?
Basta
```

## Sviluppo

Il Worker è diviso in moduli separati per gestione Alexa, verifica delle richieste, accesso a Groq e pulizia del parlato. Le dipendenze di sviluppo sono fissate a versioni precise e GitHub Actions esegue lint, test e deploy Wrangler simulato a ogni push e pull request.

Dalla cartella `cloudflare`:

```bash
npm ci
npm run check
npm run deploy:dry-run
```

## Sicurezza

- Il Worker verifica firma della richiesta Alexa, catena del certificato, timestamp e Skill ID.
- La API key Groq è salvata come secret Cloudflare.
- Questo repository non contiene Skill ID personali, endpoint personali o API key.
- Cerebro è una skill privata di sviluppo, non una skill pubblicata nello store Alexa.

## Limiti

- La disponibilità dipende dai limiti del piano gratuito Groq.
- Il modello non può navigare sul web, quindi informazioni recenti possono mancare o essere obsolete.
- Alexa richiede la frase di invocazione: `Alexa, apri cerebro`.
- Cerebro è un progetto indipendente e non è affiliato ad Amazon, Alexa, Groq, OpenAI o Fastweb.

## Licenza

MIT. Vedi [LICENSE](LICENSE).
