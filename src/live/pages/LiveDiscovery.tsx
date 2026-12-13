import { useCallback, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle, ExternalLink, Loader2, RefreshCw, Search, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import type { AnalyzeResponse, Relevance, ScrapedTender } from "../../../shared/schemas";
import { apiGet, apiPost, apiUpload, errorMessage } from "../api";
import { daysUntil, getState, isProfileReady, profileSummary, update, useLive, type TenderRef, type Workspace } from "../store";
import { ErrorCard, LiveShell, LoadingCard } from "../ui";

const MAX_UPLOAD = 4 * 1024 * 1024;
const SCORE_CONCURRENCY = 4;

type RowStatus = { state: "loading" } | { state: "error"; message: string };

function relevanceLabel(score: number): "High" | "Medium" | "Low" {
  return score >= 0.7 ? "High" : score >= 0.4 ? "Medium" : "Low";
}
const labelStyle = {
  High: "bg-green-100 text-green-800 border-green-200",
  Medium: "bg-yellow-100 text-yellow-800 border-yellow-200",
  Low: "bg-gray-100 text-gray-600 border-gray-200",
};

/** Save an analysis result as the current workspace. */
function saveAnalysis(tender: TenderRef, res: AnalyzeResponse) {
  const ws: Workspace = {
    tender: { ...tender, id: res.tenderId },
    analyzedAt: new Date().toISOString(),
    pages: res.pages,
    truncated: res.status === "ok" ? res.truncated : false,
    scanned: res.status === "scanned",
    analysis: res.status === "ok" ? res.analysis : null,
    specMatch: null,
    compliance: null,
    pricing: null,
    proposal: null,
  };
  if (res.status === "ok") {
    ws.tender.title = tender.source === "upload" ? res.analysis.title || tender.title : tender.title;
    ws.tender.client = tender.source === "upload" ? res.analysis.issuing_authority ?? tender.client : tender.client;
    ws.tender.deadline = res.analysis.deadline ?? tender.deadline;
  }
  update((s) => ({ ...s, currentTenderId: ws.tender.id, workspaces: { ...s.workspaces, [ws.tender.id]: ws } }));
}

const LiveDiscovery = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const scan = useLive((s) => s.scan);
  const profile = useLive((s) => s.profile);
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [rowStatus, setRowStatus] = useState<Record<string, RowStatus>>({});
  const [analyzing, setAnalyzing] = useState<{ id: string; label: string } | null>(null);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const scoreOne = useCallback(async (t: ScrapedTender) => {
    const p = getState().profile;
    if (!isProfileReady(p)) return;
    setRowStatus((r) => ({ ...r, [t.id]: { state: "loading" } }));
    try {
      const rel = await apiPost<Relevance>("/api/relevance", { tender: t, profile: profileSummary(p) });
      update((s) => (s.scan ? { ...s, scan: { ...s.scan, relevance: { ...s.scan.relevance, [t.id]: rel } } } : s));
      setRowStatus((r) => {
        const { [t.id]: _, ...rest } = r;
        return rest;
      });
    } catch (err) {
      setRowStatus((r) => ({ ...r, [t.id]: { state: "error", message: errorMessage(err) } }));
    }
  }, []);

  const scoreAll = useCallback(
    async (tenders: ScrapedTender[]) => {
      const queue = [...tenders];
      const worker = async () => {
        for (let t = queue.shift(); t; t = queue.shift()) await scoreOne(t);
      };
      await Promise.all(Array.from({ length: SCORE_CONCURRENCY }, worker));
    },
    [scoreOne],
  );

  const handleScan = async () => {
    setScanning(true);
    setScanError(null);
    try {
      const { tenders, scanned_at } = await apiGet<{ tenders: ScrapedTender[]; scanned_at: string }>("/api/scan?limit=20");
      update((s) => ({ ...s, scan: { tenders, scannedAt: scanned_at, relevance: {} } }));
      toast({ title: "Scan complete", description: `Found ${tenders.length} live tenders on the ISRO e-procurement portal` });
      setScanning(false);
      if (isProfileReady(getState().profile)) await scoreAll(tenders);
    } catch (err) {
      setScanError(errorMessage(err));
      setScanning(false);
    }
  };

  const runAnalyze = async (tender: TenderRef, call: () => Promise<AnalyzeResponse>) => {
    setAnalyzing({ id: tender.id, label: tender.title });
    setAnalyzeError(null);
    try {
      const res = await call();
      saveAnalysis(tender, res);
      if (res.status === "scanned") {
        toast({ title: "Scanned document", description: "OCR coming soon. This PDF has no text layer." });
      } else {
        toast({ title: "Analysis complete", description: `${res.pages} pages analysed` });
      }
      navigate("/summary");
    } catch (err) {
      setAnalyzeError(errorMessage(err));
    } finally {
      setAnalyzing(null);
    }
  };

  const analyzeScraped = (t: ScrapedTender) =>
    runAnalyze({ id: t.id, title: t.title, client: t.client, source: "isro", deadline: t.deadline }, () =>
      apiPost<AnalyzeResponse>("/api/analyze", { source: "isro", tender_id: t.id }),
    );

  const onUpload = (file: File | undefined) => {
    if (fileRef.current) fileRef.current.value = "";
    if (!file) return;
    if (file.type && file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setAnalyzeError("Please upload a PDF file.");
      return;
    }
    if (file.size > MAX_UPLOAD) {
      setAnalyzeError("PDF is larger than 4 MB. Please upload a smaller file (or split the annexures).");
      return;
    }
    runAnalyze(
      { id: `upload:${file.name}`, title: file.name.replace(/\.pdf$/i, ""), client: "Uploaded RFP", source: "upload", deadline: null, filename: file.name },
      () => apiUpload<AnalyzeResponse>("/api/analyze", file),
    );
  };

  const rows = useMemo(() => {
    if (!scan) return [];
    const withIdx = scan.tenders.map((t, i) => ({ t, i, rel: scan.relevance[t.id] as Relevance | undefined }));
    return withIdx.sort((a, b) => {
      const sa = a.rel?.relevance_score ?? -1;
      const sb = b.rel?.relevance_score ?? -1;
      return sb - sa || a.i - b.i;
    });
  }, [scan]);

  const counts = useMemo(() => {
    const c = { High: 0, Medium: 0, Low: 0 };
    rows.forEach((r) => r.rel && c[relevanceLabel(r.rel.relevance_score)]++);
    return c;
  }, [rows]);

  const scoringCount = Object.values(rowStatus).filter((s) => s.state === "loading").length;
  const profileReady = isProfileReady(profile);

  return (
    <LiveShell wide>
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-2">RFP Discovery & Upload</h1>
          <p className="text-muted-foreground">Upload a tender PDF or scan public procurement portals</p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" onClick={() => fileRef.current?.click()} disabled={!!analyzing} className="gap-2">
            <Upload className="w-4 h-4" />
            Upload RFP
          </Button>
          <input ref={fileRef} type="file" accept="application/pdf,.pdf" className="hidden" onChange={(e) => onUpload(e.target.files?.[0])} />
          <Button onClick={handleScan} disabled={scanning} className="gap-2">
            {scanning ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            {scanning ? "Scanning..." : "Scan public portals"}
          </Button>
        </div>
      </div>

      {!profileReady && (
        <div className="rounded-md border border-warning/30 bg-warning/5 p-4 text-sm flex items-center justify-between gap-4">
          <span>Set up your company profile to get AI relevance scores for each tender.</span>
          <Button size="sm" variant="outline" onClick={() => navigate("/company-profile")}>Company Profile</Button>
        </div>
      )}

      {analyzing && (
        <LoadingCard
          title={`Analysing: ${analyzing.label}`}
          detail="Downloading the document, extracting text and reading it with AI. This usually takes 20–60 seconds."
        />
      )}
      {analyzeError && <ErrorCard message={analyzeError} />}
      {scanError && <ErrorCard message={scanError} onRetry={handleScan} />}

      <Card className="border-gray-200 shadow-sm">
        <CardHeader className="border-b bg-gray-50/50">
          <CardTitle className="text-lg font-semibold">Discovered Opportunities</CardTitle>
          <CardDescription>
            {scan
              ? `${scan.tenders.length} live tenders from ISRO e-procurement · scanned ${new Date(scan.scannedAt).toLocaleString("en-IN")}` +
                (scoringCount ? ` · scoring ${scoringCount}…` : "")
              : "Click 'Scan public portals' to discover new opportunities"}
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {!scan || scan.tenders.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mb-4">
                <Search className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-lg font-semibold mb-2">{scan ? "No tenders found" : "No RFPs discovered yet"}</h3>
              <p className="text-sm text-muted-foreground mb-6 max-w-md">
                {scan ? "The portal returned no open tenders. Try again later." : "Start scanning public procurement portals to discover relevant RFP opportunities"}
              </p>
              <Button onClick={handleScan} disabled={scanning}>
                <Search className="w-4 h-4 mr-2" />
                Start Scanning
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b bg-gray-50/50">
                    {["Client", "Title", "Deadline", "Relevance", "Action"].map((h) => (
                      <th key={h} className="text-left py-4 px-6 font-semibold text-sm text-gray-700">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ t, rel }, index) => {
                    const days = daysUntil(t.deadline);
                    const urgent = days !== null && days >= 0 && days <= 7;
                    const closed = days !== null && days < 0;
                    const status = rowStatus[t.id];
                    return (
                      <tr key={t.id} className={`border-b hover:bg-gray-50/50 transition-colors align-top ${index % 2 === 0 ? "bg-white" : "bg-gray-50/30"}`}>
                        <td className="py-4 px-6">
                          <div className="font-medium text-sm">{t.client}</div>
                          <div className="text-xs text-muted-foreground font-mono">{t.id}</div>
                        </td>
                        <td className="py-4 px-6">
                          <div className="font-medium text-sm max-w-md">{t.title}</div>
                          {rel && (
                            <div className="mt-2 space-y-1 max-w-md">
                              {rel.matched_keywords.length > 0 && (
                                <div className="flex flex-wrap gap-1">
                                  {rel.matched_keywords.slice(0, 5).map((k) => (
                                    <span key={k} className="px-1.5 py-0.5 rounded bg-primary/10 text-primary text-[11px]">{k}</span>
                                  ))}
                                </div>
                              )}
                              <ul className="text-xs text-muted-foreground list-disc list-inside">
                                {rel.reasons.slice(0, 3).map((r) => (
                                  <li key={r}>{r}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </td>
                        <td className="py-4 px-6 whitespace-nowrap">
                          <div className={`text-sm ${urgent ? "text-destructive font-semibold" : closed ? "text-muted-foreground line-through" : "text-gray-600"}`}>
                            {t.deadline ? new Date(`${t.deadline}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : t.deadline_raw}
                          </div>
                          {urgent && (
                            <Badge variant="outline" className="mt-1 bg-destructive/10 text-destructive border-destructive/30">
                              <AlertTriangle className="w-3 h-3 mr-1" />
                              {days === 0 ? "Due today" : `Due in ${days} day${days === 1 ? "" : "s"}`}
                            </Badge>
                          )}
                        </td>
                        <td className="py-4 px-6 whitespace-nowrap">
                          {rel ? (
                            <div className="space-y-1">
                              <Badge variant="outline" className={`font-medium ${labelStyle[relevanceLabel(rel.relevance_score)]}`}>
                                {relevanceLabel(rel.relevance_score)} ({rel.relevance_score.toFixed(2)})
                              </Badge>
                              <div className={`text-xs font-semibold uppercase ${rel.bid_or_skip === "bid" ? "text-success" : "text-muted-foreground"}`}>
                                {rel.bid_or_skip === "bid" ? "Recommend: bid" : "Recommend: skip"}
                              </div>
                            </div>
                          ) : status?.state === "loading" ? (
                            <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              Scoring…
                            </span>
                          ) : status?.state === "error" ? (
                            <div className="space-y-1">
                              <span className="text-xs text-destructive block max-w-[180px] whitespace-normal">{status.message}</span>
                              <Button size="sm" variant="outline" onClick={() => scoreOne(t)}>Retry</Button>
                            </div>
                          ) : profileReady ? (
                            <Button size="sm" variant="outline" onClick={() => scoreOne(t)}>Score</Button>
                          ) : (
                            <span className="text-xs text-muted-foreground">Needs profile</span>
                          )}
                        </td>
                        <td className="py-4 px-6">
                          <Button
                            size="sm"
                            onClick={() => analyzeScraped(t)}
                            disabled={!!analyzing}
                            className="gap-2 font-medium bg-[#EAB308] text-black hover:bg-[#CA8A04]"
                          >
                            {analyzing?.id === t.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ExternalLink className="w-3.5 h-3.5" />}
                            Analyze
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {scan && scan.tenders.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(
            [
              ["High", "text-green-600"],
              ["Medium", "text-yellow-600"],
              ["Low", "text-gray-600"],
            ] as const
          ).map(([k, cls]) => (
            <Card key={k} className="border-gray-200">
              <CardContent className="pt-6">
                <div className={`text-2xl font-bold ${cls}`}>{counts[k]}</div>
                <p className="text-sm text-muted-foreground">{k} Relevance</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </LiveShell>
  );
};

export default LiveDiscovery;
