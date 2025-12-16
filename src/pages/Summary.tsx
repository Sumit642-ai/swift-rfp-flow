import { useNavigate } from "react-router-dom";
import { FileText, AlertTriangle, Package, Wrench, DollarSign, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import PrototypeBanner from "@/components/PrototypeBanner";
import Header from "@/components/Header";
import AIBadge from "@/components/AIBadge";
import { rfpData } from "@/data/mockData";

const Summary = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <PrototypeBanner />
      <Header />
      
      <main className="flex-1 p-6 animate-fade-in">
        <div className="max-w-6xl mx-auto space-y-6">
          {/* RFP Header */}
          <div className="section-card">
            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
                  <FileText className="w-4 h-4" />
                  {rfpData.id}
                </div>
                <h1 className="text-2xl font-semibold">{rfpData.title}</h1>
                <p className="text-muted-foreground mt-1">{rfpData.client}</p>
              </div>
              <div className="flex flex-col items-end gap-2">
                <span className="px-3 py-1 rounded-full text-xs font-medium bg-muted text-muted-foreground">
                  {rfpData.sector}
                </span>
                <div className="text-sm text-muted-foreground">
                  <span className="font-medium text-foreground">₹{rfpData.value_inr_cr.toLocaleString()} Cr</span>
                  <span className="mx-2">•</span>
                  <span>Due: {rfpData.deadline}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            {/* AI Summary */}
            <div className="lg:col-span-2 section-card">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold">AI Summary (mock)</h2>
                <AIBadge />
              </div>
              
              <div className="space-y-4">
                <div className="flex gap-3">
                  <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
                    <Package className="w-4 h-4 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground mb-1">Scope</p>
                    <p className="text-foreground">{rfpData.summary.scope}</p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
                    <Wrench className="w-4 h-4 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground mb-1">Deliverables</p>
                    <p className="text-foreground">{rfpData.summary.deliverables.join(", ")}</p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <div className="w-8 h-8 rounded-lg bg-warning/10 flex items-center justify-center flex-shrink-0">
                    <AlertTriangle className="w-4 h-4 text-warning" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground mb-1">Key Risks</p>
                    <p className="text-foreground">{rfpData.summary.risks.join("; ")}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="section-card">
              <h2 className="font-semibold mb-4">Quick Actions</h2>
              <div className="space-y-3">
                <Button 
                  variant="cta" 
                  className="w-full justify-start"
                  onClick={() => navigate("/spec-match")}
                >
                  <Wrench className="w-4 h-4 mr-2" />
                  Spec-Match
                </Button>
                <Button 
                  variant="outline" 
                  className="w-full justify-start"
                  onClick={() => navigate("/pricing")}
                >
                  <DollarSign className="w-4 h-4 mr-2" />
                  Pricing
                </Button>
                <Button 
                  variant="outline" 
                  className="w-full justify-start"
                  onClick={() => navigate("/compliance")}
                >
                  <ShieldCheck className="w-4 h-4 mr-2" />
                  Compliance
                </Button>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="p-4 text-center text-xs text-muted-foreground border-t border-border">
        Prototype for demonstration only — not a working AI system.
      </footer>
    </div>
  );
};

export default Summary;
