import { useState } from "react";
import { ResearchReport } from "../types";
import { Copy, Check, Printer } from "lucide-react";

interface ExportButtonProps {
  report: ResearchReport;
}

export default function ExportButton({ report }: ExportButtonProps) {
  const [copied, setCopied] = useState(false);

  /**
   * Compiles the highly structured research report sections into a beautiful,
   * professional-grade Markdown file ready for sharing or local archiving.
   */
  const handleCopyMarkdown = async () => {
    const markdownContent = `
# Investment Research Memo: ${report.companyName} (${report.ticker})
**Sector**: ${report.sector} | **Industry**: ${report.industry}
**Compiled Date**: ${new Date(report.createdAt).toLocaleDateString()}
**Recommendation**: ${report.recommendation} (Confidence: ${report.confidenceScore}%)

---

## Executive Summary & Investment Thesis
${report.thesis.investmentThesis}

### Bull Case Summary
${report.thesis.bullCaseSummary}

### Bear Case Summary
${report.thesis.bearCaseSummary}

---

## Business Model & Strategic Profile
* **Value Proposition**: ${report.companyProfile.valueProposition}
* **Monetization Strategy**: ${report.companyProfile.businessModel}
* **Target Demographics & TAM**: ${report.companyProfile.targetMarket}

### Flagship Products & Offerings
${report.companyProfile.coreProducts.map((p) => `- ${p}`).join("\n")}

---

## Defensive Barriers & Financial Analysis
* **Competitive Moat Strength**: ${report.financials.moatScore}
* **Strategic Moat Breakdown**: ${report.financials.moatExplanation}
* **Balance Sheet Strength**: ${report.financials.financialHealth}
* **Growth Profile**: ${report.financials.revenueTrajectory}

---

## SWOT Matrix Analysis
### Strengths
${report.swot.strengths.map((s) => `- ${s}`).join("\n")}

### Weaknesses
${report.swot.weaknesses.map((w) => `- ${w}`).join("\n")}

### Opportunities
${report.swot.opportunities.map((o) => `- ${o}`).join("\n")}

### Threats
${report.swot.threats.map((t) => `- ${t}`).join("\n")}

---

## Market Sentiment & Strategic Catalysts
* **Sentiment Bias**: ${report.sentiment.marketSentiment}
* **Calculated Risk Rating**: ${report.risks.riskScore}/10

### Key Catalyst Triggers
${report.risks.catalysts.map((c) => `- ${c}`).join("\n")}

### Existential Threats & Risks
${report.risks.keyRisks.map((r) => `- ${r}`).join("\n")}

---

## Sources & Intelligence References
${report.sources.map((s) => `- ${s}`).join("\n")}

---
*Autonomous report synthesized via ResAgent Intelligence.*
    `.trim();

    try {
      await navigator.clipboard.writeText(markdownContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Clipboard copy failed:", err);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="flex gap-2.5 no-print">
      {/* Copy Clipboard button */}
      <button
        onClick={handleCopyMarkdown}
        className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-750 text-xs text-slate-300 rounded-lg transition-colors cursor-pointer"
        title="Copy markdown content to clipboard"
      >
        {copied ? (
          <>
            <Check className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-emerald-400 font-bold">Memo Copied!</span>
          </>
        ) : (
          <>
            <Copy className="w-3.5 h-3.5 text-slate-400" />
            <span>Copy Report</span>
          </>
        )}
      </button>

      {/* Print PDF button */}
      <button
        onClick={handlePrint}
        className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-750 text-xs text-slate-300 rounded-lg transition-colors cursor-pointer"
        title="Export or print the report as PDF"
      >
        <Printer className="w-3.5 h-3.5 text-slate-400" />
        <span>Export PDF</span>
      </button>
    </div>
  );
}
