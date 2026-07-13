import { useState, useEffect } from "react";
import { ResearchReport } from "../types";
import { Award, Briefcase, Calendar, Globe, Star } from "lucide-react";

interface CompanyHeaderProps {
  report: ResearchReport;
}

export default function CompanyHeader({ report }: CompanyHeaderProps) {
  const [logoSrc, setLogoSrc] = useState<string>("");
  const [attemptStage, setAttemptStage] = useState<number>(1); // 1: Clearbit, 2: Google Favicon, 3: Unavatar, 4: Initials Fallback

  useEffect(() => {
    if (report.domain) {
      setLogoSrc(`https://logo.clearbit.com/${report.domain}`);
      setAttemptStage(1);
    } else {
      setLogoSrc("");
      setAttemptStage(4);
    }
  }, [report.id, report.domain]);

  const handleLogoError = () => {
    if (attemptStage === 1 && report.domain) {
      // Clearbit failed, try Google Favicon service with high-res 128px setting
      setLogoSrc(`https://www.google.com/s2/favicons?sz=128&domain=${report.domain}`);
      setAttemptStage(2);
    } else if (attemptStage === 2 && report.domain) {
      // Google Favicon failed, try Unavatar
      setLogoSrc(`https://unavatar.io/${report.domain}`);
      setAttemptStage(3);
    } else {
      // All fallback attempts failed, use text initials
      setLogoSrc("");
      setAttemptStage(4);
    }
  };

  const isBuy = report.recommendation === "BUY";
  const isHold = report.recommendation === "HOLD";
  
  // Custom theme classes based on recommendation
  const badgeClasses = isBuy
    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
    : isHold
    ? "bg-amber-50 text-amber-700 border-amber-200"
    : "bg-rose-50 text-rose-700 border-rose-200";

  // Calculate circular dial parameters
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (report.confidenceScore / 100) * circumference;

  const dialColor = isBuy
    ? "text-emerald-500"
    : isHold
    ? "text-amber-500"
    : "text-rose-500";

  // Parse custom logo colors from logoHint or default
  const getLogoColors = () => {
    const hint = (report.logoHint || "").toLowerCase();
    if (hint.includes("green")) return "bg-emerald-600 text-white";
    if (hint.includes("blue")) return "bg-blue-600 text-white";
    if (hint.includes("red") || hint.includes("rose")) return "bg-rose-600 text-white";
    if (hint.includes("purple")) return "bg-purple-600 text-white";
    if (hint.includes("orange") || hint.includes("gold")) return "bg-amber-600 text-white";
    return "bg-slate-900 text-white";
  };

  return (
    <div 
      id="company-header"
      className="bg-white border border-slate-100 rounded-xl p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 transition-all duration-300 animate-fade-in shadow-sm"
    >
      {/* Company Branding */}
      <div className="flex items-center gap-5">
        {logoSrc && attemptStage < 4 ? (
          <div className="w-14 h-14 md:w-16 md:h-16 rounded border border-slate-100 p-2 bg-slate-50 flex items-center justify-center shrink-0 shadow-sm overflow-hidden">
            <img
              src={logoSrc}
              alt={`${report.companyName} Logo`}
              referrerPolicy="no-referrer"
              onError={handleLogoError}
              className="max-w-full max-h-full object-contain"
            />
          </div>
        ) : (
          <div className={`w-14 h-14 md:w-16 md:h-16 rounded flex items-center justify-center font-sans font-extrabold text-2xl uppercase shrink-0 shadow-sm ${getLogoColors()}`}>
            {report.companyName.substring(0, 2)}
          </div>
        )}
        
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-sans text-2xl md:text-3xl font-bold tracking-tight text-slate-900">
              {report.companyName}
            </h1>
            <span className="bg-slate-100 text-slate-600 text-xs font-mono font-bold px-2.5 py-1 rounded border border-slate-200 uppercase">
              {report.ticker || "N/A"}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-y-1.5 gap-x-4 mt-2 text-xs md:text-sm text-slate-500 font-medium">
            <span className="flex items-center gap-1.5">
              <Briefcase className="w-4 h-4 text-slate-400" />
              {report.industry}
            </span>
            <span className="hidden md:inline text-slate-200">•</span>
            <span className="flex items-center gap-1.5">
              <Globe className="w-4 h-4 text-slate-400" />
              {report.sector}
            </span>
            <span className="hidden md:inline text-slate-200">•</span>
            <span className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-slate-400" />
              {new Date(report.createdAt).toLocaleDateString(undefined, { 
                year: "numeric", 
                month: "short", 
                day: "numeric" 
              })}
            </span>
          </div>
        </div>
      </div>

      {/* Decision KPI Panel */}
      <div className="flex items-center gap-6 justify-between md:justify-end border-t border-slate-100 md:border-none pt-4 md:pt-0">
        
        {/* Verdict Badge */}
        <div className="text-right">
          <span className="block text-[10px] text-slate-400 uppercase tracking-widest font-bold mb-1">
            Core Recommendation
          </span>
          <div className={`inline-flex items-center gap-1.5 px-4 py-2 rounded border text-base font-bold tracking-wider ${badgeClasses}`}>
            <Star className="w-4 h-4 fill-current" />
            {report.recommendation}
          </div>
        </div>

        {/* Confidence Circle Gauge */}
        <div className="flex items-center gap-3.5 pl-6 border-l border-slate-100">
          <div className="relative w-16 h-16">
            {/* Background Circle */}
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 80 80">
              <circle
                cx="40"
                cy="40"
                r={radius}
                className="text-slate-100"
                strokeWidth="6"
                stroke="currentColor"
                fill="transparent"
              />
              {/* Highlight Circle */}
              <circle
                cx="40"
                cy="40"
                r={radius}
                className={`transition-all duration-1000 ease-out ${dialColor}`}
                strokeWidth="6"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                stroke="currentColor"
                fill="transparent"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center flex-col">
              <span className="text-sm font-bold text-slate-900">{report.confidenceScore}%</span>
            </div>
          </div>
          <div className="hidden sm:block text-left">
            <span className="block text-[10px] text-slate-400 uppercase tracking-widest font-bold">
              Confidence
            </span>
            <span className="text-xs text-slate-500 font-medium">
              Analyst synthesis index
            </span>
          </div>
        </div>

      </div>
    </div>
  );
}
