import { useState } from "react";
import { ResearchReport } from "../types";
import { 
  FileText, 
  Briefcase, 
  TrendingUp, 
  Grid, 
  MessageSquare, 
  ThumbsUp, 
  ThumbsDown, 
  CheckCircle, 
  AlertTriangle, 
  Lightbulb,
  Cpu,
  BarChart4,
  Calculator
} from "lucide-react";
import Markdown from "react-markdown";
import HistoricalPerformanceChart from "./HistoricalPerformanceChart";
import InteractiveValuationModel from "./InteractiveValuationModel";

interface TabbedAnalysisProps {
  report: ResearchReport;
}

type TabType = "thesis" | "profile" | "financials" | "swot" | "sentiment" | "valuation";

export default function TabbedAnalysis({ report }: TabbedAnalysisProps) {
  const [activeTab, setActiveTab] = useState<TabType>("thesis");

  const tabs = [
    { id: "thesis" as const, label: "Investment Memo", subtitle: "Core thesis & analyst summary", icon: FileText },
    { id: "profile" as const, label: "Business Model", subtitle: "Value prop, offerings & TAM", icon: Briefcase },
    { id: "financials" as const, label: "Moat & Financials", subtitle: "Defensibility & historical stats", icon: TrendingUp },
    { id: "swot" as const, label: "SWOT Audit", subtitle: "Strategic strengths & hazards", icon: Grid },
    { id: "sentiment" as const, label: "News & Sentiment", subtitle: "Recent catalysts & consensus", icon: MessageSquare },
    { id: "valuation" as const, label: "Valuation Sandbox", subtitle: "Interactive DCF forecast tool", icon: Calculator },
  ];

  return (
    <div id="tabbed-analysis" className="bg-white border border-slate-150 rounded-2xl overflow-hidden mt-8 animate-fade-in shadow-xs grid grid-cols-1 lg:grid-cols-12 min-h-[600px]">
      
      {/* Tab Navigation Sidebar */}
      <div className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-slate-100 bg-slate-50/50 p-4 lg:p-5 flex flex-col gap-1 no-print">
        <div className="px-3.5 mb-3 hidden lg:block">
          <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest block">Analysis Sections</span>
          <p className="text-[11px] text-slate-450 mt-0.5">Comprehensive deep dive report</p>
        </div>
        
        <div className="flex lg:flex-col gap-2 overflow-x-auto lg:overflow-x-visible pb-2 lg:pb-0 scrollbar-thin">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 lg:flex-initial flex items-center lg:items-start gap-3 p-3 lg:p-3.5 rounded-xl transition-all duration-200 cursor-pointer text-left group whitespace-nowrap lg:whitespace-normal shrink-0 ${
                  isActive
                    ? "bg-slate-900 text-white shadow-sm font-semibold"
                    : "text-slate-600 hover:text-slate-950 hover:bg-slate-100/70"
                }`}
              >
                <div className={`p-1.5 lg:p-2 rounded-lg shrink-0 ${
                  isActive 
                    ? "bg-slate-800 text-white" 
                    : "bg-slate-200/50 text-slate-500 group-hover:bg-slate-200 group-hover:text-slate-700"
                }`}>
                  <Icon className="w-4 h-4 lg:w-4.5 lg:h-4.5" />
                </div>
                <div className="min-w-0 pr-1 text-left">
                  <div className={`text-xs font-bold tracking-tight ${isActive ? 'text-white' : 'text-slate-800'}`}>
                    {tab.label}
                  </div>
                  <div className={`text-[10px] mt-0.5 hidden lg:block leading-normal ${isActive ? 'text-slate-400' : 'text-slate-400 group-hover:text-slate-500'}`}>
                    {tab.subtitle}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Content Panels */}
      <div className="lg:col-span-9 p-6 md:p-8 bg-white">
        
        {/* TAB 1: EXECUTIVE THESIS */}
        {activeTab === "thesis" && (
          <div className="space-y-8">
            {/* Bull / Bear Side-by-Side Highlight Cards */}
            <div className="grid md:grid-cols-2 gap-6">
              <div className="bg-emerald-50 border border-emerald-100 rounded p-5 shadow-sm">
                <div className="flex items-center gap-2.5 mb-3 text-emerald-800 font-bold font-sans">
                  <ThumbsUp className="w-5 h-5 text-emerald-600" />
                  <h4>The Bull Case Synopsis</h4>
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {report.thesis.bullCaseSummary}
                </p>
              </div>

              <div className="bg-rose-50 border border-rose-100 rounded p-5 shadow-sm">
                <div className="flex items-center gap-2.5 mb-3 text-rose-800 font-bold font-sans">
                  <ThumbsDown className="w-5 h-5 text-rose-600" />
                  <h4>The Bear Case Synopsis</h4>
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {report.thesis.bearCaseSummary}
                </p>
              </div>
            </div>

            {/* Structured Markdown Thesis */}
            <div className="bg-white border border-slate-100 rounded p-6 md:p-8 shadow-sm">
              <h3 className="font-sans text-lg md:text-xl font-bold text-slate-900 mb-4 flex items-center gap-2">
                <BarChart4 className="w-5 h-5 text-slate-900" />
                Senior Analyst Memorandum
              </h3>
              <div className="prose prose-slate max-w-none text-slate-700 leading-relaxed text-sm md:text-base space-y-4">
                <div className="markdown-body">
                  <Markdown>{report.thesis.investmentThesis}</Markdown>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: COMPANY PROFILE */}
        {activeTab === "profile" && (
          <div className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              
              {/* Business Model */}
              <div className="bg-white border border-slate-100 rounded p-6 shadow-sm">
                <h4 className="font-sans font-bold text-base text-slate-900 mb-3 flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-slate-800" />
                  Monetization & Business Model
                </h4>
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {report.companyProfile.businessModel}
                </p>
              </div>

              {/* Value Proposition */}
              <div className="bg-white border border-slate-100 rounded p-6 shadow-sm">
                <h4 className="font-sans font-bold text-base text-slate-900 mb-3 flex items-center gap-2">
                  <Lightbulb className="w-4 h-4 text-slate-800" />
                  Market Value Proposition
                </h4>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {report.companyProfile.valueProposition}
                </p>
              </div>

            </div>

            {/* Core Products & Target Market */}
            <div className="grid md:grid-cols-3 gap-6">
              
              <div className="bg-white border border-slate-100 rounded p-6 md:col-span-2 shadow-sm">
                <h4 className="font-sans font-bold text-base text-slate-900 mb-4">
                  Flagship Offerings & Service Lines
                </h4>
                <div className="grid sm:grid-cols-2 gap-3.5">
                  {report.companyProfile.coreProducts.map((product, i) => (
                    <div key={i} className="flex items-start gap-2.5 bg-slate-50 border border-slate-100 rounded p-3">
                      <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span className="text-xs text-slate-700 font-medium leading-relaxed">{product}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-slate-100 rounded p-6 shadow-sm">
                <h4 className="font-sans font-bold text-base text-slate-900 mb-3">
                  Target Addressable Market
                </h4>
                <p className="text-xs text-slate-700 leading-relaxed">
                  {report.companyProfile.targetMarket}
                </p>
              </div>

            </div>
          </div>
        )}

        {/* TAB 3: MOAT & FINANCIALS */}
        {activeTab === "financials" && (
          <div className="space-y-6">
            
            {/* Interactive Previous Data Graph */}
            <HistoricalPerformanceChart 
              companyName={report.companyName}
              ticker={report.ticker}
              historicalData={report.historicalData}
            />

            {/* Moat Section */}
            <div className="bg-white border border-slate-100 rounded p-6 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4 pb-4 border-b border-slate-100">
                <div>
                  <h4 className="font-sans font-bold text-lg text-slate-900">
                    Competitive Moat Integrity
                  </h4>
                  <p className="text-xs text-slate-450">
                    Degree of structural and operational defensibility
                  </p>
                </div>
                <div>
                  <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-bold border uppercase tracking-wider ${
                    report.financials.moatScore === "STRONG" 
                      ? "bg-emerald-50 text-emerald-700 border-emerald-100"
                      : report.financials.moatScore === "MEDIUM"
                      ? "bg-amber-50 text-amber-700 border-amber-100"
                      : "bg-rose-50 text-rose-700 border-rose-100"
                  }`}>
                    {report.financials.moatScore} Moat Defensibility
                  </span>
                </div>
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">
                {report.financials.moatExplanation}
              </p>
            </div>

            {/* Financial Health and Trajectory */}
            <div className="grid md:grid-cols-2 gap-6">
              
              <div className="bg-white border border-slate-100 rounded p-6 shadow-sm">
                <h4 className="font-sans font-bold text-base text-slate-900 mb-3">
                  Balance Sheet Strength & Operational Health
                </h4>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {report.financials.financialHealth}
                </p>
              </div>

              <div className="bg-white border border-slate-100 rounded p-6 shadow-sm">
                <h4 className="font-sans font-bold text-base text-slate-900 mb-3">
                  Historical & Projected Growth Trajectory
                </h4>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {report.financials.revenueTrajectory}
                </p>
              </div>

            </div>
          </div>
        )}

        {/* TAB 4: SWOT GRID */}
        {activeTab === "swot" && (
          <div className="space-y-6">
            <div className="grid sm:grid-cols-2 gap-6">
              
              {/* STRENGTHS */}
              <div className="bg-emerald-50/40 border border-emerald-100/80 rounded p-6 shadow-sm">
                <div className="flex items-center gap-2 mb-4 text-emerald-800 font-bold font-sans">
                  <CheckCircle className="w-5 h-5 text-emerald-600" />
                  <h4>Internal Strengths</h4>
                </div>
                <ul className="space-y-3.5">
                  {report.swot.strengths.map((item, i) => (
                    <li key={i} className="flex gap-2.5 items-start text-xs text-slate-700 leading-relaxed">
                      <span className="text-emerald-500 font-extrabold select-none">•</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* WEAKNESSES */}
              <div className="bg-rose-50/40 border border-rose-100/80 rounded p-6 shadow-sm">
                <div className="flex items-center gap-2 mb-4 text-rose-800 font-bold font-sans">
                  <AlertTriangle className="w-5 h-5 text-rose-600" />
                  <h4>Internal Weaknesses</h4>
                </div>
                <ul className="space-y-3.5">
                  {report.swot.weaknesses.map((item, i) => (
                    <li key={i} className="flex gap-2.5 items-start text-xs text-slate-700 leading-relaxed">
                      <span className="text-rose-500 font-extrabold select-none">•</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* OPPORTUNITIES */}
              <div className="bg-blue-50/40 border border-blue-100/80 rounded p-6 shadow-sm">
                <div className="flex items-center gap-2 mb-4 text-blue-800 font-bold font-sans">
                  <Lightbulb className="w-5 h-5 text-blue-600" />
                  <h4>Market Opportunities</h4>
                </div>
                <ul className="space-y-3.5">
                  {report.swot.opportunities.map((item, i) => (
                    <li key={i} className="flex gap-2.5 items-start text-xs text-slate-700 leading-relaxed">
                      <span className="text-blue-500 font-extrabold select-none">•</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* THREATS */}
              <div className="bg-amber-50/40 border border-amber-100/80 rounded p-6 shadow-sm">
                <div className="flex items-center gap-2 mb-4 text-amber-800 font-bold font-sans">
                  <AlertTriangle className="w-5 h-5 text-amber-600" />
                  <h4>Macro & Competitive Threats</h4>
                </div>
                <ul className="space-y-3.5">
                  {report.swot.threats.map((item, i) => (
                    <li key={i} className="flex gap-2.5 items-start text-xs text-slate-700 leading-relaxed">
                      <span className="text-amber-500 font-extrabold select-none">•</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

            </div>
          </div>
        )}

        {/* TAB 5: SENTIMENT & NEWS */}
        {activeTab === "sentiment" && (
          <div className="space-y-6">
            
            {/* Sentiment Overview & Score */}
            <div className="grid md:grid-cols-3 gap-6">
              
              <div className="bg-white border border-slate-100 rounded p-6 md:col-span-1 flex flex-col justify-between shadow-sm">
                <div>
                  <h4 className="font-sans font-bold text-base text-slate-900 mb-2">
                    Market Sentiment
                  </h4>
                  <p className="text-xs text-slate-450">
                    Institutional & Retail consensus bias
                  </p>
                </div>
                <div className="my-4">
                  <span className="text-2xl font-bold text-emerald-600 font-sans">
                    {report.sentiment.marketSentiment}
                  </span>
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded p-3 text-center">
                  <span className="text-[10px] uppercase text-slate-400 font-bold block">
                    Calculated Risk Index
                  </span>
                  <span className="text-xl font-bold text-slate-900 mt-1 block">
                    {report.risks.riskScore} <span className="text-xs text-slate-450 font-normal">/ 10</span>
                  </span>
                </div>
              </div>

              <div className="bg-white border border-slate-100 rounded p-6 md:col-span-2 shadow-sm">
                <h4 className="font-sans font-bold text-base text-slate-900 mb-4">
                  Major Strategic Catalysts
                </h4>
                <div className="space-y-3">
                  {report.risks.catalysts.map((catalyst, i) => (
                    <div key={i} className="flex gap-3.5 items-start">
                      <div className="w-5 h-5 rounded bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5 border border-emerald-100">
                        {i + 1}
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed">{catalyst}</p>
                    </div>
                  ))}
                </div>
              </div>

            </div>

            {/* News Highlights & Existential Risks */}
            <div className="grid md:grid-cols-2 gap-6">
              
              <div className="bg-white border border-slate-100 rounded p-6 shadow-sm">
                <h4 className="font-sans font-bold text-base text-slate-900 mb-4">
                  Key News Intelligence Briefs
                </h4>
                <div className="space-y-4">
                  {report.sentiment.recentNewsHighlights.map((news, i) => (
                    <div key={i} className="bg-slate-50 border border-slate-100 rounded p-3.5">
                      <p className="text-xs text-slate-700 leading-relaxed">
                        {news}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-slate-100 rounded p-6 shadow-sm">
                <h4 className="font-sans font-bold text-base text-slate-900 mb-4 text-rose-600 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-600" />
                  Primary Existential Risks
                </h4>
                <div className="space-y-4.5">
                  {report.risks.keyRisks.map((risk, i) => (
                    <div key={i} className="flex gap-3 items-start">
                      <span className="text-rose-500 font-extrabold select-none mt-0.5">•</span>
                      <p className="text-xs text-slate-700 leading-relaxed">{risk}</p>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          </div>
        )}

        {/* TAB 6: INTERACTIVE DCF & VALUATION MODEL */}
        {activeTab === "valuation" && (
          <InteractiveValuationModel report={report} />
        )}

      </div>
    </div>
  );
}
