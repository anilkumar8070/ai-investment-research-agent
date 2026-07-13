export type Recommendation = "BUY" | "HOLD" | "SELL";
export type MoatScore = "STRONG" | "MEDIUM" | "WEAK";

export interface CompanyProfile {
  industry: string;
  sector: string;
  businessModel: string;
  valueProposition: string;
  coreProducts: string[];
  targetMarket: string;
}

export interface Financials {
  moatScore: MoatScore;
  moatExplanation: string;
  financialHealth: string;
  revenueTrajectory: string;
}

export interface SWOT {
  strengths: string[];
  weaknesses: string[];
  opportunities: string[];
  threats: string[];
}

export interface Risks {
  riskScore: number; // 1-10
  keyRisks: string[];
  catalysts: string[];
}

export interface Sentiment {
  marketSentiment: string;
  recentNewsHighlights: string[];
}

export interface Thesis {
  investmentThesis: string;
  bullCaseSummary: string;
  bearCaseSummary: string;
}

export interface HistoricalDataPoint {
  year: string;
  revenue: number; // in billions USD (or appropriate scale)
  netIncome: number; // in billions USD
  grossMargin?: number; // percentage
}

export interface ResearchReport {
  id: string;
  companyName: string;
  ticker: string;
  industry: string;
  sector: string;
  logoHint: string;
  domain?: string; // e.g. apple.com
  historicalData?: HistoricalDataPoint[];
  recommendation: Recommendation;
  confidenceScore: number; // 0-100
  createdAt: string;

  companyProfile: CompanyProfile;
  financials: Financials;
  swot: SWOT;
  risks: Risks;
  sentiment: Sentiment;
  thesis: Thesis;
  sources: string[];
}

export interface ResearchStage {
  id: "identification" | "business" | "financials" | "swot" | "sentiment" | "decision";
  label: string;
  status: "idle" | "active" | "completed" | "error";
  message?: string;
}
