# 📊 ResAgent: AI-Powered Autonomous Investment Research Agent

ResAgent is a production-grade, full-stack autonomous investment research platform designed for buy-side investment analysts, venture capital associates, and retail investors. It transforms standard company intelligence collection into a rigorous, multi-stage analytical reasoning graph, delivering structured, transparent, and defensible investment memos.

Unlike standard chatbots that provide surface-level responses, ResAgent acts as a programmatic researcher, executing modular reasoning pipelines, evaluating competitive moats, calculating quantitative risk ratings, and generating high-fidelity research memos.

---

## 🏗️ System Architecture

ResAgent utilizes a **stateless, real-time backend agent** integrated with a **highly reactive single-view client** and **durable client-side cloud persistence** (Firebase).

### 1. Architectural Sequence Diagram

```
[ Client Portal ]             [ Express Backend ]             [ Gemini 2.5 API ]            [ Cloud Firestore ]
        │                             │                               │                              │
        │─── 1. Authenticate (Anon) ───────────────────────────────────────────────────────────▶│   (Auth)
        │◀── 2. Session Token ─────────────────────────────────────────────────────────────────│
        │                             │                               │                              │
        │─── 3. GET /api/research ───▶│                               │                              │
        │      (SSE Stream Initiation)│                               │                              │
        │                             │─── 4. Stage 1: ID Ticker ────▶│                              │
        │◀── 5. Push Stage Progress ──│◀── 5. Raw JSON Response ──────│                              │
        │                             │                               │                              │
        │                             │─── 6. Stage 2-5 Analysis ────▶│                              │
        │◀── 7. Push Stage Progress ──│◀── 7. Segmented JSONs ────────│                              │
        │                             │                               │                              │
        │                             │─── 8. Stage 6: Verdict Memo ─▶│                              │
        │◀── 9. Push Compiled Report ─│◀── 9. Finished Synthesis ─────│                              │
        │                             │                               │                              │
        │─── 10. Store Report Payload ────────────────────────────────────────────────────────▶│   (Firestore)
        │                             │                               │                              │
        │─── 11. Toggle Bookmark ─────────────────────────────────────────────────────────────▶│   (Firestore)
```

### 2. Why This Architecture? (Technical Trade-Offs)

#### **Server-Sent Events (SSE) vs. REST Polling vs. WebSockets**
* **REST Polling**: High overhead, constant HTTP handshake delays, and laggy, non-continuous progress logs.
* **WebSockets**: Bi-directional communication is overkill. Sockets introduce complex connection tracking, heartbeats, and scaling difficulties on serverless environments like Google Cloud Run.
* **SSE (Selected)**: Light, single HTTP-based unidirectional streaming. Ideal for streaming sequential progress events (Stage 1 to 6) and logs directly from server to browser with minimal latency and high resilience.

#### **Stateless Agent Backend + Client-Side Firebase SDK**
* Keeping the backend Express API completely **stateless** means it scales horizontally near-instantly with zero cold-start bottlenecks.
* Offloading document persistence and bookmark states to the browser via the **Firebase Web Client SDK** protects API keys, prevents server database connection pooling bottlenecks, and handles high concurrency elegantly.

---

## 🛠️ Tech Stack & Implementation Details

* **Frontend**: React 19, TypeScript, Tailwind CSS v4, Motion, Lucide Icons.
* **Backend**: Node.js, Express, TypeScript, tsx, esbuild.
* **AI Engine**: `@google/genai` TypeScript SDK (powered by `gemini-2.5-flash` with Structured JSON Schemas).
* **Persistence**: Firebase Firestore (custom partitioned DB schemas), Firebase Anonymous Auth.
* **Printing/Exporting**: Native CSS `@media print` directives for high-fidelity PDF reporting.

---

## 📈 Modular AI Agent Pipeline (6 Core Stages)

Rather than asking the LLM a single prompt, the backend executes a rigorous, sequential analytical workflow using strict JSON output formats to enforce safety:

1. **Company Identification**: Resolves input into official corporate entity name, stock ticker symbol, and sector classification.
2. **Business Model Analysis**: Assesses capitalization strategies, monetization models, flagship offerings, and market demographic targets.
3. **Moat & Financials**: Determines the structural durability of competitive barriers (Strong, Medium, Weak) and charts historical balance sheet strength.
4. **SWOT Audit**: Conducts a strategic analysis of Strengths, Weaknesses, Opportunities, and Threats.
5. **News & Sentiment Analysis**: Scrapes news highlights, institutional market biases, and tracks risk indicators.
6. **Investment Synthesis**: Renders final recommendation (`BUY`, `HOLD`, `SELL`), calculates a confidence score, and compiles a formal 3-paragraph hedge-fund style investment memorandum.

---

## 🧪 Senior Interview Preparation: Deep-Dive Q&A

During your technical interviews, engineering managers and architects will drill into your design. Be ready with these elite-level answers:

### **Q1: Why did you use Gemini's responseSchema (Structured JSON) instead of standard text parsing or regex extraction?**
> **Answer**: Relying on prompt engineering to "return JSON" is highly unreliable in production. LLMs can truncate outputs, prepend markdown blocks, or alter key names, causing JSON parsing errors on the client. By utilizing the modern `@google/genai` `responseSchema` backed by `Type.OBJECT` declarations, we instruct the model to perform constrained sampling. This guarantees that the response complies exactly with our TypeScript `ResearchReport` contracts, removing runtime parsing failures completely.

### **Q2: How does the application prevent infinite loops and ensure API safety with missing environment secrets?**
> **Answer**: We utilize lazy initialization patterns on the backend SDK client. The server checks for the existence of `GEMINI_API_KEY` only when a request is made, failing fast with a clean HTTP status rather than crashing the Express server. In the browser, we use connection timeouts and EventSource closures to prevent zombie socket leaks on network failure.

### **Q3: How does client-side Firestore authentication protect data privacy for multiple concurrent users?**
> **Answer**: We bootstrap the application using **Firebase Anonymous Authentication**. On load, each user is dynamically assigned a unique UID. We deployed secure declarative rules inside `firestore.rules` that restrict document access:
> ```rules
> allow read, update, delete: if request.auth != null && resource.data.userId == request.auth.uid;
> ```
> This prevents cross-tenant data leakage. It ensures users can only read and modify their own research histories and bookmarks, even though no formal login credentials were required on day one.

---

## 🚀 Repository Management & Branching Strategy

To make your repository look like it was managed by an elite team:

### 1. Commit Message Conventions (Conventional Commits)
Never commit with generic messages. Use semantic categorizations:
* `feat(agent): implement SSE stage streaming and structured Gemini schemas`
* `fix(firebase): correct firestore db initialization signature`
* `docs(readme): compile comprehensive system architecture and interview prep guide`
* `style(dashboard): polish swot bento grid and radial confidence dials`

### 2. Professional Branch Strategy (GitFlow MVP)
* `main`: Protected production branch. Represents the live deployed application.
* `develop`: Integration branch where features are compiled.
* `feature/ai-pipeline`: Modular development of backend Express routes and Gemini model prompting.
* `feature/ui-dashboard`: Layout, design tokens, and components compilation.

---

## 📦 Setup and Deployment Guide

### Prerequisites
* Node.js v18 or higher.
* Firebase account and GCP credentials.

### Local Installation
1. Clone the repository.
2. Install all dependencies:
   ```bash
   npm install
   ```
3. Set up your local `.env` variables from `.env.example`:
   ```env
   GEMINI_API_KEY="YOUR_ACTUAL_SECRETS_KEY"
   ```
4. Run the development environment:
   ```bash
   npm run dev
   ```
   The dev server will boot and serve the client + custom Express middleware on `http://localhost:3000`.

### Production Deployment (GCP / Cloud Run)
1. Build the production application bundle:
   ```bash
   npm run build
   ```
   This compiles static client assets into `dist/` and bundles the Express server into `dist/server.cjs`.
2. Deploy to Cloud Run using Google Cloud Build:
   ```bash
   gcloud run deploy resagent --source . --port 3000
   ```
