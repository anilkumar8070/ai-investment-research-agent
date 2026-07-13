import { motion } from "motion/react";
import { Loader2, CheckCircle2, Circle, AlertCircle } from "lucide-react";
import { ResearchStage } from "../types";

interface ActiveAgentLogProps {
  stages: ResearchStage[];
  statusLog: string;
  companyName: string;
}

export default function ActiveAgentLog({ stages, statusLog, companyName }: ActiveAgentLogProps) {
  return (
    <div id="active-agent-log" className="max-w-3xl mx-auto py-12 px-6">
      <div className="text-center mb-8">
        <h2 className="font-sans text-2xl md:text-3xl font-bold tracking-tight text-slate-900 mb-2">
          Executing Core Intelligence Pipeline
        </h2>
        <p className="text-sm text-slate-500">
          Synthesizing deep-dive financial and operational research on <span className="text-emerald-600 font-semibold">{companyName}</span>
        </p>
      </div>

      {/* Stepper Steps */}
      <div className="bg-white border border-slate-100 rounded-xl p-6 md:p-8 shadow-sm mb-6">
        <div className="space-y-6">
          {stages.map((stage, index) => {
            const isActive = stage.status === "active";
            const isCompleted = stage.status === "completed";
            const isError = stage.status === "error";

            return (
              <div key={stage.id} className="flex items-start gap-4">
                {/* Visual Connector Line */}
                <div className="flex flex-col items-center">
                  <div className="relative">
                    {isCompleted ? (
                      <CheckCircle2 className="w-6 h-6 text-emerald-500 bg-white relative z-10" />
                    ) : isActive ? (
                      <Loader2 className="w-6 h-6 text-emerald-500 animate-spin bg-white relative z-10" />
                    ) : isError ? (
                      <AlertCircle className="w-6 h-6 text-rose-500 bg-white relative z-10" />
                    ) : (
                      <Circle className="w-6 h-6 text-slate-300 bg-white relative z-10" />
                    )}
                  </div>
                  {index < stages.length - 1 && (
                    <div 
                      className={`w-[2px] h-12 -my-1 ${
                        isCompleted ? "bg-emerald-500/20" : isActive ? "bg-slate-200 animate-pulse" : "bg-slate-100"
                      }`} 
                    />
                  )}
                </div>

                {/* Step Metadata */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span 
                      className={`text-sm font-bold tracking-wide uppercase ${
                        isActive ? "text-emerald-600 font-bold" : isCompleted ? "text-slate-800" : "text-slate-400"
                      }`}
                    >
                      Stage {index + 1}: {stage.label}
                    </span>
                    {isActive && (
                      <span className="text-xs bg-emerald-50 text-emerald-700 px-2.5 py-0.5 rounded font-medium border border-emerald-100 animate-pulse">
                        Analyzing
                      </span>
                    )}
                  </div>
                  <p 
                    className={`text-sm mt-1 leading-relaxed transition-all duration-300 ${
                      isActive ? "text-slate-850 font-medium" : isCompleted ? "text-slate-500" : "text-slate-400"
                    }`}
                  >
                    {isActive && stage.message ? stage.message : isCompleted ? "Deep-dive analysis parsed and compiled into memory." : "Queueing intelligence execution..."}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Terminal Agent Log */}
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-slate-50 border border-slate-100 rounded p-4 font-mono text-xs text-slate-600 shadow-sm"
      >
        <div className="flex items-center gap-2 mb-2 pb-2 border-b border-slate-200/60">
          <span className="w-2.5 h-2.5 rounded-full bg-slate-200" />
          <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
          <span className="w-2.5 h-2.5 rounded-full bg-slate-400" />
          <span className="text-[10px] text-slate-400 font-medium uppercase tracking-wider ml-1">
            Agent Console Out
          </span>
        </div>
        <div className="flex items-start gap-2 h-14 overflow-y-auto">
          <span className="text-slate-900 font-bold animate-pulse">&gt;</span>
          <span className="leading-relaxed whitespace-pre-line text-slate-700 font-mono">{statusLog}</span>
        </div>
      </motion.div>
    </div>
  );
}
