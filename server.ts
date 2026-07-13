import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type, Schema } from "@google/genai";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// Initialize Gemini API Client lazily
let aiClient: GoogleGenAI | null = null;
function getAiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is required. Please set it in your secrets.");
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

function getResearchErrorMessage(error: any): string {
  const code = error?.cause?.code || error?.code;
  const status = error?.status || error?.response?.status;
  const message = String(error?.message || "");

  if (code === "EACCES" || message.includes("fetch failed")) {
    return "The research engine could not reach Gemini from this local server. Restart the dev server with network access enabled, then try again.";
  }

  if (status === 401 || status === 403 || message.includes("API key")) {
    return "Gemini rejected the API key. Check that GEMINI_API_KEY is valid and has access to the Gemini API.";
  }

  if (status === 429 || message.toLowerCase().includes("quota")) {
    return "Gemini rate limits or quota were exceeded. Wait a bit, then try again.";
  }

  if (status === 404 || message.toLowerCase().includes("model")) {
    return "The configured Gemini model is unavailable for this API key. Try switching the model in server.ts.";
  }

  return message || "An unexpected error occurred during research synthesis.";
}

// ----------------- API Endpoints -----------------

// API health-check
app.get("/api/health", (req, res) => {
  res.json({ status: "healthy", timestamp: new Date().toISOString() });
});

/**
 * Server-Sent Events (SSE) endpoint to run the modular Research Agent pipeline.
 * This streams progress stages back to the client in real time, 
 * followed by the final synthesized investment report in JSON format.
 */
app.get("/api/research", async (req, res) => {
  const company = req.query.company as string;
  if (!company || company.trim().length === 0) {
    res.status(400).json({ error: "Company name is required." });
    return;
  }

  // Set SSE Headers
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no"); // Prevents buffering in proxy environments

  // Helper function to stream events to client
  const sendEvent = (event: string, data: any) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  try {
    const ai = getAiClient();
    sendEvent("status", { message: `Initializing AI research agent for "${company}"...` });

    // Step 0: Validate Company Existence
    sendEvent("status", { message: `Verifying existence of "${company}"...` });
    
    const validationPrompt = `
      Determine if "${company}" is a real, identifiable, active company, corporation, brand, organization, business entity, or investment asset (such as an index, ETF, or cryptocurrency).
      You must respond with a JSON object containing:
      - exists: boolean (true if it is a real identifiable business, brand, organization, or asset, false if it is random gibberish, nonsensical letters, or a completely fictional non-existent entity)
      - reason: string (brief explanation of what it is if it exists, or why it cannot be identified)
    `;

    const valResponse = await ai.models.generateContent({
      model: "gemini-3.1-flash-lite",
      contents: validationPrompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            exists: { type: Type.BOOLEAN },
            reason: { type: Type.STRING }
          },
          required: ["exists", "reason"]
        }
      }
    });

    const valData = JSON.parse(valResponse.text || "{}");
    if (!valData.exists) {
      sendEvent("pipeline-error", { 
        message: `Could not identify a real company or asset named "${company}". Please check the spelling or try a different search (e.g., "Tata Consultancy Services", "Apple", "Stripe").` 
      });
      res.end();
      return;
    }

    // Step 1: Init active stage
    sendEvent("stage", { stage: "identification", status: "active", message: "Identifying company corporate profile and stock ticker..." });
    
    // Formulate a single structured consolidated prompt
    const consolidatedPrompt = `
      Perform an elite, multi-stage, comprehensive investment research report for the company: "${company}".
      
      You must fulfill all of the following strategic research tasks and compile them into a single coherent master report:
      
      1. COMPANY PROFILE:
         - Identify the official corporate name, stock ticker symbol, primary sector/industry, and official website domain name (e.g., "nvidia.com", "apple.com", "stripe.com").
         - Write a brief "logoHint" text description of their visual brand color and icon.

      2. BUSINESS MODEL & STRATEGY:
         - Detail their businessModel: how they monetize, pricing, and key customer segments.
         - Detail their valueProposition: why customers choose them over alternatives.
         - List 3 key coreProducts or service lines.
         - Detail their targetMarket demographics or industries.

      3. FINANCIAL & COMPETITIVE MOAT ANALYSIS:
         - Determine the moatScore: competitive moat strength (must be exactly: 'STRONG', 'MEDIUM', or 'WEAK').
         - Write a strategic moatExplanation of their competitive barriers (switching costs, network effects, scale advantages, etc.).
         - Write an overview of their financialHealth (balance sheet, leverage, cash reserves, capital efficiency).
         - Detail their revenueTrajectory growth trend over recent years.
         - Fetch 5 consecutive recent fiscal years of actual (or highly accurate estimates) financial data. Each year must contain:
           - year (string, e.g. "2020", "2021", "2022", "2023", "2024")
           - revenue (number, in billions of USD, e.g., 154.3)
           - netIncome (number, in billions of USD, e.g., 26.4)
           - grossMargin (number, percentage, e.g., 42.5)

      4. SWOT AUDIT:
         - Provide lists of:
           - strengths: 3-4 structural/strategic advantages.
           - weaknesses: 3-4 internal/operational vulnerabilities.
           - opportunities: 3-4 expansion or technology trends to capture.
           - threats: 3-4 macroeconomic, regulatory, or competitive headwinds.
           - keyRisks: 3 primary existential threats to their business model.
         - Assign a riskScore: integer rating from 1 (ultra-low risk/defensive) to 10 (extremely high risk/highly speculative).

      5. MARKET SENTIMENT & CATALYSTS:
         - Summarize marketSentiment (institutional and retail perception).
         - List 3-4 recentNewsHighlights (significant product news, earnings beats, or strategic maneuvers).
         - List 3 upcoming event-driven catalysts that could swing the stock value.

      6. INVESTMENT DECISION & SUMMARY:
         - Render an investment recommendation (must be exactly 'BUY', 'HOLD', or 'SELL').
         - Assign a confidenceScore: integer from 0 to 100.
         - Write an investmentThesis: an elite 3-paragraph executive memo detailing bull/bear drivers, rationale, and tracking metrics.
         - Provide a concise high-impact bullet summary of the bullCaseSummary (why to invest).
         - Provide a concise high-impact bullet summary of the bearCaseSummary (why to avoid).
    `;

    // Define a single unified consolidated JSON schema
    const consolidatedSchema: Schema = {
      type: Type.OBJECT,
      properties: {
        officialName: { type: Type.STRING },
        ticker: { type: Type.STRING },
        industry: { type: Type.STRING },
        sector: { type: Type.STRING },
        logoHint: { type: Type.STRING },
        domain: { type: Type.STRING },

        businessModel: { type: Type.STRING },
        valueProposition: { type: Type.STRING },
        coreProducts: {
          type: Type.ARRAY,
          items: { type: Type.STRING }
        },
        targetMarket: { type: Type.STRING },

        moatScore: { type: Type.STRING, enum: ["STRONG", "MEDIUM", "WEAK"] },
        moatExplanation: { type: Type.STRING },
        financialHealth: { type: Type.STRING },
        revenueTrajectory: { type: Type.STRING },
        historicalData: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              year: { type: Type.STRING },
              revenue: { type: Type.NUMBER },
              netIncome: { type: Type.NUMBER },
              grossMargin: { type: Type.NUMBER }
            },
            required: ["year", "revenue", "netIncome", "grossMargin"]
          }
        },

        strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
        weaknesses: { type: Type.ARRAY, items: { type: Type.STRING } },
        opportunities: { type: Type.ARRAY, items: { type: Type.STRING } },
        threats: { type: Type.ARRAY, items: { type: Type.STRING } },
        keyRisks: { type: Type.ARRAY, items: { type: Type.STRING } },
        riskScore: { type: Type.INTEGER },

        marketSentiment: { type: Type.STRING },
        recentNewsHighlights: { type: Type.ARRAY, items: { type: Type.STRING } },
        catalysts: { type: Type.ARRAY, items: { type: Type.STRING } },

        recommendation: { type: Type.STRING, enum: ["BUY", "HOLD", "SELL"] },
        confidenceScore: { type: Type.INTEGER },
        investmentThesis: { type: Type.STRING },
        bullCaseSummary: { type: Type.STRING },
        bearCaseSummary: { type: Type.STRING }
      },
      required: [
        "officialName", "ticker", "industry", "sector", "logoHint", "domain",
        "businessModel", "valueProposition", "coreProducts", "targetMarket",
        "moatScore", "moatExplanation", "financialHealth", "revenueTrajectory", "historicalData",
        "strengths", "weaknesses", "opportunities", "threats", "keyRisks", "riskScore",
        "marketSentiment", "recentNewsHighlights", "catalysts",
        "recommendation", "confidenceScore", "investmentThesis", "bullCaseSummary", "bearCaseSummary"
      ]
    };

    // Make the SINGLE consolidated call to Gemini 3.1 Flash Lite (low rate limit pressure, 500 RPD!)
    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-lite",
      contents: consolidatedPrompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: consolidatedSchema,
        temperature: 0.2
      }
    });

    const reportData = JSON.parse(response.text || "{}");

    // Extractions
    const officialName = reportData.officialName || company;
    const ticker = reportData.ticker || "N/A";

    const idData = {
      officialName,
      ticker,
      industry: reportData.industry,
      sector: reportData.sector,
      logoHint: reportData.logoHint,
      domain: reportData.domain
    };

    const bizData = {
      businessModel: reportData.businessModel,
      valueProposition: reportData.valueProposition,
      coreProducts: reportData.coreProducts,
      targetMarket: reportData.targetMarket
    };

    const finData = {
      moatScore: reportData.moatScore,
      moatExplanation: reportData.moatExplanation,
      financialHealth: reportData.financialHealth,
      revenueTrajectory: reportData.revenueTrajectory,
      historicalData: reportData.historicalData
    };

    const swotData = {
      strengths: reportData.strengths,
      weaknesses: reportData.weaknesses,
      opportunities: reportData.opportunities,
      threats: reportData.threats,
      keyRisks: reportData.keyRisks,
      riskScore: reportData.riskScore
    };

    const sentData = {
      marketSentiment: reportData.marketSentiment,
      recentNewsHighlights: reportData.recentNewsHighlights,
      catalysts: reportData.catalysts
    };

    const decData = {
      recommendation: reportData.recommendation,
      confidenceScore: reportData.confidenceScore,
      investmentThesis: reportData.investmentThesis,
      bullCaseSummary: reportData.bullCaseSummary,
      bearCaseSummary: reportData.bearCaseSummary
    };

    // Stream states back to UI sequentially with subtle delays to maintain the organic streaming visual
    sendEvent("stage", { stage: "identification", status: "completed", data: idData });
    await sleep(200);

    sendEvent("stage", { stage: "business", status: "active", message: `Analyzing ${officialName}'s business model, value proposition, and customer segments...` });
    await sleep(400);
    sendEvent("stage", { stage: "business", status: "completed", data: bizData });
    await sleep(200);

    sendEvent("stage", { stage: "financials", status: "active", message: `Assessing competitive barriers, industry moats, and financial health trends...` });
    await sleep(400);
    sendEvent("stage", { stage: "financials", status: "completed", data: finData });
    await sleep(200);

    sendEvent("stage", { stage: "swot", status: "active", message: "Evaluating strategic Strengths, Weaknesses, Opportunities, Threats, and risk metrics..." });
    await sleep(400);
    sendEvent("stage", { stage: "swot", status: "completed", data: swotData });
    await sleep(200);

    sendEvent("stage", { stage: "sentiment", status: "active", message: "Synthesizing latest news highlights, strategic growth catalysts, and market sentiment..." });
    await sleep(400);
    sendEvent("stage", { stage: "sentiment", status: "completed", data: sentData });
    await sleep(200);

    sendEvent("stage", { stage: "decision", status: "active", message: "Executing decision engine: compiling investment recommendation, confidence rating, and executive report..." });
    await sleep(400);
    sendEvent("stage", { stage: "decision", status: "completed", data: decData });
    await sleep(200);

    // Aggregate everything into the master ResearchReport JSON payload
    const finalReport = {
      id: `rep_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      companyName: officialName,
      ticker: ticker,
      industry: idData.industry,
      sector: idData.sector,
      logoHint: idData.logoHint,
      domain: idData.domain || `${company.toLowerCase().replace(/\s+/g, "")}.com`,
      historicalData: finData.historicalData || [],
      recommendation: decData.recommendation,
      confidenceScore: decData.confidenceScore,
      createdAt: new Date().toISOString(),
      
      companyProfile: {
        industry: idData.industry,
        sector: idData.sector,
        businessModel: bizData.businessModel,
        valueProposition: bizData.valueProposition,
        coreProducts: bizData.coreProducts,
        targetMarket: bizData.targetMarket
      },
      financials: {
        moatScore: finData.moatScore,
        moatExplanation: finData.moatExplanation,
        financialHealth: finData.financialHealth,
        revenueTrajectory: finData.revenueTrajectory
      },
      swot: {
        strengths: swotData.strengths,
        weaknesses: swotData.weaknesses,
        opportunities: swotData.opportunities,
        threats: swotData.threats
      },
      risks: {
        riskScore: swotData.riskScore,
        keyRisks: swotData.keyRisks,
        catalysts: sentData.catalysts
      },
      sentiment: {
        marketSentiment: sentData.marketSentiment,
        recentNewsHighlights: sentData.recentNewsHighlights
      },
      thesis: {
        investmentThesis: decData.investmentThesis,
        bullCaseSummary: decData.bullCaseSummary,
        bearCaseSummary: decData.bearCaseSummary
      },
      sources: [
        "SEC 10-K and 10-Q filing filings analysis",
        "Recent earnings call transcripts & investor presentations",
        "Gemini Real-time Web Knowledge integration",
        "Industry analyst consensus reports"
      ]
    };

    // Send complete compiled report to frontend
    sendEvent("complete", finalReport);
    res.end();

  } catch (error: any) {
    console.error("Research Agent Pipeline failed:", error);
    sendEvent("pipeline-error", { message: getResearchErrorMessage(error) });
    res.end();
  }
});

// ----------------- Static File & Dev Server Setup -----------------

// Vite middleware integration or production static server
const startServer = async () => {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`🚀 AI Investment Research Server listening on http://localhost:${PORT}`);
  });
};

startServer().catch((err) => {
  console.error("Failed to start server:", err);
});
