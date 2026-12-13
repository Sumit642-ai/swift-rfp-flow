import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { FileText, Download, Send, CheckCircle, ChevronDown, ChevronRight, BarChart3, ThumbsUp, ThumbsDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import Header from "@/components/Header";
import { rfpData, bidder, formatCr } from "@/data/mockData";
import { downloadProposalPdf } from "@/lib/proposalPdf";
import { withLiveMode } from "@/live/ui";
import LiveProposal from "@/live/pages/LiveProposal";
import AppFooter from "@/components/AppFooter";

const DemoProposal = () => {
  const navigate = useNavigate();
  const [expandedSection, setExpandedSection] = useState("executive");
  const [feedback, setFeedback] = useState<"won" | "lost" | null>(null);

  const sections = [
    { id: "executive", label: "Executive Summary" },
    { id: "technical", label: "Technical Response" },
    { id: "pricing", label: "Pricing Sheet" },
    { id: "compliance", label: "Compliance Annexure" },
  ];

  const executiveSummary = `${bidder.name} proposes the supply, installation and commissioning of 500 nos. 11kV/433V, 100 kVA oil-immersed distribution transformers (IS 1180 Level-2) with ACSR Dog conductor jumpers, including site testing. Bid price: ${formatCr(rfpData.pricing.final_bid_cr)}. Key outstanding: CPRI/ERDA type-test report (see Compliance).`;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      
      <main className="flex-1 p-6 animate-fade-in">
        <div className="max-w-6xl mx-auto space-y-6">
          {/* Page Header */}
          <div>
            <h1 className="text-2xl font-semibold">Final Proposal Draft</h1>
            <p className="text-sm text-muted-foreground mt-1">
              {rfpData.client} — {rfpData.title}
            </p>
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            {/* Section Navigation */}
            <div className="section-card h-fit">
              <h2 className="font-semibold mb-4">Proposal Sections</h2>
              <div className="space-y-1">
                {sections.map((section) => (
                  <button
                    key={section.id}
                    onClick={() => setExpandedSection(section.id)}
                    className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-md text-left text-sm transition-colors ${
                      expandedSection === section.id
                        ? "bg-primary/10 text-primary font-medium"
                        : "hover:bg-muted text-muted-foreground"
                    }`}
                  >
                    {expandedSection === section.id ? (
                      <ChevronDown className="w-4 h-4" />
                    ) : (
                      <ChevronRight className="w-4 h-4" />
                    )}
                    {section.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Preview Area */}
            <div className="lg:col-span-2 section-card">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold">
                  {sections.find(s => s.id === expandedSection)?.label}
                </h2>
              </div>
              
              <div className="bg-muted/30 border border-border rounded-lg p-6 min-h-[200px]">
                {expandedSection === "executive" && (
                  <p className="text-foreground leading-relaxed">{executiveSummary}</p>
                )}
                {expandedSection === "technical" && (
                  <p className="text-muted-foreground italic">Technical response content would appear here.</p>
                )}
                {expandedSection === "pricing" && (
                  <p className="text-muted-foreground italic">Pricing sheet content would appear here.</p>
                )}
                {expandedSection === "compliance" && (
                  <p className="text-muted-foreground italic">Compliance annexure content would appear here.</p>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-3 mt-6 pt-6 border-t border-border">
                <Button
                  variant="outline"
                  onClick={() =>
                    downloadProposalPdf({
                      clientName: rfpData.client,
                      rfpTitle: rfpData.title,
                      rfpRefNo: rfpData.id,
                      bidderName: bidder.name,
                      bidPrice: formatCr(rfpData.pricing.final_bid_cr),
                    })
                  }
                >
                  <Download className="w-4 h-4 mr-2" />
                  Download PDF
                </Button>
                <Button variant="outline" disabled>
                  <Send className="w-4 h-4 mr-2" />
                  Send for Review
                </Button>
                <Button variant="cta" disabled>
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Mark as Ready to Submit
                </Button>
              </div>
            </div>
          </div>

          {/* Feedback Section */}
          <div className="section-card">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h3 className="font-medium">Submit feedback</h3>
                <p className="text-sm text-muted-foreground">Record outcome after submission</p>
              </div>
              <div className="flex gap-2">
                <Button
                  variant={feedback === "won" ? "success" : "outline"}
                  size="sm"
                  onClick={() => setFeedback("won")}
                >
                  <ThumbsUp className="w-4 h-4 mr-1.5" />
                  Won
                </Button>
                <Button
                  variant={feedback === "lost" ? "destructive" : "outline"}
                  size="sm"
                  onClick={() => setFeedback("lost")}
                >
                  <ThumbsDown className="w-4 h-4 mr-1.5" />
                  Lost
                </Button>
              </div>
            </div>
          </div>

          {/* Navigate to Analytics */}
          <div className="flex justify-center">
            <Button variant="outline" onClick={() => navigate("/analytics")}>
              <BarChart3 className="w-4 h-4 mr-2" />
              View Analytics & ROI
            </Button>
          </div>
        </div>
      </main>

      <AppFooter />
    </div>
  );
};

export default withLiveMode(DemoProposal, LiveProposal);
