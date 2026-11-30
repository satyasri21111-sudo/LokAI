# LokAI — 3-Minute YouTube Demonstration Script

**Total Runtime:** 2 minutes 55 seconds (175 seconds — strictly under the 180-second limit)  
**Mode Used:** Zero-key Built-In Demo Mode running locally via `docker compose up --build` at `http://localhost:3000` (using Chrome for Web Speech API voice input & spoken audio output).

---

## 0:00 – 0:20 | The Problem (20 seconds)

- **On-Screen Action:** Show a clean split slide or the LokAI Home Screen at `http://localhost:3000`, briefly highlighting the tagline *"Government Benefits. Made Accessible."*
- **Narration:**
  > "Across India, millions of senior citizens, farmers, and students qualify for vital government welfare schemes—yet miss out because rules are buried across dozens of complex portals. Many travel repeatedly to service centres just to ask what documents to bring. We built **LokAI** to make discovering and understanding government benefits as simple as having a conversation."

---

## 0:20 – 0:40 | Introducing LokAI & Language Selection (20 seconds)

- **On-Screen Action:**
  1. Point to the unobtrusive top notice: *"API key not set — running in built-in demo mode."*
  2. Click the **Language Selector** dropdown showing Auto Detect, Telugu, Hindi, Tamil, Marathi, and Indian English. Leave on **Auto Detect** (or select **Telugu**).
  3. Point to the large saffron microphone button, text input fallback, and three starter prompts.
- **Narration:**
  > "LokAI starts with a single Docker command and zero API keys required. Notice the clean, high-contrast civic interface designed for low-literacy and senior users. Citizens can pick Telugu, Hindi, Tamil, Marathi, Indian English, or Auto Detect—and either speak with one tap or type naturally."

---

## 0:40 – 1:25 | Live Telglish Pension Request & Correction (45 seconds)

- **On-Screen Action:**
  1. Tap the **Microphone button** (or click/type into the box) and speak clearly:
     - **Sample Spoken User Input:** *"Nenu Andhra Pradesh lo 65 years widow ni. Naaku pension kavali."*
  2. Show the recognized speech appear and LokAI's spoken & displayed response:
     - **Expected LokAI Response:** *"నమస్కారం! I understood that you are 65 years old, live in Andhra Pradesh, are a widow, and are asking about pension benefits. Is that correct?"* with large **YES** and **NO** buttons.
  3. Demonstrate natural in-place correction by typing or speaking:
     - **Sample User Input:** *"No, my age is 60, not 65."*
  4. Show LokAI updating the **Understood details** strip from `Age: 65` to `Age: 60` without restarting the conversation!
- **Narration:**
  > "Watch what happens when a citizen speaks naturally in mixed Telugu-English—Telglish. LokAI extracts Andhra Pradesh, age 65, widow status, and pension intent, then confirms before proceeding. And if speech recognition mishears or the user makes a mistake, saying 'No, my age is 60, not 65' updates just the age in place without starting over."

---

## 1:25 – 1:55 | Eligibility Questions & Real Scheme Matching (30 seconds)

- **On-Screen Action:**
  1. Tap the large **Yes** button for *"Do you have a ration card (AP Rice Card)?"*
  2. Tap **Below ₹1 lakh** for *"What is your approximate annual family income?"*
  3. Tap **No** for *"Do you already receive any government pension?"*
  4. Highlight the live **Matching Schemes for You** panel on the right showing **NTR Bharosa Pension Scheme (Andhra Pradesh)** and **NSAP Central Pension** with status *"Potentially eligible"*, reasons matched, official verification notes, and the preliminary guidance disclaimer.
- **Narration:**
  > "LokAI asks one short question at a time—never asking for Aadhaar numbers, OTPs, or bank details. Behind the scenes, a deterministic rule engine checks official Central and Andhra Pradesh scheme criteria. Immediately, NTR Bharosa Pension and NSAP appear with clear match reasons, required documents, and honest verification disclaimers."

---

## 1:55 – 2:30 | Step-by-Step Guided Application Process (35 seconds)

- **On-Screen Action:**
  1. Click **How to Apply** on **NTR Bharosa Pension Scheme** (or type *"How do I apply?"*).
  2. Show **Step 1 of 5** in large readable text as LokAI reads it aloud.
  3. Click **NEXT** to move to **Step 2: Visit Your Local Grama or Ward Sachivalayam**, pointing out the scheme-specific instructions and the **Voice Command** control (*"Next"*, *"Previous"*, *"Repeat"*, *"Stop"*).
  4. Step quickly to **FINISH** to show the completion screen honestly stating that the application must be submitted at the official Sachivalayam / portal.
- **Narration:**
  > "Finding a scheme is only half the battle. Tapping 'How to Apply' opens a scheme-specific, one-step-at-a-time audio walkthrough. Each step is read aloud in plain language and pauses until the citizen clicks or says 'Next' or 'Repeat'—guiding them directly to their local Grama or Ward Sachivalayam without ever falsely claiming the application was submitted."

---

## 2:30 – 2:50 | Document Checklist & WhatsApp Sharing (20 seconds)

- **On-Screen Action:**
  1. Click **Open Document Checklist & WhatsApp** (or type *"Send my document checklist."*).
  2. Tick **Aadhaar Card** and **Andhra Pradesh Rice Card**—watch the completion progress bar update (`2 of 5 ready`).
  3. Click **Preview message** and point to the **Send Checklist to WhatsApp** button generating an encoded `wa.me` link containing scheme name, required documents, steps, and `https://sspensions.ap.gov.in`.
- **Narration:**
  > "Finally, LokAI generates a checklist tailored only to that scheme. Citizens can tick off papers they already have, listen to where to get missing certificates, print it, or tap 'Send Checklist to WhatsApp' so their family or village volunteer has the exact checklist and official portal link."

---

## 2:50 – 3:00 | Closing Statement & Impact (10 seconds)

- **On-Screen Action:** Return briefly to the clean LokAI header and footer disclaimer.
- **Narration:**
  > "LokAI bridges the last mile between public welfare and everyday citizens—voice-first, privacy-safe, multilingual, and runnable anywhere. Government benefits, finally made accessible. Thank you."
