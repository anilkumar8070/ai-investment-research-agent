import { ResearchReport } from "../types";

/**
 * Triggers the AI Investment Research Agent pipeline via Server-Sent Events (SSE).
 * Streams real-time pipeline status and final report data.
 * 
 * @param company The company name input
 * @param onStageChange Callback for stage progress events
 * @param onStatusUpdate Callback for minor status updates/agent "thoughts"
 * @param onComplete Callback when the final structured report is compiled
 * @param onError Callback if an error is encountered during the pipeline
 * @returns A cleanup function to cancel the stream/connection
 */
export const runResearchStream = (
  company: string,
  onStageChange: (stage: { stage: string; status: "active" | "completed"; data?: any; message?: string }) => void,
  onStatusUpdate: (msg: string) => void,
  onComplete: (report: ResearchReport) => void,
  onError: (errorMsg: string) => void
): (() => void) => {
  const url = `/api/research?company=${encodeURIComponent(company)}`;
  const eventSource = new EventSource(url);
  let streamFinished = false;

  eventSource.addEventListener("status", (event: MessageEvent) => {
    try {
      const data = JSON.parse(event.data);
      if (data.message) {
        onStatusUpdate(data.message);
      }
    } catch (err) {
      console.error("Error parsing status event:", err);
    }
  });

  eventSource.addEventListener("stage", (event: MessageEvent) => {
    try {
      const data = JSON.parse(event.data);
      onStageChange(data);
    } catch (err) {
      console.error("Error parsing stage event:", err);
    }
  });

  eventSource.addEventListener("complete", (event: MessageEvent) => {
    try {
      const report = JSON.parse(event.data) as ResearchReport;
      streamFinished = true;
      onComplete(report);
      eventSource.close();
    } catch (err) {
      console.error("Error parsing complete event:", err);
      onError("Failed to parse the compiled investment report.");
      eventSource.close();
    }
  });

  eventSource.addEventListener("pipeline-error", (event: MessageEvent) => {
    try {
      const data = JSON.parse(event.data);
      onError(data.message || "An unexpected pipeline error occurred.");
    } catch {
      onError("The research pipeline encountered an issue. Please verify input.");
    }
    streamFinished = true;
    eventSource.close();
  });

  eventSource.addEventListener("error", () => {
    if (!streamFinished) {
      onError("Disconnected from research engine. Restart the dev server with network access enabled, then try again.");
      streamFinished = true;
      eventSource.close();
    }
  });

  // Return unsubscribe/cancel callback
  return () => {
    if (eventSource.readyState !== eventSource.CLOSED) {
      eventSource.close();
      onStatusUpdate("Research connection aborted.");
    }
  };
};
