import { useNavigate } from "react-router-dom";
import { Building2, Clock, FileText, Search, TrendingUp, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { daysUntil, isProfileReady, update, useLive } from "../store";
import { LiveShell } from "../ui";

const LiveDashboard = () => {
  const navigate = useNavigate();
  const profile = useLive((s) => s.profile);
  const workspaces = useLive((s) => s.workspaces);
  const recent = Object.values(workspaces).sort((a, b) => b.analyzedAt.localeCompare(a.analyzedAt)).slice(0, 10);

  const open = (id: string) => {
    update((s) => ({ ...s, currentTenderId: id }));
    navigate("/summary");
  };

  return (
    <LiveShell>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">RFP Discovery & Upload</h1>
          <p className="text-sm text-muted-foreground mt-1">Upload new RFPs or scan public procurement portals</p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" onClick={() => navigate("/rfp-discovery")}>
            <Upload className="w-4 h-4 mr-2" />
            Upload RFP
          </Button>
          <Button onClick={() => navigate("/rfp-discovery")}>
            <Search className="w-4 h-4 mr-2" />
            Scan public portals
          </Button>
        </div>
      </div>

      {!isProfileReady(profile) ? (
        <div className="section-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Building2 className="w-5 h-5 text-muted-foreground" />
            <div>
              <p className="font-medium">Start with your company profile</p>
              <p className="text-sm text-muted-foreground">Sectors, keywords, SKU catalog and compliance documents drive every Live step.</p>
            </div>
          </div>
          <Button variant="cta" onClick={() => navigate("/company-profile")}>Set up profile</Button>
        </div>
      ) : (
        <div className="text-sm text-muted-foreground flex items-center gap-2">
          <Building2 className="w-4 h-4" />
          Bidding as <span className="font-medium text-foreground">{profile.company_name}</span> · {profile.catalog.length} SKUs
          <Button variant="link" size="sm" className="h-auto p-0 ml-1" onClick={() => navigate("/company-profile")}>Edit</Button>
        </div>
      )}

      <div className="section-card p-0 overflow-hidden">
        <div className="p-4 border-b border-border bg-muted/30">
          <h2 className="font-medium flex items-center gap-2">
            <FileText className="w-4 h-4 text-muted-foreground" />
            Recently analysed tenders
          </h2>
        </div>
        {recent.length === 0 ? (
          <p className="text-sm text-muted-foreground p-8 text-center">Nothing analysed yet. Scan portals or upload a tender PDF.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Client</th>
                  <th>Title</th>
                  <th>Deadline</th>
                  <th>Progress</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((w) => {
                  const d = daysUntil(w.tender.deadline);
                  const steps = [w.analysis && "Summary", w.specMatch && "Spec-match", w.compliance && "Compliance", w.proposal && "Proposal"].filter(Boolean);
                  return (
                    <tr key={w.tender.id} className="hover:bg-muted/30 transition-colors">
                      <td className="font-medium">{w.tender.client}</td>
                      <td>{w.tender.title}</td>
                      <td className={`whitespace-nowrap ${d !== null && d >= 0 && d <= 7 ? "text-destructive font-semibold" : ""}`}>
                        <Clock className="w-3.5 h-3.5 inline mr-1.5 text-muted-foreground" />
                        {w.tender.deadline ?? "—"}
                      </td>
                      <td className="text-xs text-muted-foreground">{w.scanned ? "Scanned PDF (OCR coming soon)" : steps.join(" → ")}</td>
                      <td>
                        <Button size="sm" variant="outline" onClick={() => open(w.tender.id)}>
                          <TrendingUp className="w-3.5 h-3.5 mr-1" />
                          Open
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </LiveShell>
  );
};

export default LiveDashboard;
