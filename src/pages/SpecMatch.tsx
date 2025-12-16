import { useNavigate } from "react-router-dom";
import { Check, AlertTriangle, ArrowLeft, DollarSign, ShieldCheck, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import PrototypeBanner from "@/components/PrototypeBanner";
import Header from "@/components/Header";
import AIBadge from "@/components/AIBadge";
import { rfpData } from "@/data/mockData";

const SpecMatch = () => {
  const navigate = useNavigate();

  const requirementsDisplay = [
    { req: "10mm Copper Wire", match: "95%", status: "matched", icon: Check, notes: "SKU: CU-10-500" },
    { req: "Earthing Standard", match: "60%", status: "review", icon: AlertTriangle, notes: "Missing certificate" },
    { req: "On-site testing", match: "80%", status: "matched", icon: Check, notes: "Vendor: TestCo" },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <PrototypeBanner />
      <Header />
      
      <main className="flex-1 p-6 animate-fade-in">
        <div className="max-w-6xl mx-auto space-y-6">
          {/* Page Header */}
          <div>
            <h1 className="text-2xl font-semibold">Spec-Match & Technical Analysis</h1>
            <p className="text-sm text-muted-foreground mt-1">
              {rfpData.client} — {rfpData.title}
            </p>
          </div>

          {/* Requirements Table */}
          <div className="section-card p-0 overflow-hidden">
            <div className="p-4 border-b border-border bg-muted/30 flex items-center justify-between">
              <h2 className="font-medium">Requirements Analysis</h2>
              <AIBadge />
            </div>
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Requirement</th>
                    <th>Match %</th>
                    <th>Status</th>
                    <th>Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {requirementsDisplay.map((item, index) => (
                    <tr key={index} className="hover:bg-muted/30 transition-colors">
                      <td className="font-medium">{item.req}</td>
                      <td>
                        <span className={`font-mono ${item.status === "review" ? "text-warning" : "text-success"}`}>
                          {item.match}
                        </span>
                      </td>
                      <td>
                        <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded text-xs font-medium ${
                          item.status === "matched" 
                            ? "bg-success/10 text-success" 
                            : "bg-warning/10 text-warning"
                        }`}>
                          <item.icon className="w-3 h-3" />
                          {item.status === "matched" ? "Matched" : "Review"}
                        </span>
                      </td>
                      <td className="text-muted-foreground">{item.notes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* AI Notes */}
          <div className="section-card">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-medium">AI Notes (mock)</h2>
              <AIBadge />
            </div>
            <div className="bg-muted/50 border border-border rounded-md p-4">
              <p className="text-sm text-foreground">
                Gap in safety certification. Recommend engineer review.
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-3">
            <Button variant="cta" onClick={() => navigate("/pricing")}>
              <DollarSign className="w-4 h-4 mr-2" />
              Send to Pricing
            </Button>
            <Button variant="outline" onClick={() => navigate("/compliance")}>
              <ShieldCheck className="w-4 h-4 mr-2" />
              Send to Compliance
            </Button>
            <Button variant="outline" onClick={() => navigate("/summary")}>
              <FileText className="w-4 h-4 mr-2" />
              Back to Summary
            </Button>
          </div>
        </div>
      </main>

      <footer className="p-4 text-center text-xs text-muted-foreground border-t border-border">
        Prototype for demonstration only — not a working AI system.
      </footer>
    </div>
  );
};

export default SpecMatch;
