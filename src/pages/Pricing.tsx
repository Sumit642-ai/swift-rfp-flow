import { useNavigate } from "react-router-dom";
import { DollarSign, TrendingUp, Shield, Download, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import Header from "@/components/Header";
import { rfpData, formatCr } from "@/data/mockData";
import { withLiveMode } from "@/live/ui";
import LivePricing from "@/live/pages/LivePricing";
import AppFooter from "@/components/AppFooter";

const DemoPricing = () => {
  const navigate = useNavigate();
  const { pricing } = rfpData;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      
      <main className="flex-1 p-6 animate-fade-in">
        <div className="max-w-6xl mx-auto space-y-6">
          {/* Page Header */}
          <div>
            <h1 className="text-2xl font-semibold">Pricing & Bid Strategy</h1>
            <p className="text-sm text-muted-foreground mt-1">
              {rfpData.client} — {rfpData.title}
            </p>
          </div>

          {/* Pricing Card */}
          <div className="section-card">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-semibold">Pricing Analysis</h2>
            </div>
            
            <div className="grid md:grid-cols-3 gap-6">
              <div className="bg-muted/50 border border-border rounded-lg p-5">
                <div className="flex items-center gap-2 text-muted-foreground mb-2">
                  <DollarSign className="w-4 h-4" />
                  <span className="text-sm font-medium">Estimated Costs</span>
                </div>
                <p className="text-3xl font-bold">{formatCr(pricing.estimated_cost_cr)}</p>
              </div>

              <div className="bg-muted/50 border border-border rounded-lg p-5">
                <div className="flex items-center gap-2 text-muted-foreground mb-2">
                  <TrendingUp className="w-4 h-4" />
                  <span className="text-sm font-medium">Suggested Margin</span>
                </div>
                <p className="text-3xl font-bold">{pricing.margin_pct}%</p>
              </div>

              <div className="bg-primary/10 border border-primary/20 rounded-lg p-5">
                <div className="flex items-center gap-2 text-primary mb-2">
                  <Shield className="w-4 h-4" />
                  <span className="text-sm font-medium">Final Bid Price</span>
                </div>
                <p className="text-3xl font-bold text-primary">{formatCr(pricing.final_bid_cr)}</p>
              </div>
            </div>

            <p className="text-sm text-muted-foreground mt-4">
              Final bid = Estimated cost × (1 + margin {pricing.margin_pct}% + risk buffer {pricing.risk_buffer_pct}%) = {formatCr(pricing.estimated_cost_cr)} × {(1 + (pricing.margin_pct + pricing.risk_buffer_pct) / 100).toFixed(2)}
            </p>
            <p className="text-sm font-medium mt-2">
              Predicted L1 range (from past awards): {pricing.l1_range_label}
            </p>
          </div>

          {/* Strategy Section */}
          <div className="section-card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold">Strategy Recommendations</h2>
            </div>
            
            <div className="space-y-3">
              <div className="flex items-start gap-3 p-3 bg-muted/30 rounded-md">
                <div className="w-6 h-6 rounded-full bg-success/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-success text-xs font-bold">1</span>
                </div>
                <div>
                  <p className="font-medium">Position vs predicted L1</p>
                  <p className="text-sm text-muted-foreground">{pricing.recommendation}</p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 bg-muted/30 rounded-md">
                <div className="w-6 h-6 rounded-full bg-warning/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-warning text-xs font-bold">2</span>
                </div>
                <div>
                  <p className="font-medium">Risk buffer</p>
                  <p className="text-sm text-muted-foreground">{pricing.risk_buffer_pct}% contingency for raw-material (CRGO/copper) price swings and delivery delays.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-3">
            <Button variant="cta" onClick={() => navigate("/compliance")}>
              <ShieldCheck className="w-4 h-4 mr-2" />
              Run Compliance Check
            </Button>
            <Button variant="outline" disabled>
              <Download className="w-4 h-4 mr-2" />
              Download Pricing Sheet
            </Button>
          </div>
        </div>
      </main>

      <AppFooter />
    </div>
  );
};

export default withLiveMode(DemoPricing, LivePricing);
