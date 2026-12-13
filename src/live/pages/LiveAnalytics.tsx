import { useMemo } from "react";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { analyticsData } from "@/data/mockData";
import { formatINR, useLive } from "../store";
import { LiveShell } from "../ui";

const LiveAnalytics = () => {
  const workspaces = useLive((s) => s.workspaces);
  const drafted = useLive((s) => s.proposalsDrafted);
  const outcomes = useLive((s) => s.outcomes);
  const scan = useLive((s) => s.scan);

  const stats = useMemo(() => {
    const all = Object.values(workspaces);
    const analysed = all.filter((w) => w.analysis).length;
    const won = outcomes.filter((o) => o.outcome === "won");
    const lost = outcomes.filter((o) => o.outcome === "lost");
    const decided = won.length + lost.length;
    return {
      analysed,
      scannedPdfs: all.filter((w) => w.scanned).length,
      specMatched: all.filter((w) => w.specMatch).length,
      drafted: drafted.length,
      won: won.length,
      lost: lost.length,
      winRate: decided ? Math.round((won.length / decided) * 100) : null,
      wonValue: won.reduce((s, o) => s + (o.final_price ?? 0), 0),
      scored: scan ? Object.keys(scan.relevance).length : 0,
    };
  }, [workspaces, drafted, outcomes, scan]);

  const funnel = [
    { name: "Analysed", value: stats.analysed },
    { name: "Spec-matched", value: stats.specMatched },
    { name: "Drafted", value: stats.drafted },
    { name: "Won", value: stats.won },
  ];

  const roi = analyticsData.roi;
  const roiRows = [
    { metric: "Avg RFPs/year", value: String(roi.avgRfpsYear) },
    { metric: "Team hours per RFP (manual)", value: String(roi.teamHoursManual) },
    { metric: "Team hours per RFP (Rifto)", value: String(roi.teamHoursRifto) },
    { metric: "Hourly blended cost", value: `₹${roi.hourlyBlendedCost.toLocaleString("en-IN")}` },
    { metric: "Annual saving", value: roi.annualSaving },
  ];

  const tiles = [
    { label: "Tenders analysed", value: stats.analysed },
    { label: "Bids drafted", value: stats.drafted },
    { label: "Won", value: stats.won },
    { label: "Lost", value: stats.lost },
    { label: "Win rate", value: stats.winRate === null ? "—" : `${stats.winRate}%` },
    { label: "Value won", value: stats.wonValue ? formatINR(stats.wonValue) : "—" },
  ];

  return (
    <LiveShell wide>
      <div>
        <h1 className="text-2xl font-semibold">Analytics & ROI</h1>
        <p className="text-sm text-muted-foreground mt-1">From your real usage in this browser{stats.scored ? ` · ${stats.scored} tenders AI-scored in the last scan` : ""}</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {tiles.map((t) => (
          <div key={t.label} className="section-card">
            <p className="text-xs text-muted-foreground">{t.label}</p>
            <p className="text-2xl font-bold mt-1">{t.value}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="section-card">
          <h2 className="font-semibold mb-4">Bid pipeline</h2>
          {stats.analysed === 0 ? (
            <p className="text-sm text-muted-foreground py-12 text-center">No activity yet. Analyse a tender to start tracking.</p>
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={funnel}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <YAxis allowDecimals={false} stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "6px", fontSize: "12px" }} />
                  <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                    {funnel.map((_, i) => (
                      <Cell key={i} fill={i === funnel.length - 1 ? "hsl(var(--success))" : "hsl(var(--primary))"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
          {stats.scannedPdfs > 0 && <p className="text-xs text-muted-foreground mt-2">{stats.scannedPdfs} scanned PDF(s) skipped (OCR coming soon).</p>}
        </div>

        <div className="section-card h-fit">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="font-semibold">ROI Summary</h2>
            <span className="px-2 py-0.5 rounded text-xs font-semibold bg-warning/10 text-warning border border-warning/20">Illustrative</span>
          </div>
          <table className="data-table">
            <thead>
              <tr>
                <th>Metric</th>
                <th className="text-right">Value</th>
              </tr>
            </thead>
            <tbody>
              {roiRows.map((row, i) => (
                <tr key={row.metric} className={i === roiRows.length - 1 ? "bg-primary/5 font-semibold" : ""}>
                  <td>{row.metric}</td>
                  <td className="text-right font-mono">{row.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-xs text-muted-foreground mt-4">Illustrative: assumed inputs, not measured from your usage.</p>
        </div>
      </div>
    </LiveShell>
  );
};

export default LiveAnalytics;
