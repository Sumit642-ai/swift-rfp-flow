import { useNavigate } from "react-router-dom";
import { Check, X, Upload, FileText, AlertTriangle, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import PrototypeBanner from "@/components/PrototypeBanner";
import Header from "@/components/Header";
import AIBadge from "@/components/AIBadge";
import { rfpData } from "@/data/mockData";

const Compliance = () => {
  const navigate = useNavigate();

  const complianceItems = [
    { label: "EMD Document", status: rfpData.compliance.EMD, icon: Check },
    { label: "GST Certificate", status: rfpData.compliance.GST, icon: Check },
    { label: "Safety Affidavit", status: rfpData.compliance.SafetyAffidavit, icon: X, action: "Upload" },
    { label: "Bank Guarantee", status: rfpData.compliance.BankGuarantee, icon: Check },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <PrototypeBanner />
      <Header />
      
      <main className="flex-1 p-6 animate-fade-in">
        <div className="max-w-6xl mx-auto space-y-6">
          {/* Page Header */}
          <div>
            <h1 className="text-2xl font-semibold">Compliance Checklist</h1>
            <p className="text-sm text-muted-foreground mt-1">
              {rfpData.client} — {rfpData.title}
            </p>
          </div>

          {/* Compliance Checklist */}
          <div className="section-card">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-semibold">Document Verification</h2>
              <AIBadge />
            </div>
            
            <div className="space-y-3">
              {complianceItems.map((item, index) => (
                <div 
                  key={index}
                  className={`flex items-center justify-between p-4 rounded-lg border ${
                    item.status 
                      ? "bg-success/5 border-success/20" 
                      : "bg-destructive/5 border-destructive/20"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      item.status 
                        ? "bg-success/10" 
                        : "bg-destructive/10"
                    }`}>
                      {item.status ? (
                        <Check className="w-4 h-4 text-success" />
                      ) : (
                        <X className="w-4 h-4 text-destructive" />
                      )}
                    </div>
                    <span className="font-medium">{item.label}</span>
                  </div>
                  {item.action && (
                    <Button variant="outline" size="sm" disabled>
                      <Upload className="w-3.5 h-3.5 mr-1.5" />
                      {item.action}
                    </Button>
                  )}
                </div>
              ))}
            </div>

            {/* Risk Tag */}
            <div className="mt-6 pt-6 border-t border-border">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 px-3 py-2 bg-warning/10 border border-warning/20 rounded-lg">
                  <AlertTriangle className="w-4 h-4 text-warning" />
                  <span className="text-sm font-medium text-warning">Risk Level: MEDIUM (mock)</span>
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-3">
            <Button variant="cta" onClick={() => navigate("/proposal")}>
              <FileText className="w-4 h-4 mr-2" />
              Generate Final Proposal
            </Button>
            <Button variant="outline" disabled>
              <Users className="w-4 h-4 mr-2" />
              Flag for SME Review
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

export default Compliance;
