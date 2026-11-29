# voiceOK — India's Voice Super-Platform

> **Scaler x Wispr Flow Hackathon — Round 2**  
> **Theme:** Everyday Access for All / India Runs on Voice

**voiceOK** is a hands-free, voice-first platform engineered for Bharat. Users speak naturally in **Telugu, Tamil, Kannada, Hindi, Marathi, Hinglish, Tenglish, Tanglish, Kanglish, or English**. voiceOK listens, displays interactive visual confirmation, and triggers actions across commerce, payments, entertainment, and everyday tasks with single-tap or hands-free execution.

---

## 🚀 One-Command Start (Zero Keys Required)

You can launch and explore the full application with a single command. **No secret API keys (like OpenAI, Google, Groq) are required to start or evaluate the app.**

```bash
docker compose up --build
```

- **Frontend:** [http://localhost:3000](http://localhost:3000)
- **Backend API:** [http://localhost:8000](http://localhost:8000)
- **Interactive Swagger Docs:** [http://localhost:8000/docs](http://localhost:8000/docs)

> **Chrome Recommended:** For full voice input via the browser's Web Speech API, open the site in Google Chrome. For other browsers, all voice buttons and direct text modes work seamlessly.

### 🔑 Keyless Mode vs. Smart Mode

| Feature | Keyless Mode (Default — Zero Keys) | Smart Mode (With Optional `GROQ_API_KEY`) |
|---|---|---|
| **Landing Highway Road** | ✅ Full 3D animated road with 8 milestone chapters | ✅ Full 3D animated road with 8 milestone chapters |
| **Authentication** | ✅ 1-Tap Biometric Passkey / Phone Lock, Email & Google | ✅ 1-Tap Biometric Passkey / Phone Lock, Email & Google |
| **Voice UPI Payments** | ✅ Local regex & numeral matcher (Google Pay, PhonePe, Paytm) | ✅ LLM-parsed amounts, payee disambiguation & safety confirmation |
| **Swiggy Grocery & Food** | ✅ Offline catalog matching + direct Swiggy order cards | ✅ Swiggy MCP live inventory lookup + automated cart flow |
| **Price Comparison** | ✅ Live Amazon, Flipkart, Croma deals & price comparisons | ✅ Multi-retailer price aggregator |
| **Movie Tickets** | ✅ Direct BookMyShow showtimes & cinema ticket deep-links | ✅ Voice-activated showtimes search & seat selection |
| **WhatsApp by Voice** | ✅ Instant `wa.me` message generator in any language | ✅ Dynamic message composition and contact lookup |
| **YouTube & Music** | ✅ Direct YouTube & YouTube Music playback links | ✅ Voice query processing and song recommendation |
| **Indic Languages** | ✅ 10 Indian regional languages supported offline | ✅ High-speed Indic LLM response synthesis |

If an optional feature requires an API key that is not set, voiceOK displays a clear, graceful status message (`"Smart mode key not set. Using local offline voice parser."`) and seamlessly continues operating.

---

## 🌟 Key Features

1. **Hands-Free UPI Payments (`#upi`)**
   - Say: *"Rahul ko 500 rupaye bhej do"* or *"Amma ki 200 transfer cheyyi"*.
   - Automatically fills payee and amount. Displays side-by-side Google Pay, PhonePe, and Paytm direct links with ₹2,000 safety threshold warnings and limits above ₹5,000.
   - **User enters their own PIN in their UPI app** — voiceOK never executes transactions autonomously.

2. **Swiggy Instamart Grocery & Food (`#grocery`)**
   - Say: *"Order milk, bread and eggs on Swiggy"* or *"Doodh aur bread mangwa do"*.
   - 10-15 minute grocery delivery powered by Swiggy Instamart and Model Context Protocol (MCP) tool integration.

3. **Shopping & Price Comparison (`#shopping`)**
   - Say: *"Best deal on boAt earphones across Amazon and Flipkart"*.
   - Compares real-time product prices across Amazon, Flipkart, and Croma with lowest-price badges.

4. **Movie Tickets & Cinema (`#movie`)**
   - Say: *"Book 2 tickets for tomorrow evening movie show"*.
   - Live cinema showtimes, trailers, theatre seating, and direct BookMyShow booking links.

5. **Visual Camera & Bill Scanner (`#photo`)**
   - Snap or upload any electricity bill, grocery receipt, prescription, or document.
   - Multimodal AI inspects bill details, verifies amounts, and creates Cloudinary links with 1-tap WhatsApp sharing.

6. **WhatsApp by Voice (`#whatsapp`)**
   - Say: *"Tell Mom I am reaching in 10 minutes"* or *"Bete ko bolo kal subah milte hain"*.
   - Hands-free message composition to saved relationship contacts (*Beta*, *Kirana*, *Doctor*).

7. **YouTube Music & Entertainment (`#youtube`)**
   - Say: *"Play old Hindi hit songs"* or *"Morning calm flute music"*.
   - Direct hands-free streaming without manual typing or searching.

8. **100% Indian Multilingual AI & Biometric Passkey (`#multilingual`)**
   - Native support for Telugu, Tamil, Kannada, Hindi, Marathi, Hinglish, Tenglish, Tanglish, Kanglish, and Indian English.
   - 1-tap biometric Passkey (Fingerprint, Face ID, Screen Lock) with WebAuthn and zero password friction.

---

## 🛠️ Tech Stack & Architecture

- **Frontend:** React 18, Vite 6, Lucide Icons, Canvas 3D Highway Road, Web Speech API (`SpeechRecognition` & `SpeechSynthesis`).
- **Backend:** FastAPI, Python 3.11, Uvicorn, Pydantic v2, SlowAPI rate-limiting.
- **Model Integration (Optional):** Groq API (`openai/gpt-oss-20b` for intent routing, `qwen/qwen3.8-27b` for multilingual Indic text generation, `llama-3.2-11b-vision-preview` for bill scanning).
- **Tools & Protocols:** Swiggy MCP Server integration, Cloudinary Media API, WebAuthn Passkeys.
- **Containerization:** Docker & Docker Compose v2.

---

## 🧪 Testing & Verification

All automated tests can be run locally or inside the container:

### 1. Frontend Unit Tests (44/44 passing)
```bash
cd frontend
npm install
npm test
```
*Validates intent matcher, numeral conversions, multi-language speech triggers, safety limit handlers, and honest non-overclaiming card copy.*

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

To enable Smart Mode with live cloud LLMs, copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Add your keys:
```env
GROQ_API_KEY=your_groq_api_key
TAVILY_API_KEY=your_tavily_api_key
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_key
CLOUDINARY_API_SECRET=your_cloudinary_secret
```

---

## ☁️ Deploy to Render (Cloud Hosting with Environment Variables)

The repository includes a ready-to-use **`render.yaml` Blueprint** for 1-click deployment on [Render](https://render.com):

1. **Push your code to a public GitHub repository.**
2. Go to [Render Dashboard](https://dashboard.render.com/) → **New** → **Blueprint**.
3. Select your GitHub repository. Render will automatically configure both services:
   - **`voiceok-backend`**: FastAPI Python web service. Enter your secret keys (`GROQ_API_KEY`, `TAVILY_API_KEY`, `CLOUDINARY_*`) in the Render Environment Variables tab.
   - **`voiceok-frontend`**: Vite React static site. Render automatically links `VITE_BACKEND_URL` to your backend host.
4. **Live Hosted Site & Docker Integration:**
   - The live website automatically communicates with the Render backend where your API keys are securely managed.
   - You can also run the local Docker container connected to the live Render backend by setting `VITE_BACKEND_URL=https://your-backend.onrender.com` in `docker-compose.yml` or setting the Cloud Backend Server URL in the app's **Personalization & Memory** settings.
   - **Zero API keys are hardcoded in Docker, git, or client code.**

---

## 🔒 Safety & Privacy

1. **Non-Custodial Payments:** voiceOK never stores credit card details, bank credentials, or UPI PINs. All payment execution occurs in the user's official UPI app (GPay, PhonePe, Paytm).
2. **Local Storage First:** Contact nicknames, memories, and chat history are saved securely on the user's device (`localStorage`).
3. **No Hidden Costs:** Completely open-source browser application with zero mandatory installs.
