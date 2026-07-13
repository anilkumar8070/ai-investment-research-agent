import { useState, useEffect } from "react";
import { ResearchReport } from "../types";
import { 
  Sliders, 
  Calculator, 
  TrendingUp, 
  CheckCircle, 
  AlertCircle, 
  RefreshCw, 
  TrendingDown,
  Percent,
  Coins,
  ShieldCheck,
  Info
} from "lucide-react";
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip 
} from "recharts";

interface InteractiveValuationModelProps {
  report: ResearchReport;
}

export default function InteractiveValuationModel({ report }: InteractiveValuationModelProps) {
  // Extract starting metrics from historical data if available, or fall back to realistic defaults
  const historical = report.historicalData || [];
  const latestYearData = historical.length > 0 ? historical[historical.length - 1] : null;
  
  const startingRevenue = latestYearData?.revenue || 25.0; // in billions
  const startingNetIncome = latestYearData?.netIncome || 3.5; // in billions
  const startingMargin = startingRevenue > 0 
    ? parseFloat(((startingNetIncome / startingRevenue) * 100).toFixed(1)) 
    : 15.0;

  // Slider States
  const [revenueGrowth, setRevenueGrowth] = useState<number>(12); // in %
  const [targetMargin, setTargetMargin] = useState<number>(startingMargin); // in %
  const [discountRate, setDiscountRate] = useState<number>(9.5); // WACC in %
  const [terminalGrowth, setTerminalGrowth] = useState<number>(2.2); // Perpetual growth rate %
  const [sharePrice, setSharePrice] = useState<number>(150); // Current Stock Price
  const [chartTab, setChartTab] = useState<"dcf" | "revenue">("dcf");
  
  // Outstanding shares estimate (derived from company size or standard mid-cap fallback)
  const outstandingShares = report.ticker === "N/A" ? 0.5 : 1.2; // Billions of shares

  // Set initial estimates based on report data
  useEffect(() => {
    if (latestYearData) {
      setTargetMargin(startingMargin);
      // Auto-set growth rates depending on confidence score or qualitative trend
      if (report.confidenceScore > 80) {
        setRevenueGrowth(15);
      } else if (report.confidenceScore < 60) {
        setRevenueGrowth(6);
      } else {
        setRevenueGrowth(10);
      }
    }
  }, [report.id]);

  // DCF Projections Calculation
  const projections = Array.from({ length: 5 }).map((_, idx) => {
    const yearNum = idx + 1;
    const yearLabel = `Year +${yearNum}`;
    
    // Revenue projected based on growth slider
    const projectedRevenue = startingRevenue * Math.pow(1 + revenueGrowth / 100, yearNum);
    // Net Income / Cash Flow based on margin slider
    const projectedCashFlow = projectedRevenue * (targetMargin / 100);
    // Present Value (PV) discounted back to today
    const discountFactor = Math.pow(1 + discountRate / 100, yearNum);
    const presentValue = projectedCashFlow / discountFactor;

    return {
      year: yearLabel,
      revenue: parseFloat(projectedRevenue.toFixed(2)),
      cashFlow: parseFloat(projectedCashFlow.toFixed(2)),
      presentValue: parseFloat(presentValue.toFixed(2))
    };
  });

  // Calculate Cumulative Present Value of Free Cash Flows
  const sumPVOfCashFlows = projections.reduce((sum, item) => sum + item.presentValue, 0);

  // Year 5 Projected Cash Flow for Terminal Value calculation
  const year5CashFlow = projections[4].cashFlow;
  // Terminal Value using perpetuity formula: (CF5 * (1 + g)) / (WACC - g)
  const terminalValRateDiff = (discountRate / 100) - (terminalGrowth / 100);
  const adjustedDiff = terminalValRateDiff > 0.01 ? terminalValRateDiff : 0.01; // Avoid divide by zero
  const terminalValue = (year5CashFlow * (1 + terminalGrowth / 100)) / adjustedDiff;
  // Present Value of Terminal Value
  const pvOfTerminalValue = terminalValue / Math.pow(1 + discountRate / 100, 5);

  // Enterprise / Intrinsic Equity Value (in Billions)
  const intrinsicEquityValue = sumPVOfCashFlows + pvOfTerminalValue;
  // Intrinsic Value per share
  const intrinsicSharePrice = intrinsicEquityValue / outstandingShares;
  // Upside/Downside Percentage
  const priceGapPercent = ((intrinsicSharePrice - sharePrice) / sharePrice) * 100;
  
  const isUndervalued = priceGapPercent > 10;
  const isOvervalued = priceGapPercent < -10;
  const isFairValued = !isUndervalued && !isOvervalued;

  const handleResetSliders = () => {
    setRevenueGrowth(10);
    setTargetMargin(startingMargin);
    setDiscountRate(9.5);
    setTerminalGrowth(2.2);
    setSharePrice(150);
  };

  return (
    <div id="interactive-valuation-model" className="space-y-6">
      
      {/* Intro Header */}
      <div className="bg-slate-900 border border-slate-800 text-white rounded-xl p-6 shadow-md relative overflow-hidden">
        <div className="relative z-10">
          <span className="bg-emerald-500/20 text-emerald-300 text-[10px] font-bold tracking-widest uppercase px-2.5 py-1 rounded border border-emerald-500/30">
            Valuation Engine
          </span>
          <h3 className="font-sans text-xl font-bold tracking-tight text-white mt-3 flex items-center gap-2">
            <Calculator className="w-5 h-5 text-emerald-400" />
            Discounted Cash Flow (DCF) Sandbox
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed max-w-2xl mt-1.5">
            Model the intrinsic value of <strong>{report.companyName}</strong> by adjusting top-line growth, profitability margins, and risk cost of capital (WACC). Watch enterprise value update in real-time.
          </p>
        </div>
        
        {/* Absolute Background Accent */}
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-radial from-slate-800/40 to-transparent pointer-events-none" />
      </div>

      {/* Main Dual Grid */}
      <div className="grid lg:grid-cols-12 gap-6">
        
        {/* Left Side: Parameters Sliders */}
        <div className="bg-white border border-slate-100 rounded-xl p-6 shadow-sm lg:col-span-5 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h4 className="font-sans font-bold text-sm text-slate-900 flex items-center gap-2">
              <Sliders className="w-4 h-4 text-slate-700" />
              Adjust Forecast Sliders
            </h4>
            <button 
              onClick={handleResetSliders}
              className="text-[10px] text-slate-400 hover:text-slate-900 font-bold uppercase tracking-wider flex items-center gap-1 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              Reset
            </button>
          </div>

          {/* Revenue Growth Slider */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-850 flex items-center gap-1">
                Projected Revenue Growth
              </span>
              <span className="font-mono font-bold text-slate-950 bg-slate-50 border border-slate-100 px-2 py-0.5 rounded text-[11px]">
                {revenueGrowth}%
              </span>
            </div>
            <input 
              type="range" 
              min="-5" 
              max="45" 
              step="0.5"
              value={revenueGrowth} 
              onChange={(e) => setRevenueGrowth(parseFloat(e.target.value))}
              className="w-full accent-slate-900 h-1.5 bg-slate-100 rounded-lg cursor-pointer"
            />
            <div className="flex justify-between text-[9px] text-slate-400 font-medium">
              <span>-5% (Decline)</span>
              <span>15% (Healthy)</span>
              <span>45% (Hypergrowth)</span>
            </div>
          </div>

          {/* Net Margin Slider */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-850">
                Target Net Profit Margin
              </span>
              <span className="font-mono font-bold text-emerald-700 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded text-[11px]">
                {targetMargin}%
              </span>
            </div>
            <input 
              type="range" 
              min="1" 
              max="65" 
              step="0.5"
              value={targetMargin} 
              onChange={(e) => setTargetMargin(parseFloat(e.target.value))}
              className="w-full accent-slate-900 h-1.5 bg-slate-100 rounded-lg cursor-pointer"
            />
            <div className="flex justify-between text-[9px] text-slate-400 font-medium">
              <span>1% (Low Margin)</span>
              <span>{startingMargin}% (Current)</span>
              <span>65% (Software-like)</span>
            </div>
          </div>

          {/* Discount Rate (WACC) Slider */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-850">
                Discount Rate (WACC)
              </span>
              <span className="font-mono font-bold text-rose-700 bg-rose-50 border border-rose-100 px-2 py-0.5 rounded text-[11px]">
                {discountRate}%
              </span>
            </div>
            <input 
              type="range" 
              min="5" 
              max="20" 
              step="0.25"
              value={discountRate} 
              onChange={(e) => setDiscountRate(parseFloat(e.target.value))}
              className="w-full accent-slate-900 h-1.5 bg-slate-100 rounded-lg cursor-pointer"
            />
            <div className="flex justify-between text-[9px] text-slate-400 font-medium">
              <span>5% (Low Risk / Low Yield)</span>
              <span>12% (High Risk Premium)</span>
              <span>20% (Speculative)</span>
            </div>
          </div>

          {/* Terminal Growth Rate Slider */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-850">
                Terminal Growth Rate
              </span>
              <span className="font-mono font-bold text-slate-950 bg-slate-50 border border-slate-100 px-2 py-0.5 rounded text-[11px]">
                {terminalGrowth}%
              </span>
            </div>
            <input 
              type="range" 
              min="0" 
              max="5" 
              step="0.1"
              value={terminalGrowth} 
              onChange={(e) => setTerminalGrowth(parseFloat(e.target.value))}
              className="w-full accent-slate-900 h-1.5 bg-slate-100 rounded-lg cursor-pointer"
            />
            <div className="flex justify-between text-[9px] text-slate-400 font-medium">
              <span>0% (Steady State)</span>
              <span>2.5% (GDP Pace)</span>
              <span>5% (Optimistic Perpetual)</span>
            </div>
          </div>

          {/* Current Share Price Input */}
          <div className="bg-slate-50 border border-slate-100 rounded p-3.5 space-y-1.5">
            <label className="block text-xs font-bold text-slate-750">
              Current Mock Share Price (USD)
            </label>
            <div className="relative">
              <span className="absolute left-3 top-2.5 text-slate-400 text-xs font-bold font-mono">$</span>
              <input 
                type="number" 
                value={sharePrice}
                onChange={(e) => setSharePrice(Math.max(1, parseFloat(e.target.value) || 1))}
                className="w-full pl-6 pr-3 py-1.5 bg-white border border-slate-200 rounded font-mono text-xs font-bold text-slate-800 focus:outline-none focus:border-slate-500"
              />
            </div>
            <p className="text-[10px] text-slate-400">
              Change the baseline share price to compare margins of safety directly.
            </p>
          </div>
        </div>

        {/* Right Side: Intrinsic Results & Output */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Intrinsic Value Assessment Banner */}
          <div className={`border rounded-xl p-5 md:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5 shadow-sm ${
            isUndervalued 
              ? "bg-emerald-50/50 border-emerald-100 text-emerald-950" 
              : isOvervalued 
              ? "bg-rose-50/50 border-rose-100 text-rose-950" 
              : "bg-amber-50/50 border-amber-100 text-amber-950"
          }`}>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                {isUndervalued ? (
                  <CheckCircle className="w-5 h-5 text-emerald-600" />
                ) : isOvervalued ? (
                  <AlertCircle className="w-5 h-5 text-rose-600" />
                ) : (
                  <Info className="w-5 h-5 text-amber-600" />
                )}
                <span className="font-bold tracking-wide uppercase text-xs">
                  {isUndervalued ? "Undervalued / Premium Margin of Safety" : isOvervalued ? "Overvalued / Risk Premium High" : "Fairly Valued / Stable Range"}
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-sans font-extrabold tracking-tight">
                  ${intrinsicSharePrice.toFixed(2)}
                </span>
                <span className="text-xs text-slate-500 font-semibold font-mono">
                  Calculated Fair Value
                </span>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed pt-0.5">
                The intrinsic value stands {priceGapPercent > 0 ? "above" : "below"} your baseline price by{" "}
                <span className={`font-bold font-mono ${priceGapPercent > 0 ? "text-emerald-700" : "text-rose-700"}`}>
                  {priceGapPercent > 0 ? "+" : ""}{priceGapPercent.toFixed(1)}%
                </span>.
              </p>
            </div>

            <div className="shrink-0 flex flex-col items-center justify-center p-3.5 bg-white border border-slate-100 rounded-lg min-w-[130px] text-center shadow-sm">
              <span className="text-[9px] uppercase text-slate-400 font-bold block tracking-wider">
                Analyst Call
              </span>
              <span className={`text-sm font-extrabold mt-1 block uppercase ${
                isUndervalued ? "text-emerald-600" : isOvervalued ? "text-rose-600" : "text-amber-600"
              }`}>
                {isUndervalued ? "Strong Buy" : isOvervalued ? "Sell / Avoid" : "Hold"}
              </span>
            </div>
          </div>

          {/* Intrinsic Cash Flow Chart */}
          <div className="bg-white border border-slate-100 rounded-xl p-5 md:p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 border-b border-slate-100 pb-4">
              <div>
                <h4 className="font-sans font-bold text-xs text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-emerald-600" />
                  Interactive Financial Projections
                </h4>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  Adjust sliders on the left to see instant forecast updates
                </p>
              </div>

              <div className="flex bg-slate-100 p-1 rounded-lg self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setChartTab("dcf")}
                  className={`px-3 py-1.5 text-[11px] font-bold rounded-md transition-all cursor-pointer ${
                    chartTab === "dcf" 
                      ? "bg-white text-slate-950 shadow-sm" 
                      : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  DCF (Cash Flow vs PV)
                </button>
                <button
                  type="button"
                  onClick={() => setChartTab("revenue")}
                  className={`px-3 py-1.5 text-[11px] font-bold rounded-md transition-all cursor-pointer ${
                    chartTab === "revenue" 
                      ? "bg-white text-slate-950 shadow-sm" 
                      : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  Revenue Growth
                </button>
              </div>
            </div>

            <div className="h-72 w-full pr-1">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={projections}
                  margin={{ top: 10, right: 10, left: -22, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="colorCashFlow" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.25}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0.00}/>
                    </linearGradient>
                    <linearGradient id="colorPV" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.25}/>
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0.00}/>
                    </linearGradient>
                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.25}/>
                      <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0.00}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="4 4" stroke="#f1f5f9" vertical={false} />
                  <XAxis 
                    dataKey="year" 
                    stroke="#94a3b8" 
                    fontSize={11} 
                    tickLine={false}
                    axisLine={false}
                    dy={10}
                  />
                  <YAxis 
                    stroke="#94a3b8" 
                    fontSize={11} 
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(val) => `$${val}B`}
                    dx={-5}
                  />
                  <Tooltip 
                    content={({ active, payload, label }: any) => {
                      if (active && payload && payload.length) {
                        return (
                          <div className="bg-slate-900 border border-slate-800 text-white rounded-lg p-3.5 shadow-xl text-xs space-y-2 font-sans min-w-[190px]">
                            <p className="font-extrabold text-slate-300 border-b border-slate-800 pb-1.5">{label}</p>
                            {payload.map((item: any, idx: number) => (
                              <div key={idx} className="flex justify-between items-center gap-4">
                                <span className="flex items-center gap-1.5 text-slate-400 font-medium">
                                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.stroke || item.color }} />
                                  {item.name}:
                                </span>
                                <span className="font-mono font-bold text-white">
                                  ${item.value.toFixed(2)}B
                                </span>
                              </div>
                            ))}
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  {chartTab === "dcf" ? (
                    <>
                      <Area 
                        type="monotone" 
                        dataKey="cashFlow" 
                        name="Projected Free Cash Flow"
                        stroke="#10b981" 
                        fill="url(#colorCashFlow)"
                        strokeWidth={2.5}
                      />
                      <Area 
                        type="monotone" 
                        dataKey="presentValue" 
                        name="Discounted Present Value"
                        stroke="#6366f1" 
                        fill="url(#colorPV)"
                        strokeWidth={2.5}
                      />
                    </>
                  ) : (
                    <Area 
                      type="monotone" 
                      dataKey="revenue" 
                      name="Projected Revenue"
                      stroke="#0ea5e9" 
                      fill="url(#colorRevenue)"
                      strokeWidth={2.5}
                    />
                  )}
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Dynamic Legend */}
            <div className="flex flex-wrap items-center justify-center gap-6 mt-4 pt-4 border-t border-slate-100 text-[11px] font-semibold text-slate-500">
              {chartTab === "dcf" ? (
                <>
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-1.5 rounded-full bg-emerald-500" />
                    <span>Projected Free Cash Flow (Target Profitability)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-1.5 rounded-full bg-indigo-500" />
                    <span>Discounted Present Value (Time-Value Adjusted)</span>
                  </div>
                </>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="w-3 h-1.5 rounded-full bg-sky-500" />
                  <span>Projected Top-line Revenue (Growth Pace: {revenueGrowth}%)</span>
                </div>
              )}
            </div>
          </div>

          {/* Valuation Breakdown list */}
          <div className="bg-white border border-slate-100 rounded-xl p-5 shadow-sm space-y-4">
            <h4 className="font-sans font-bold text-xs text-slate-900 uppercase tracking-wider">
              Mathematical Model Diagnostics
            </h4>
            
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-left">
              <div className="bg-slate-50 border border-slate-100 p-3 rounded">
                <span className="text-[9px] uppercase text-slate-400 font-bold block">
                  Cumulative PV
                </span>
                <span className="text-sm font-extrabold text-slate-800 font-mono mt-0.5 block">
                  ${sumPVOfCashFlows.toFixed(2)}B
                </span>
              </div>
              <div className="bg-slate-50 border border-slate-100 p-3 rounded">
                <span className="text-[9px] uppercase text-slate-400 font-bold block">
                  Projected Yr 5 CF
                </span>
                <span className="text-sm font-extrabold text-slate-800 font-mono mt-0.5 block">
                  ${year5CashFlow.toFixed(2)}B
                </span>
              </div>
              <div className="bg-slate-50 border border-slate-100 p-3 rounded">
                <span className="text-[9px] uppercase text-slate-400 font-bold block">
                  PV of Terminal Value
                </span>
                <span className="text-sm font-extrabold text-slate-800 font-mono mt-0.5 block">
                  ${pvOfTerminalValue.toFixed(2)}B
                </span>
              </div>
              <div className="bg-slate-50 border border-slate-100 p-3 rounded">
                <span className="text-[9px] uppercase text-slate-400 font-bold block">
                  Total Enterprise PV
                </span>
                <span className="text-sm font-extrabold text-indigo-700 font-mono mt-0.5 block">
                  ${intrinsicEquityValue.toFixed(2)}B
                </span>
              </div>
            </div>

            <div className="flex items-start gap-2 p-3 bg-slate-50 border border-slate-100 rounded text-[10px] text-slate-500 leading-relaxed">
              <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
              <span>
                <strong>Methodology:</strong> This engine uses the 2-stage Gordon Growth Perpetuity Model. Stage 1 discounts each year's free cash flows (derived from target margins) at the adjusted Cost of Capital. Stage 2 project cash flow perpetuity from year 5 using the Perpetual Growth Rate to find the ultimate enterprise value.
              </span>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
