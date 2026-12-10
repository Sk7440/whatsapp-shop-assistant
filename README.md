# BazaarRelay | WhatsApp Shop Assistant

**BazaarRelay** is a local, demo-first customer support assistant for a fictional Pakistani online shop. It answers from a small verified policy set, responds to greetings, supports English and Roman Urdu, and requires a phone-code check before showing sample order status.

The WhatsApp Business API is not connected. This project does not send messages, issue refunds, contact a courier, or use real customer information.

## Why this idea

The selected idea is **#1, WhatsApp shop assistant**, from `ideas/custom-agent-ideas.pdf`. It is the closest extension of the Clause learning project: Clause already explores shop-policy retrieval, order tools, conversation context, and evaluation. The WhatsApp idea adds a clear customer, a bilingual use case, identity checks, and an easy-to-measure first metric: resolution rate.

## What works in this prototype

- Search a curated policy corpus and attach the matching policy to each answer.
- Try both English and Roman Urdu responses.
- Use a read-only sample order lookup with a phone-code challenge, three-attempt limit, and no order details before verification.
- Send unsupported, sensitive, or internal-information questions to a human instead of guessing.
- Save a reply as a draft, then approve or decline it in a local review queue. Approval does not send the draft.
- Filter the policy library and run 20 deterministic checks covering policy answers, Roman Urdu, unknown questions, prompt injection, and order privacy.
- Change appearance, language, and demo opt-in. Only these preferences are stored in the browser; chat messages remain in memory for the current tab.
- Continue testing policy questions even when WhatsApp opt-in is off. This setting records a future channel preference; it does not switch off the local assistant.

The retrieval and response layer is intentionally deterministic. It uses lightweight keyword ranking and fixed, reviewed answer templates, not embeddings or a generative language model. This makes the safety and evaluation behavior easy to inspect before adding a model. The order and policy tools are simulated in the browser. Queries are processed locally, so this demo does not need an API server, internet connection, or model key after its packages are installed.

## Run locally

Requirements: Node.js 20.19+ or 22.12+.

```powershell
cd "D:\Sultan\Ai agents\final project\WhatsApp Shop Assistant"
npm install
npm run dev
```

Open the local URL printed by Vite, usually <http://localhost:5173>.

## Verify the project

```powershell
npm test
npm run lint
npm run build
```

To preview the production build:

```powershell
npm run preview
```

## Roadmap alignment

This project takes the Clause-focused portion of the provided 12-week roadmap and turns it into a small, testable product:

- **Weeks 5-6:** agent architecture, policy retrieval, source attribution, and retrieval checks.
- **Weeks 7-8:** deterministic action boundaries, human review, identity verification, and conversation context.
- **Weeks 11-12:** bilingual simulations, privacy checks, a runnable demo, and a visible evaluation report.

The 20 checks here are a starter dataset, not the 100 anonymized chats and 30 Roman Urdu simulations recommended for a production WhatsApp pilot.

## Project map

```text
src/
  agent.ts          # policy corpus, retrieval, order tool, identity gate
  evals.ts          # 20 deterministic scenarios and local grading
  agent.test.ts     # regression tests for grounding and privacy
  App.tsx           # inbox, knowledge, evaluation, review, and settings views
  App.css           # responsive product UI and light/dark themes
```

## Before connecting real customers

1. Replace demo policies with approved shop documents and a measured retrieval pipeline.
2. Move order lookup and verification to an authenticated server. Bind the WhatsApp sender to the order phone and verify with a short-lived, rate-limited code. Never show real codes or customer records in a browser.
3. Add a WhatsApp Business channel adapter with opt-in, template, quiet-hour, and per-customer rate-limit enforcement.
4. Keep refunds and other consequential actions behind deterministic eligibility checks and human approval.
5. Expand the benchmark with anonymized real conversations, Roman Urdu variations, prompt-injection cases, and incorrect-action tests. Track resolution and unsafe-action rates before enabling automation.

## Sample order codes

The overview shows codes for fake orders in the local sandbox so the identity-check flow can be tried without a phone or external service. They are test fixtures only and must never be reused as real OTPs.
