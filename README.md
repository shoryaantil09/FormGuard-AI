# FormGuard AI
**Fill smarter. Browse safer.**

A privacy-conscious browser extension hackathon prototype for online form assistance and risk awareness.

## Quick start
1. Download this repository as a ZIP and extract it. In desktop Chrome open `chrome://extensions`, enable Developer mode and choose Load unpacked. Select the extracted folder containing manifest.json.
2. For the demo, open Terminal in that folder and run `python3 -m http.server 8000`. Visit `http://localhost:8000/demo/safe-form.html` or `http://localhost:8000/demo/suspicious-form.html`.
3. Pin the extension, click it, then Scan this page. Open settings using the gear. Add a temporary Gemini API key from https://aistudio.google.com/apikey and optional dummy autofill profile. The model may be left blank for discovery. Click Explain with Gemini after scanning.

## Demo narrative
A fictional workshop form shows ordinary fields and permits approved basic autofill. A fictional scholarship form requesting OTP and banking details with a fee and urgency triggers a high concern score and disables autofill. Gemini explains generic risk signals in English or Hindi.

## Architecture and privacy
Manifest V3, vanilla JS, local heuristic engine, optional Gemini REST request. On-demand active tab access. No form values are collected by the scanner or sent to Google. Gemini receives generic categories and fixed risk messages, not raw labels, page text or URL. Optional profile and key are stored locally, not encrypted; only use a revocable test key for this prototype. No automatic submission. A production version needs a backend for key protection, security review, and robust page-change handling.

## Limitations
Risk scores are heuristics, not calibrated probabilities or proof of fraud. False positives and negatives are expected. Only visible main-frame fields are scanned; shadow DOM, dynamic apps, complex forms and cross-origin iframes are not fully supported. Autofill supports a small whitelist of common text fields and is disabled when the score is 20 or above. Gemini output may be wrong and is not a safety certification. Live browser and API tests need to be performed with Chrome and a test API key.

## Local tests
`node test.js` checks the local risk engine. No external dependencies.
