# voiceOK — India's Multilingual Voice Assistant & Commerce Platform

> An accessible, voice-first digital assistant engineered for Bharat — supporting Indian languages, voice UPI payments, grocery search, deals, and daily tasks.

**voiceOK** is a hands-free, voice-first web application designed for accessibility across India. Users speak naturally in **Telugu, Tamil, Kannada, Hindi, Marathi, Hinglish, Tenglish, Tanglish, Kanglish, or Indian English**. voiceOK listens, displays interactive visual confirmation, and triggers actions across commerce, payments, entertainment, and everyday tasks with direct official application links.

---

## 🚀 Quick Start with Docker

You can launch and run the entire application locally with a single command. **No external API keys are required to start.**

```bash
docker compose up --build
```

- **Frontend:** [http://localhost:3000](http://localhost:3000)
- **Backend API:** [http://localhost:8000](http://localhost:8000)
- **Interactive Swagger Docs:** [http://localhost:8000/docs](http://localhost:8000/docs)

> **Browser Speech Support:** For voice recognition using the Web Speech API, Google Chrome or Chromium-based browsers are recommended. Direct text input and touch controls are fully functional across all browsers.

---

### 🔑 Offline Mode vs. Smart Cloud Mode

| Feature | Offline Mode (Default — Zero Keys) | Smart Cloud Mode (With Optional Keys) |
|---|---|---|
| **Landing Visual Tour** | ✅ Interactive canvas road with 8 milestone chapters | ✅ Interactive canvas road with 8 milestone chapters |
| **Data Privacy & Storage** | ✅ 100% Client-Side Chrome Cache (zero cloud accounts / zero passwords) | ✅ 100% Client-Side Chrome Cache (zero cloud accounts / zero passwords) |
| **Voice UPI Payments** | ✅ Local regex & numeral matcher (Google Pay, PhonePe, Paytm) | ✅ LLM-parsed amounts, payee disambiguation & safety verification |
| **Swiggy Grocery & Food** | ✅ Direct Swiggy Instamart search links for requested items | ✅ Swiggy MCP tool discovery and live catalog search |
| **Price Comparison** | ✅ Direct search links to Amazon, Flipkart, and Croma | ✅ Search result snippet price extraction and validation |
| **Movie Tickets** | ✅ Direct BookMyShow showtime and theatre search links | ✅ Snippet-verified cinema listings and showtimes |
| **WhatsApp by Voice** | ✅ Instant `wa.me` message composer in any language | ✅ Relationship contact lookup and message drafting |
| **YouTube & Music** | ✅ Direct YouTube & YouTube Music playback links | ✅ Voice query processing and song recommendations |
| **Indic Languages** | ✅ 10 Indian regional languages supported offline | ✅ High-speed Indic LLM response synthesis |

If an optional feature requires an API key that is not set, voiceOK gracefully falls back to local processing without disruption.

---

## 🌟 Core Features

1. **Voice-Assisted UPI Payments (`#upi`)**
   - Speak naturally: *"Rahul ko 500 rupaye bhej do"* or *"Amma ki 200 transfer cheyyi"*.
   - Pre-fills recipient and amount. Generates direct links for Google Pay, PhonePe, and Paytm with ₹2,000 threshold safety warnings.
   - **Non-custodial by design:** All payments are confirmed and authorized inside the user's official UPI app with their secret UPI PIN.

2. **Swiggy Instamart Grocery Search (`#grocery`)**
   - Speak: *"Order milk, bread and eggs on Swiggy"* or *"Doodh aur bread mangwa do"*.
   - Connects to Swiggy MCP (`https://mcp.swiggy.com/im`) with automatic tool discovery and direct product search links.

3. **Product Price Search (`#shopping`)**
   - Speak: *"Best deal on boAt earphones across Amazon and Flipkart"*.
   - Searches verified deals across Amazon, Flipkart, and Croma with validated pricing and store links.

4. **Cinema Showtimes & Tickets (`#movie`)**
   - Speak: *"Showtimes for Pushpa 2"* or *"BookMyShow movie tickets"*.
   - Direct BookMyShow and cinema listings for movies, showtimes, and nearby multiplexes.

5. **Camera & Document Scanner (`#photo`)**
   - Capture or upload receipts, bills, prescriptions, or documents.
   - Multimodal AI inspects document details, verifies totals, and enables 1-tap WhatsApp sharing.

6. **WhatsApp by Voice (`#whatsapp`)**
   - Speak: *"Tell Mom I am reaching in 10 minutes"* or *"Bete ko bolo kal subah milte hain"*.
   - Hands-free message composition to saved relationship contacts (*Mom*, *Beta*, *Doctor*).

7. **YouTube & Music Playback (`#youtube`)**
   - Speak: *"Play old Hindi hit songs"* or *"Morning calm flute music"*.
   - Direct audio and video streaming links without typing.

8. **Multilingual Architecture**
   - Full localization across 10 languages: Telugu, Tamil, Kannada, Hindi, Marathi, Hinglish, Tenglish, Tanglish, Kanglish, and Indian English.

---

## 🛠️ Architecture & Tech Stack

- **Frontend:** React 18, Vite 6, Lucide Icons, Canvas 3D Highway Road, Web Speech API (`SpeechRecognition` & `SpeechSynthesis`).
- **Backend:** FastAPI, Python 3.11, Uvicorn, Pydantic v2, SlowAPI rate-limiting.
- **Model Integration (Optional):** Groq API (`openai/gpt-oss-20b` for intent routing, `qwen/qwen3.8-27b` for multilingual Indic text generation, `llama-3.2-11b-vision-preview` for bill scanning).
- **Tools & Protocols:** Swiggy MCP (Model Context Protocol) Server integration, Cloudinary Media API.
- **Containerization:** Docker & Docker Compose v2.

---

## 🧪 Testing & Verification

Automated test suites ensure reliability across both frontend and backend:

### 1. Frontend Unit Tests (44/44 passing)
```bash
cd frontend
npm install
npm test
```
*Validates intent matcher, numeral conversions, multi-language speech triggers, safety limit handlers, and truthful non-overclaiming card copy.*

### 2. Backend Logic Unit Tests (20/20 passing)
```bash
pip install -r backend/requirements.txt
cd backend
python ../tests/backend_test.py
```
*Validates amount parsing, keyless grocery/shopping/movie fallbacks, Swiggy MCP tolerant parser, snippet price validation, and token security without needing external keys.*

### 3. Backend End-to-End Smoke Test
```bash
# With backend running on port 8000:
bash tests/smoke_test.sh
```
*Tests `/health`, keyless `/understand`, labelled demo responses, and payload size limit enforcement.*

### 4. Secret Scan
```bash
python tests/secret_scan.py
```
*Ensures 0 API keys or private credentials exist in the committed code.*

---

## ⚙️ Configuration (Optional `.env`)

To enable cloud AI models, copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Add your optional configuration keys:
```env
GROQ_API_KEY=your_groq_api_key
TAVILY_API_KEY=your_tavily_api_key
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_key
CLOUDINARY_API_SECRET=your_cloudinary_secret
```

---

## ☁️ Production Deployment (Render)

The repository includes a production-ready **`render.yaml` Blueprint** for automated deployment on [Render](https://render.com):

- **Backend**: FastAPI web service (`voiceok-backend`) on Python 3.11 with rate limiting and health checks.
- **Frontend**: Vite React static application (`voiceok-frontend`) served via global edge CDN.

### Live URLs
- **Web Application**: [https://voiceok-frontend.onrender.com](https://voiceok-frontend.onrender.com)
- **API Backend**: [https://voiceok-backend.onrender.com](https://voiceok-backend.onrender.com)
- **API Documentation**: [https://voiceok-backend.onrender.com/docs](https://voiceok-backend.onrender.com/docs)

---

## 🔒 Safety & Privacy

1. **Non-Custodial Payments:** voiceOK never stores credit card details, bank credentials, or UPI PINs. All payment execution occurs in the user's official UPI app (GPay, PhonePe, Paytm).
2. **Local Storage First:** Contact nicknames, memories, and chat history are saved securely on the user's device (`localStorage`).
3. **No Hidden Transactions:** voiceOK finds services and generates direct links — the final action is always confirmed by the user.
