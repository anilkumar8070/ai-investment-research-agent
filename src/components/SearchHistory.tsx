import { useState, useEffect } from "react";
import { ResearchReport } from "../types";
import { 
  Search, 
  Bookmark, 
  Trash2, 
  History, 
  ChevronRight, 
  Filter,
  Check,
  Star,
  LogIn,
  LogOut,
  CloudOff
} from "lucide-react";

interface HistoryLogoProps {
  report: ResearchReport;
  isBuy: boolean;
  isHold: boolean;
}

function HistoryLogo({ report, isBuy, isHold }: HistoryLogoProps) {
  const [logoSrc, setLogoSrc] = useState<string>("");
  const [attemptStage, setAttemptStage] = useState<number>(1); // 1: Clearbit, 2: Google Favicon, 3: Unavatar, 4: Initials

  useEffect(() => {
    if (report.domain) {
      setLogoSrc(`https://logo.clearbit.com/${report.domain}`);
      setAttemptStage(1);
    } else {
      setLogoSrc("");
      setAttemptStage(4);
    }
  }, [report.id, report.domain]);

  const handleError = () => {
    if (attemptStage === 1 && report.domain) {
      setLogoSrc(`https://www.google.com/s2/favicons?sz=64&domain=${report.domain}`);
      setAttemptStage(2);
    } else if (attemptStage === 2 && report.domain) {
      setLogoSrc(`https://unavatar.io/${report.domain}`);
      setAttemptStage(3);
    } else {
      setLogoSrc("");
      setAttemptStage(4);
    }
  };

  const fallbackInitials = report.companyName.substring(0, 2);

  if (logoSrc && attemptStage < 4) {
    return (
      <div className="w-8 h-8 rounded border border-slate-150 p-1.5 bg-white flex items-center justify-center shrink-0 shadow-xs overflow-hidden">
        <img
          src={logoSrc}
          alt={`${report.companyName} Logo`}
          referrerPolicy="no-referrer"
          onError={handleError}
          className="max-w-full max-h-full object-contain"
        />
      </div>
    );
  }

  return (
    <div className={`w-8 h-8 rounded flex items-center justify-center font-sans font-semibold text-[10px] uppercase shrink-0 ${
      isBuy ? "bg-emerald-50 text-emerald-600" : isHold ? "bg-amber-50 text-amber-600" : "bg-rose-50 text-rose-600"
    }`}>
      {fallbackInitials}
    </div>
  );
}

interface SearchHistoryProps {
  reports: ResearchReport[];
  selectedReportId: string | null;
  onSelectReport: (report: ResearchReport) => void;
  onDeleteReport: (id: string, e: React.MouseEvent) => void;
  bookmarksOnly: boolean;
  onToggleBookmarksOnly: (active: boolean) => void;
  isOfflineMode: boolean;
  currentUser: any;
  onSignInWithGoogle?: () => void;
  onSignOut?: () => void;
}

export default function SearchHistory({
  reports,
  selectedReportId,
  onSelectReport,
  onDeleteReport,
  bookmarksOnly,
  onToggleBookmarksOnly,
  isOfflineMode,
  currentUser,
  onSignInWithGoogle,
  onSignOut,
}: SearchHistoryProps) {
  const [searchQuery, setSearchQuery] = useState("");

  // Filters search history both by the active search query and bookmark filter toggle
  const filteredReports = reports.filter((report) => {
    const matchesSearch = report.companyName.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          report.ticker.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesBookmark = !bookmarksOnly || (report as any).isBookmarked;
    return matchesSearch && matchesBookmark;
  });

  return (
    <div id="search-history" className="flex flex-col h-full bg-slate-50/60 border-r border-slate-100 no-print">
      {/* Brand Header */}
      <div className="p-5 border-b border-slate-100 bg-white">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded bg-black flex items-center justify-center">
            <div className="w-4 h-4 bg-white rotate-45"></div>
          </div>
          <div>
            <h2 className="font-sans font-semibold text-sm tracking-tight text-slate-900 uppercase">
              SENTINEL CORE
            </h2>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">
              ANALYSIS PIPELINE
            </p>
          </div>
        </div>
      </div>

      {/* Filter and Search Action Rail */}
      <div className="p-4 space-y-3 bg-white/60 border-b border-slate-100/80">
        {/* Search Input */}
        <div className="relative">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search analyst history..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white border border-slate-200 rounded-md pl-9 pr-3 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-slate-400 transition-colors"
          />
        </div>

        {/* Filter Toggle Buttons */}
        <div className="flex gap-2">
          <button
            onClick={() => onToggleBookmarksOnly(false)}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded text-[10px] font-bold uppercase tracking-wider transition-all duration-200 border ${
              !bookmarksOnly
                ? "bg-black text-white border-black"
                : "bg-transparent text-slate-500 border-transparent hover:text-slate-800"
            }`}
          >
            <History className="w-3.5 h-3.5" />
            All Reports
          </button>
          
          <button
            onClick={() => onToggleBookmarksOnly(true)}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded text-[10px] font-bold uppercase tracking-wider transition-all duration-200 border ${
              bookmarksOnly
                ? "bg-amber-50 text-amber-700 border-amber-200"
                : "bg-transparent text-slate-500 border-transparent hover:text-slate-800"
            }`}
          >
            <Bookmark className="w-3.5 h-3.5 fill-current" />
            Bookmarks
          </button>
        </div>
      </div>

      {/* History Items List Container */}
      <div className="flex-1 overflow-y-auto px-2 py-4 space-y-1.5">
        {filteredReports.length === 0 ? (
          <div className="text-center py-10 px-4 text-slate-400">
            <History className="w-8 h-8 mx-auto text-slate-300 mb-2.5" />
            <p className="text-xs font-semibold">No records found</p>
            <p className="text-[10px] mt-1 leading-relaxed">
              {bookmarksOnly ? "Save vital reports as bookmarks" : "Execute research queries to populate"}
            </p>
          </div>
        ) : (
          filteredReports.map((report) => {
            const isSelected = report.id === selectedReportId;
            const isBuy = report.recommendation === "BUY";
            const isHold = report.recommendation === "HOLD";
            
            const badgeBg = isBuy
              ? "bg-emerald-50 text-emerald-700 border border-emerald-100"
              : isHold
              ? "bg-amber-50 text-amber-700 border border-amber-100"
              : "bg-rose-50 text-rose-700 border border-rose-100";

            return (
              <div
                key={report.id}
                onClick={() => onSelectReport(report)}
                className={`group relative flex items-center justify-between p-3 rounded border transition-all duration-200 cursor-pointer ${
                  isSelected
                    ? "bg-white border-slate-200 shadow-sm"
                    : "bg-transparent border-transparent hover:bg-white/40 hover:border-slate-100"
                }`}
              >
                {/* Item Core Info */}
                <div className="flex items-center gap-3 min-w-0 pr-6">
                  {/* Miniature Logo Emblem */}
                  <HistoryLogo report={report} isBuy={isBuy} isHold={isHold} />
                  
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h4 className="font-sans font-medium text-xs text-slate-950 truncate">
                        {report.companyName}
                      </h4>
                      {(report as any).isBookmarked && (
                        <Star className="w-3 h-3 text-amber-500 fill-current shrink-0" />
                      )}
                    </div>
                    
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[10px] font-mono text-slate-400 uppercase">
                        {report.ticker || "N/A"}
                      </span>
                      <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded uppercase tracking-wider ${badgeBg}`}>
                        {report.recommendation}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right Arrow Indicator & Hover Actions */}
                <div className="flex items-center shrink-0">
                  <ChevronRight className={`w-4 h-4 text-slate-300 transition-transform ${isSelected ? "text-slate-900 translate-x-0.5" : "group-hover:text-slate-500 group-hover:translate-x-0.5"}`} />
                  
                  {/* Delete Hover Action */}
                  <button
                    onClick={(e) => onDeleteReport(report.id, e)}
                    className="absolute right-3 opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-slate-100 text-slate-400 hover:text-rose-600 transition-all cursor-pointer"
                    title="Prune this report"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Footer Info Rail & Auth State */}
      <div className="border-t border-slate-100 bg-white p-4">
        {currentUser ? (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-5 h-5 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-[9px] shrink-0 uppercase">
                  {currentUser.displayName ? currentUser.displayName.substring(0, 2) : "AN"}
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold text-slate-800 truncate">
                    {currentUser.displayName || (currentUser.isAnonymous ? "Anonymous User" : "User Session")}
                  </p>
                  <p className="text-[9px] text-slate-400 font-mono truncate">
                    {isOfflineMode ? "Local Storage Mode" : "Cloud Synchronized"}
                  </p>
                </div>
              </div>
              
              {!currentUser.isAnonymous && onSignOut && (
                <button
                  onClick={onSignOut}
                  className="p-1 rounded hover:bg-slate-50 text-slate-400 hover:text-slate-800 transition-colors cursor-pointer"
                  title="Sign Out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {isOfflineMode ? (
              <div className="bg-amber-50 border border-amber-100/60 rounded p-2 text-left">
                <div className="flex gap-1.5 items-start">
                  <CloudOff className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-[9px] font-bold text-amber-800">
                      Firebase Session Offline
                    </p>
                    <p className="text-[8px] text-amber-600 leading-tight mt-0.5">
                      Operating in Local Storage fallback. Enable Anonymous login in Firebase console or sign in with Google below.
                    </p>
                  </div>
                </div>
                {onSignInWithGoogle && (
                  <button
                    onClick={onSignInWithGoogle}
                    className="mt-2 w-full flex items-center justify-center gap-1 py-1 px-2 bg-amber-600 hover:bg-amber-700 text-white rounded text-[9px] font-bold tracking-wider uppercase transition-colors cursor-pointer shadow-sm"
                  >
                    <LogIn className="w-3 h-3" />
                    Sign In with Google
                  </button>
                )}
              </div>
            ) : (
              currentUser.isAnonymous && onSignInWithGoogle && (
                <div className="mt-1 bg-slate-50 border border-slate-100 rounded p-2 text-left">
                  <p className="text-[8px] text-slate-500 leading-tight mb-1.5">
                    Your session is temporary. Sign in with Google to secure your research history permanently.
                  </p>
                  <button
                    onClick={onSignInWithGoogle}
                    className="w-full flex items-center justify-center gap-1 py-1 px-2 bg-black hover:opacity-90 text-white rounded text-[9px] font-bold tracking-wider uppercase transition-colors cursor-pointer"
                  >
                    <LogIn className="w-3 h-3" />
                    Sign In with Google
                  </button>
                </div>
              )
            )}
          </div>
        ) : (
          <div className="text-center text-[10px] text-slate-400 font-semibold font-mono">
            UTC Sync: Active
          </div>
        )}
      </div>
    </div>
  );
}
