import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Search, 
  BookOpen, 
  HelpCircle, 
  Compass, 
  ChevronRight, 
  LogOut, 
  Menu, 
  X, 
  Briefcase, 
  AlertCircle, 
  Star,
  Activity,
  History,
  TrendingUp,
  FileText
} from "lucide-react";
import { auth, db, initializeUserSession, signInWithGoogle, logoutUser } from "./firebase";
import { 
  collection, 
  getDocs, 
  query, 
  where, 
  orderBy, 
  addDoc, 
  deleteDoc, 
  doc, 
  updateDoc 
} from "firebase/firestore";
import { User, onAuthStateChanged } from "firebase/auth";
import { ResearchReport, ResearchStage } from "./types";
import { runResearchStream } from "./services/api";

import SearchHistory from "./components/SearchHistory";
import ActiveAgentLog from "./components/ActiveAgentLog";
import CompanyHeader from "./components/CompanyHeader";
import TabbedAnalysis from "./components/TabbedAnalysis";
import ExportButton from "./components/ExportButton";

const SUGGESTED_COMPANIES = [
  { name: "NVIDIA", ticker: "NVDA", bg: "bg-slate-50 border-slate-200 text-slate-800 hover:bg-slate-100" },
  { name: "Tesla", ticker: "TSLA", bg: "bg-slate-50 border-slate-200 text-slate-800 hover:bg-slate-100" },
  { name: "Apple", ticker: "AAPL", bg: "bg-slate-50 border-slate-200 text-slate-800 hover:bg-slate-100" },
  { name: "Stripe", ticker: "STRIPE", bg: "bg-slate-50 border-slate-200 text-slate-800 hover:bg-slate-100" },
];

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isOfflineMode, setIsOfflineMode] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [reportsHistory, setReportsHistory] = useState<ResearchReport[]>([]);
  const [selectedReport, setSelectedReport] = useState<ResearchReport | null>(null);
  
  // Mobile Navigation toggle
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [bookmarksOnly, setBookmarksOnly] = useState(false);

  // Search input state
  const [searchQuery, setSearchQuery] = useState("");

  // Live Research Active stream states
  const [isResearching, setIsResearching] = useState(false);
  const [activeResearchingCompany, setActiveResearchingCompany] = useState("");
  const [statusLog, setStatusLog] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const [researchStages, setResearchStages] = useState<ResearchStage[]>([
    { id: "identification", label: "Company Identification", status: "idle" },
    { id: "business", label: "Business Model Analysis", status: "idle" },
    { id: "financials", label: "Moat & Financials", status: "idle" },
    { id: "swot", label: "SWOT Strategic Audit", status: "idle" },
    { id: "sentiment", label: "News & Sentiment", status: "idle" },
    { id: "decision", label: "Investment Verdict Synthesis", status: "idle" },
  ]);

  // 1. Authenticate user on mount (anonymous fallback, support Google sign-in)
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setAuthLoading(true);
      if (user) {
        setCurrentUser(user);
        setIsOfflineMode(false);
        setErrorMessage("");
        await fetchReportsHistory(user.uid, false);
      } else {
        try {
          const anonymousUser = await initializeUserSession();
          setCurrentUser(anonymousUser);
          setIsOfflineMode(false);
          setErrorMessage("");
          await fetchReportsHistory(anonymousUser.uid, false);
        } catch (err) {
          console.error("Anonymous authentication failed, falling back to Local Storage:", err);
          setIsOfflineMode(true);
          const mockUser = { uid: "local-analyst-session", isAnonymous: true } as any;
          setCurrentUser(mockUser);
          await fetchReportsHistory("local-analyst-session", true);
        }
      }
      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // 2. Fetch User's Research History from Firestore or LocalStorage
  const fetchReportsHistory = async (uid: string, offline = isOfflineMode) => {
    if (offline) {
      try {
        const localData = localStorage.getItem("sentinel_reports_history");
        const fetched: ResearchReport[] = localData ? JSON.parse(localData) : [];
        setReportsHistory(fetched);
      } catch (err) {
        console.error("Error fetching reports from LocalStorage:", err);
      }
      return;
    }

    try {
      const q = query(
        collection(db, "reports"),
        where("userId", "==", uid),
        orderBy("createdAt", "desc")
      );
      const snapshot = await getDocs(q);
      const fetched: ResearchReport[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        fetched.push({
          ...data,
          id: docSnap.id,
        } as ResearchReport);
      });
      setReportsHistory(fetched);
    } catch (err) {
      console.error("Error fetching reports from Firestore, operating in offline fallback:", err);
      setIsOfflineMode(true);
      try {
        const localData = localStorage.getItem("sentinel_reports_history");
        const fetched: ResearchReport[] = localData ? JSON.parse(localData) : [];
        setReportsHistory(fetched);
      } catch (e) {
        console.error("Local storage lookup failed:", e);
      }
    }
  };

  const handleSignInWithGoogle = async () => {
    try {
      setAuthLoading(true);
      await signInWithGoogle();
    } catch (err: any) {
      console.error("Google Sign-In failed:", err);
      setErrorMessage("Google Sign-In failed. Please try again.");
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    try {
      setAuthLoading(true);
      await logoutUser();
    } catch (err) {
      console.error("Sign-Out failed:", err);
      setAuthLoading(false);
    }
  };

  // 3. Initiate the Autonomous Research Stream Pipeline
  const handleStartResearch = (targetCompany: string) => {
    if (!targetCompany || targetCompany.trim().length === 0) return;
    if (!currentUser) {
      setErrorMessage("Please wait while session initializes.");
      return;
    }

    setErrorMessage("");
    setIsResearching(true);
    setActiveResearchingCompany(targetCompany);
    setSelectedReport(null);
    setStatusLog("Starting agent...");
    
    // Reset stages to idle
    setResearchStages([
      { id: "identification", label: "Company Identification", status: "idle" },
      { id: "business", label: "Business Model Analysis", status: "idle" },
      { id: "financials", label: "Moat & Financials", status: "idle" },
      { id: "swot", label: "SWOT Strategic Audit", status: "idle" },
      { id: "sentiment", label: "News & Sentiment", status: "idle" },
      { id: "decision", label: "Investment Verdict Synthesis", status: "idle" },
    ]);

    // Spin up SSE client stream
    const cleanup = runResearchStream(
      targetCompany,
      // Stage changed callback
      (stageEvent) => {
        setResearchStages((prevStages) =>
          prevStages.map((stage) => {
            if (stage.id === stageEvent.stage) {
              return {
                ...stage,
                status: stageEvent.status,
                message: stageEvent.message,
              };
            }
            return stage;
          })
        );
      },
      // Console status logger
      (logMsg) => {
        setStatusLog(logMsg);
      },
      // Completed callback - compiles report
      async (finalReport) => {
        try {
          // Append active uid to payload
          const docPayload = {
            ...finalReport,
            userId: currentUser?.uid || "local-analyst-session",
            isBookmarked: false,
          };

          if (isOfflineMode) {
            const reportId = "local_" + Math.random().toString(36).substring(2, 11);
            const reportWithId = {
              ...docPayload,
              id: reportId,
            };
            const localData = localStorage.getItem("sentinel_reports_history");
            const history: ResearchReport[] = localData ? JSON.parse(localData) : [];
            const updatedHistory = [reportWithId, ...history];
            localStorage.setItem("sentinel_reports_history", JSON.stringify(updatedHistory));
            setReportsHistory(updatedHistory);
            setSelectedReport(reportWithId);
            setIsResearching(false);
            setSearchQuery("");
            return;
          }

          // Save compiled memo to Firestore for persistence
          const docRef = await addDoc(collection(db, "reports"), docPayload);
          const reportWithId = {
            ...docPayload,
            id: docRef.id,
          };

          // Refresh history and set report as active state
          await fetchReportsHistory(currentUser.uid, false);
          setSelectedReport(reportWithId);
          setIsResearching(false);
          setSearchQuery("");
        } catch (saveError: any) {
          console.error("Firestore persistence failed, saving to Local Storage fallback:", saveError);
          const reportId = "local_" + Math.random().toString(36).substring(2, 11);
          const docPayload = {
            ...finalReport,
            userId: currentUser?.uid || "local-analyst-session",
            isBookmarked: false,
          };
          const reportWithId = {
            ...docPayload,
            id: reportId,
          };
          const localData = localStorage.getItem("sentinel_reports_history");
          const history: ResearchReport[] = localData ? JSON.parse(localData) : [];
          const updatedHistory = [reportWithId, ...history];
          localStorage.setItem("sentinel_reports_history", JSON.stringify(updatedHistory));
          setReportsHistory(updatedHistory);
          setSelectedReport(reportWithId);
          setIsResearching(false);
          setSearchQuery("");
          setIsOfflineMode(true);
        }
      },
      // Error callback
      (errorMsg) => {
        setErrorMessage(errorMsg);
        setIsResearching(false);
      }
    );

    return cleanup;
  };

  // 4. Toggle Bookmarking
  const handleToggleBookmark = async (report: ResearchReport) => {
    if (!currentUser) return;
    const isBookmarkedNow = !(report as any).isBookmarked;

    // Optimistic state updates
    setReportsHistory((prev) =>
      prev.map((r) => (r.id === report.id ? { ...r, isBookmarked: isBookmarkedNow } : r))
    );
    if (selectedReport && selectedReport.id === report.id) {
      setSelectedReport((prev) => prev ? { ...prev, isBookmarked: isBookmarkedNow } as any : null);
    }

    if (isOfflineMode || report.id.startsWith("local_")) {
      try {
        const localData = localStorage.getItem("sentinel_reports_history");
        const history: ResearchReport[] = localData ? JSON.parse(localData) : [];
        const updatedHistory = history.map((r) => r.id === report.id ? { ...r, isBookmarked: isBookmarkedNow } : r);
        localStorage.setItem("sentinel_reports_history", JSON.stringify(updatedHistory));
      } catch (err) {
        console.error("Failed to update bookmark in LocalStorage:", err);
      }
      return;
    }

    try {
      // Sync with Firestore DB
      const reportDocRef = doc(db, "reports", report.id);
      await updateDoc(reportDocRef, { isBookmarked: isBookmarkedNow });
    } catch (err) {
      console.error("Bookmark toggle failed in Firestore:", err);
    }
  };

  // 5. Delete Report
  const handleDeleteReport = async (reportId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!currentUser) return;

    if (isOfflineMode || reportId.startsWith("local_")) {
      try {
        const localData = localStorage.getItem("sentinel_reports_history");
        const history: ResearchReport[] = localData ? JSON.parse(localData) : [];
        const updatedHistory = history.filter((r) => r.id !== reportId);
        localStorage.setItem("sentinel_reports_history", JSON.stringify(updatedHistory));
        setReportsHistory(updatedHistory);
        if (selectedReport && selectedReport.id === reportId) {
          setSelectedReport(null);
        }
      } catch (err) {
        console.error("Failed to delete local report:", err);
      }
      return;
    }

    try {
      // Sync Delete with Firestore
      await deleteDoc(doc(db, "reports", reportId));
      
      // Update local state
      setReportsHistory((prev) => prev.filter((r) => r.id !== reportId));
      if (selectedReport && selectedReport.id === reportId) {
        setSelectedReport(null);
      }
    } catch (err) {
      console.error("Failed to delete report from Firestore:", err);
    }
  };

  const handleSuggestClick = (companyName: string) => {
    setSearchQuery(companyName);
    handleStartResearch(companyName);
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-white font-sans text-slate-900">
      
      {/* 1. Mobile Sidebar Navigation Trigger */}
      <div className="fixed top-4 left-4 z-50 md:hidden no-print">
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-2.5 bg-white border border-slate-200 text-slate-600 rounded hover:text-slate-900"
        >
          {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* 2. Left Side Sidebar: Search & Analyst History Panel */}
      <aside 
        className={`fixed inset-y-0 left-0 z-40 w-80 transform bg-slate-50 transition-transform duration-300 md:relative md:translate-x-0 no-print border-r border-slate-100 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <SearchHistory
          reports={reportsHistory}
          selectedReportId={selectedReport?.id || null}
          onSelectReport={(report) => {
            setSelectedReport(report);
            setSidebarOpen(false); // Close mobile drawer
          }}
          onDeleteReport={handleDeleteReport}
          bookmarksOnly={bookmarksOnly}
          onToggleBookmarksOnly={setBookmarksOnly}
          isOfflineMode={isOfflineMode}
          currentUser={currentUser}
          onSignInWithGoogle={handleSignInWithGoogle}
          onSignOut={handleSignOut}
        />
      </aside>

      {/* Dimmed mobile overlay */}
      {sidebarOpen && (
        <div 
          onClick={() => setSidebarOpen(false)} 
          className="fixed inset-0 bg-black/60 z-30 md:hidden no-print"
        />
      )}

      {/* 3. Main Dashboard Viewer / Search Panel */}
      <main className="flex-1 flex flex-col min-w-0 h-full overflow-y-auto bg-white relative">
        
        {/* Secondary Header Top Rail */}
        <header className="h-16 border-b border-slate-100 flex items-center justify-between px-6 md:px-8 shrink-0 no-print">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-emerald-600" />
            <span className="text-xs font-semibold text-slate-800 font-sans tracking-wide uppercase">
              AGENT PORTAL ACTIVE
            </span>
          </div>

          <div className="text-xs text-slate-400 font-mono hidden sm:block">
            Autonomous Financial Intelligence Engine
          </div>
        </header>

        {/* Dashboard Inner Container */}
        <div className="flex-1 p-6 md:p-8 max-w-5xl w-full mx-auto">
          
          {/* A. AUTH / FIREBASE BOOTSTRAPPING LOADING SKELETON */}
          {authLoading ? (
            <div className="flex flex-col items-center justify-center h-[60vh] text-slate-400">
              <motion.div 
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}
                className="w-10 h-10 border-4 border-slate-100 border-t-black rounded-full mb-4"
              />
              <span className="text-xs font-mono text-slate-400 uppercase tracking-widest animate-pulse">
                Bootstrapping Secure Analyst Sandbox...
              </span>
            </div>
          ) : (
            <AnimatePresence mode="wait">
              
              {/* B. DOCK PANEL 1: INITIAL BLANK / SEARCH OVERLAY SCREEN */}
              {!isResearching && !selectedReport && (
                <motion.div 
                  key="search-overlay"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  className="max-w-2xl mx-auto text-center py-16 md:py-24"
                >
                  <div className="w-16 h-16 bg-black rounded flex items-center justify-center mx-auto mb-6">
                    <BookOpen className="w-8 h-8 text-white" />
                  </div>

                  <h2 className="font-sans text-3xl md:text-4xl font-bold tracking-tight text-slate-900 mb-3">
                    Corporate Intelligence Synthesis
                  </h2>
                  <p className="text-sm md:text-base text-slate-500 leading-relaxed max-w-lg mx-auto mb-8">
                    Specify a public company below. The autonomous agent will execute comprehensive multi-stage research, analyze risks, evaluate SWOT factors, and compile an investment thesis.
                  </p>

                  {/* Primary Command Input Bar */}
                  <form 
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleStartResearch(searchQuery);
                    }}
                    className="flex gap-2 p-1.5 bg-white border border-slate-200 rounded-md focus-within:border-slate-400 focus-within:ring-1 focus-within:ring-slate-300 shadow-sm"
                  >
                    <div className="relative flex-1 flex items-center">
                      <Search className="absolute left-4.5 w-5 h-5 text-slate-450" />
                      <input
                        type="text"
                        placeholder="Specify company name (e.g. Nvidia, Tesla, Apple, Stripe...)"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full bg-transparent pl-12 pr-4 py-3 text-sm md:text-base text-slate-800 placeholder-slate-400 focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={searchQuery.trim().length === 0}
                      className="px-6 py-2.5 bg-black hover:opacity-90 disabled:bg-slate-100 disabled:text-slate-400 disabled:hover:opacity-100 text-white font-medium rounded text-sm transition-all shrink-0 cursor-pointer"
                    >
                      Research
                    </button>
                  </form>

                  {/* Error Notification Alert banner */}
                  {errorMessage && (
                    <div className="mt-4 flex items-center gap-2.5 p-3.5 bg-rose-50 border border-rose-100 text-rose-700 text-xs text-left rounded">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{errorMessage}</span>
                    </div>
                  )}

                  {/* Quick-Suggest Prompt Widgets */}
                  <div className="mt-12 text-left">
                    <span className="block text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-3">
                      Example Intelligence Queries
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                      {SUGGESTED_COMPANIES.map((co) => (
                        <button
                          key={co.name}
                          onClick={() => handleSuggestClick(co.name)}
                          className={`flex flex-col items-start p-3 border rounded text-left transition-all cursor-pointer ${co.bg}`}
                        >
                          <span className="text-xs font-bold uppercase font-sans text-slate-900">{co.name}</span>
                          <span className="text-[10px] text-slate-400 font-semibold mt-1 uppercase tracking-wider">{co.ticker}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}

              {/* C. DOCK PANEL 2: ACTIVE PIPELINE RESEARCH AGENT LOG (SSE IN RUNTIME) */}
              {isResearching && (
                <motion.div
                  key="active-research"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <ActiveAgentLog
                    stages={researchStages}
                    statusLog={statusLog}
                    companyName={activeResearchingCompany}
                  />
                </motion.div>
              )}

              {/* D. DOCK PANEL 3: COMPLETED INVESTMENT REPORT PORTLET */}
              {selectedReport && (
                <motion.div
                  key="completed-report"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  className="space-y-6 pb-20"
                >
                  {/* Top Dashboard Actions Rail */}
                  <div className="flex flex-wrap gap-4 items-center justify-between no-print border-b border-slate-100 pb-4 mb-2">
                    <button
                      onClick={() => {
                        setSelectedReport(null);
                        setSearchQuery("");
                      }}
                      className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4 rotate-180" />
                      Back to Core Search
                    </button>

                    <div className="flex items-center gap-4">
                      {/* Bookmark Toggle Action Button */}
                      <button
                        onClick={() => handleToggleBookmark(selectedReport)}
                        className={`flex items-center gap-1.5 px-3.5 py-2 rounded border text-xs font-medium transition-colors cursor-pointer ${
                          (selectedReport as any).isBookmarked
                            ? "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100/60"
                            : "bg-white text-slate-600 border-slate-200 hover:text-slate-800 hover:bg-slate-50"
                        }`}
                        title="Save report to account"
                      >
                        <Star className={`w-3.5 h-3.5 ${(selectedReport as any).isBookmarked ? "fill-current text-amber-500" : ""}`} />
                        <span>{(selectedReport as any).isBookmarked ? "Bookmarked" : "Bookmark Report"}</span>
                      </button>

                      {/* Export buttons */}
                      <ExportButton report={selectedReport} />
                    </div>
                  </div>

                  {/* Header widget */}
                  <CompanyHeader report={selectedReport} />

                  {/* Body analysis section tabs */}
                  <TabbedAnalysis report={selectedReport} />

                  {/* Bottom sources footer citation banner */}
                  <div className="bg-slate-50 border border-slate-100 rounded p-5 md:p-6 print-card">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3.5">
                      Information & Sources Verified
                    </h4>
                    <div className="grid sm:grid-cols-2 gap-3">
                      {selectedReport.sources.map((src, i) => (
                        <div key={i} className="flex gap-2.5 items-start text-xs text-slate-600 leading-relaxed">
                          <Compass className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                          <span>{src}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                </motion.div>
              )}

            </AnimatePresence>
          )}

        </div>
      </main>
    </div>
  );
}
