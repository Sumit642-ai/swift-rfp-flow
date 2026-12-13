import { useNavigate } from "react-router-dom";
import { Check, AlertTriangle, ArrowLeft, DollarSign, ShieldCheck, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import Header from "@/components/Header";
import { rfpData } from "@/data/mockData";
import { withLiveMode } from "@/live/ui";
import LiveSpecMatch from "@/live/pages/LiveSpecMatch";
import AppFooter from "@/components/AppFooter";

const DemoSpecMatch = () => {
  const navigate = useNavigate();

  const requirementsDisplay = [
    { req: "11kV/433V 100 kVA oil-immersed transformer (IS 1180 Level-2)", match: "95%", status: "matched", icon: Check, notes: "SKU: DT-100-11" },
    { req: "Valid CPRI/ERDA type-test report", match: "60%", status: "review", icon: AlertTriangle, notes: "Missing certificate" },
    { req: "Site installation & testing", match: "80%", status: "matched", icon: Check, notes: "Vendor: TestCo" },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      
      <main className="app-main">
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
            <div className="p-4 border-b border-border bg-muted/30 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-medium">Requirements Analysis</h2>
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
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <h2 className="font-medium">AI Notes</h2>
            </div>
            <div className="bg-muted/50 border border-border rounded-md p-4">
              <p className="text-sm text-foreground">
                Gap in type-test certification (CPRI/ERDA report). Recommend engineer review.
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

      <AppFooter />
    </div>
  );
};

export default withLiveMode(DemoSpecMatch, LiveSpecMatch);
