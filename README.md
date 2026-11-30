# LokAI — Government Benefits. Made Accessible.

> **Disclaimer:** This is a hackathon prototype. LokAI provides informational guidance and does not represent an official government service. Final eligibility and approval are determined by the relevant government authority.

**Build for Bharat Hackathon — Round 2**  
**Theme:** Public Infrastructure and Civic Services / Everyday Access for All

---

## 1. Problem Statement

Millions of Indian citizens — especially rural residents, senior citizens, smallholder farmers, daily-wage workers, low-income families, and first-generation college students — miss out on government welfare schemes they qualify for because:

- Information is scattered across dozens of central and state portals.
- Eligibility rules, exclusions, and required certificates are written in dense bureaucratic English.
- Citizens make repeated trips to service centres or rely on paid intermediaries just to learn which documents to bring.

---

## 2. Product Overview

**LokAI** is a voice-first, multilingual AI government welfare navigator that turns complex scheme discovery into a simple conversation.

A citizen speaks or types naturally in their preferred language (including code-switched Telglish, Hinglish, and Tanglish). LokAI confirms what it understood, asks one short follow-up question at a time, runs deterministic rule-based eligibility matching against verified Central and Andhra Pradesh scheme data, walks them step by step through the actual application procedure, and creates a scheme-specific document checklist shareable to WhatsApp.

---

## 3. Target Audience

- Senior citizens and widows navigating social security pensions
- Smallholder and marginal farmers checking income support schemes
- Rural and low-income families seeking cashless hospital cover or affordable housing
- School and college students searching for National Scholarship Portal opportunities
- Frontline Grama/Ward Sachivalayam helpers, CSC operators, and NGO volunteers assisting citizens

---

## 4. Main Features

- **Zero-Key Startup (Built-In Demo Mode):** Starts immediately with zero `.env` file, zero API keys, and zero external databases. Clearly displays `"API key not set — running in built-in demo mode."`
- **Voice-First Multilingual Experience:** Browser Web Speech API (`SpeechRecognition` / `SpeechSynthesis`) supporting Auto Detect, Telugu (`te-IN`), Hindi (`hi-IN`), Tamil (`ta-IN`), Marathi (`mr-IN`), and Indian English (`en-IN`), with full text fallback.
- **Natural Code-Switching & In-Place Corrections:** Understands Telglish, Hinglish, Tanglish, and English; allows corrections like `"No, my age is 60, not 65."` without restarting the conversation.
- **Privacy-First Guardrails:** Never requests full Aadhaar numbers, OTPs, passwords, or bank account numbers; warns the citizen immediately if sensitive digits are typed.
- **Deterministic Rule-Based Eligibility Engine:** Evaluates 8 curated Central and Andhra Pradesh schemes returning 4 transparent statuses (`Potentially eligible`, `More information required`, `Probably not eligible`, `Requires official verification`), match reasons, missing details, and next steps.
- **Scheme Results & Side-by-Side Comparison:** Category filters (Healthcare, Pension, Farming, Housing, Education), audio playback per scheme, official portal links, and multi-scheme comparison.
- **Interactive Step-by-Step Application Guide:** Scheme-specific steps displayed one at a time in large accessible text, read aloud with `NEXT`, `PREVIOUS`, `REPEAT`, `STOP`, `FINISH`, and voice command control (`"Next"`, `"Repeat"`, `"Previous"`, `"Stop"`).
- **Document Checklist & WhatsApp Sharing:** Scheme-specific checkboxes, completion progress, spoken explanations, print-friendly checklist, and user-initiated WhatsApp click-to-chat sharing (`https://wa.me/?text=...`).

---

## 5. Included Government Schemes Dataset (`src/data/schemes.json`)

**Central Government Schemes:**
1. **Ayushman Bharat — PM-JAY** (Healthcare) — `beneficiary.nha.gov.in`
2. **PM-KISAN Samman Nidhi** (Farming) — `pmkisan.gov.in`
3. **PM Awas Yojana — Gramin & Urban** (Housing) — `pmayg.nic.in` / `pmaymis.gov.in`
4. **National Social Assistance Programme (NSAP — IGNOAPS & IGNWPS)** (Pension) — `nsap.nic.in`
5. **National Scholarship Portal (NSP)** (Education) — `scholarships.gov.in`

**Andhra Pradesh State Schemes:**
6. **NTR Bharosa Pension Scheme** (Pension) — `sspensions.ap.gov.in`
7. **Dr. YSR Aarogyasri / Dr. NTR Vaidya Seva** (Healthcare) — `drntrvaidyaseva.ap.gov.in`
8. **Annadata Sukhibhava** (Farming) — `annadatasukhibhava.ap.gov.in`

---

## 6. Screenshots Section

> Capture screenshots of these key states after running `docker compose up --build` at `http://localhost:3000`:
> 1. **Home Screen:** Welcoming voice-first screen with microphone button, language selector, starter prompts, and demo-mode banner.
> 2. **Multi-Turn Telglish Conversation + Live Matches:** Confirmation YES/NO buttons alongside live matching pension cards.
> 3. **Step-by-Step Application Guide:** Single-step large-type view with progress indicator and voice command controls.
> 4. **Document Checklist & WhatsApp Share:** Interactive scheme checklist with WhatsApp click-to-chat preview.

---

## 7. Technology Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide React
- **Voice:** Browser Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition` & `SpeechSynthesis`)
- **Backend:** Node.js 22, Express.js, TypeScript (`tsx`), REST APIs
- **AI (Optional Enhancement):** Google Gemini API (`@google/genai`, `gemini-4-hydrogen`) server-side only, paired with deterministic rule-based eligibility matching
- **Containerization:** Multi-stage Docker + Docker Compose on port `3000`

---

## 8. System Architecture

```text
Citizen Browser (Mobile / Desktop)
  ├── Web Speech API (SpeechRecognition + SpeechSynthesis)
  ├── React + TypeScript Civic-Tech UI
  └── lokaiService.ts (Adapter)
        ├── AI Studio Preview (VITE_USE_BACKEND=false): Runs local TypeScript engines directly
        └── Full-Stack / Docker (VITE_USE_BACKEND=true): Calls Express REST API (/api/*)
              └── Express Backend (server.ts + backend/src/*)
                    ├── Input Validation & Origin-Checked CORS
                    ├── Deterministic Eligibility Matching Engine (src/engine/eligibilityEngine.ts)
                    ├── Multi-Turn Conversation Engine (src/engine/conversationEngine.ts)
                    ├── Optional Gemini Phrasing Enhancer (backend/src/services/geminiService.ts)
                    └── Verified Local JSON Dataset (src/data/schemes.json)
```

---

## 9. Repository Structure

```text
lokai/
├── backend/
│   └── src/
│       ├── controllers/lokaiController.ts
│       ├── middleware/
│       │   ├── cors.ts
│       │   └── errorHandler.ts
│       ├── routes/apiRoutes.ts
│       ├── services/geminiService.ts
│       └── server.ts
├── docs/
│   ├── YOUTUBE_DEMO_SCRIPT.md
│   └── PITCH_DECK_OUTLINE.md
├── src/
│   ├── components/
│   │   ├── Header.tsx
│   │   ├── VoiceHomeHero.tsx
│   │   ├── ConversationWorkspace.tsx
│   │   ├── SchemeResultsPanel.tsx
│   │   ├── SchemeDetailModal.tsx
│   │   ├── SchemeComparisonView.tsx
│   │   ├── ApplicationGuideModal.tsx
│   │   ├── DocumentChecklistModal.tsx
│   │   ├── AudioControls.tsx
│   │   └── HelpModal.tsx
│   ├── data/schemes.json
│   ├── engine/
│   │   ├── conversationEngine.ts
│   │   └── eligibilityEngine.ts
│   ├── hooks/useSpeechAssistant.ts
│   ├── services/
│   │   ├── lokaiService.ts
│   │   └── speechProviders.ts
│   ├── types/lokai.ts
│   ├── utils/
│   │   ├── languages.ts
│   │   ├── spokenTranslations.ts
│   │   └── whatsapp.ts
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── server.ts
├── Dockerfile
├── docker-compose.yml
├── .dockerignore
├── .env.example
├── .gitignore
├── bun.lock
├── index.html
├── metadata.json
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

---

## 10. Quick Start — Docker Compose (Recommended for Judges)

No `.env` file and no API keys are required:

```bash
docker compose up --build
```

Open **http://localhost:3000** in your browser.

To optionally enable Gemini conversational phrasing enhancement (while keeping eligibility strictly deterministic):

```bash
GEMINI_API_KEY=your_key_here docker compose up --build
```

---

## 11. Local Development Setup

```bash
# 1. Install dependencies
npm install

# 2A. Run browser-only preview (Vite on port 3000, zero backend dependency)
npm run dev

# 2B. Or build & run full-stack Express + React server on port 3000
VITE_USE_BACKEND=true npm run build
npm start
```

---

## 12. Environment Variables (`.env.example`)

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `GEMINI_API_KEY` | No | *(empty)* | Optional server-side Gemini API key (`gemini-4-hydrogen`). When unset, LokAI runs in built-in deterministic demo mode. |
| `PORT` | No | `3000` | HTTP server listening port. |
| `ALLOWED_ORIGINS` | No | `http://localhost:3000` | Comma-separated allowed CORS origins. |
| `VITE_USE_BACKEND` | No | `false` (`true` in Docker) | Enables REST API calls to `/api/*` from the frontend service layer. |

---

## 13. REST API Documentation

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Returns server status, active mode (`demo` or `gemini`), and scheme count. |
| `GET` | `/api/schemes` | Lists all schemes (optional `?category=` and `?state=` query filters). |
| `GET` | `/api/schemes/:id` | Returns full structured data for one scheme. |
| `GET` | `/api/schemes/:id/documents` | Returns required documents for a scheme. |
| `GET` | `/api/schemes/:id/application-steps` | Returns step-by-step application workflow for a scheme. |
| `POST` | `/api/chat` | Processes a multi-turn message (`{ message, language, session }`). |
| `POST` | `/api/eligibility/check` | Evaluates one scheme (`{ schemeId, profile }`). |
| `POST` | `/api/eligibility/match` | Evaluates and ranks all schemes (`{ profile }`). |

---

## 14. Voice Browser Compatibility

- **Full Voice Input + Output:** Google Chrome and Microsoft Edge (Desktop & Android).
- **Speech Output Only / Partial Input:** Safari and Firefox (Web Speech Recognition support varies by OS/browser version).
- **Universal Fallback:** Text input, clickable starter prompts, and large Yes/No buttons always remain enabled on every device.

---

## 15. Testing Instructions (All 6 Demo Scenarios)

Test all six scenarios in Demo Mode (no API key):

1. **Scenario A — Pension (Telglish):** Enter `"Nenu Andhra Pradesh lo 65 years widow ni. Naaku pension kavali."` → Click **YES** → Answer Ration Card (`Yes`), Income (`Below ₹1 lakh`), Existing Pension (`No`) → Inspect **NTR Bharosa Pension** & **NSAP** matches.
2. **Scenario B — Farmer:** Enter `"I am a farmer. Tell me about PM-KISAN."` → Answer State, Land Ownership, and Income Tax questions → Inspect **PM-KISAN** & **Annadata Sukhibhava**.
3. **Scenario C — Scholarship:** Enter `"I need a scholarship for my college education."` → Answer income & Aadhaar availability → Inspect **National Scholarship Portal (NSP)**.
4. **Scenario D — In-Place Correction:** During a pension flow, type `"No, my age is 60, not 65."` → Verify age updates to `60` without restarting conversation and refreshes matches.
5. **Scenario E — Application Guide:** Type `"How do I apply?"` (or tap **How to Apply**) → Navigate `NEXT`, `PREVIOUS`, `REPEAT`, `STOP`, `FINISH`.
6. **Scenario F — WhatsApp Checklist:** Type `"Send my document checklist."` (or tap **Document Checklist**) → Tick documents and verify the encoded WhatsApp click-to-chat link.

---

## 16. Data Accuracy Disclaimer, Limitations & Future Scope

- **Data Accuracy:** Scheme descriptions and links are curated from official Government of India and Government of Andhra Pradesh portals (`pmjay.gov.in`, `pmkisan.gov.in`, `pmayg.nic.in`, `nsap.nic.in`, `scholarships.gov.in`, `sspensions.ap.gov.in`, `drntrvaidyaseva.ap.gov.in`, `apagrisnet.gov.in`). Because state Government Orders and income thresholds change periodically, schemes include explicit verification dates and notices.
- **Limitations:** Prototype covers 8 representative Central + Andhra Pradesh schemes; browser speech recognition accuracy depends on local accent support and device browser; LokAI does not submit applications on behalf of citizens.
- **Future Scope:** Expansion to all 28 States/8 UTs via crowdsourced verified policy JSON schemas, Bhashini / Indic ASR integration for offline/regional dialects, IVR voice helpline integration for feature phones, and assisted kiosk mode for Grama/Ward Sachivalayams and Common Service Centres.
