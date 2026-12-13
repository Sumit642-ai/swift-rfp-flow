import { useNavigate } from "react-router-dom";
import { Upload, Search, FileText, Clock, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import Header from "@/components/Header";
import { rfpList } from "@/data/mockData";
import { withLiveMode } from "@/live/ui";
import LiveDashboard from "@/live/pages/LiveDashboard";
import AppFooter from "@/components/AppFooter";

const DemoDashboard = () => {
  const navigate = useNavigate();

  const getRelevanceStyle = (label: string) => {
    switch (label) {
      case "High":
        return "text-success bg-success/10";
      case "Med":
        return "text-warning bg-warning/10";
      case "Low":
        return "text-muted-foreground bg-muted";
      default:
        return "text-muted-foreground bg-muted";
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      
      <main className="app-main">
        <div className="max-w-6xl mx-auto space-y-6">
          {/* Page Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-semibold">Bid desk</h1>
              <p className="text-sm text-muted-foreground mt-1">
                Upload new RFPs or scan public procurement portals
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button variant="outline" onClick={() => navigate("/rfp-discovery")}>
                <Upload className="w-4 h-4 mr-2" />
                Upload RFP
              </Button>
              <Button 
                variant="default"
                onClick={() => navigate("/rfp-discovery")}
              >
                <Search className="w-4 h-4 mr-2" />
                Scan public portals
              </Button>
            </div>
          </div>

          {/* RFP Table */}
          <div className="section-card p-0 overflow-hidden">
            <div className="p-4 border-b border-border bg-muted/30">
              <h2 className="font-medium flex items-center gap-2">
                <FileText className="w-4 h-4 text-muted-foreground" />
                Recent RFPs
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Client</th>
                    <th>Title</th>
                    <th>Sector</th>
                    <th>Deadline</th>
                    <th>Relevance</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {rfpList.map((rfp, index) => (
                    <tr 
                      key={index}
                      className="hover:bg-muted/30 transition-colors"
                    >
                      <td className="font-medium">{rfp.client}</td>
                      <td>{rfp.title}</td>
                      <td>
                        <span className="px-2 py-1 rounded text-xs bg-muted text-muted-foreground">
                          {rfp.sector}
                        </span>
                      </td>
                      <td className="flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5 text-muted-foreground" />
                        {rfp.deadline}
                      </td>
                      <td>
                        <span className={`px-2 py-1 rounded text-xs font-medium ${getRelevanceStyle(rfp.relevanceLabel)}`}>
                          {rfp.relevanceLabel} ({rfp.relevance.toFixed(2)})
                        </span>
                      </td>
                      <td>
                        <Button 
                          variant={index === 0 ? "cta" : "outline"}
                          size="sm"
                          onClick={() => index === 0 && navigate("/summary")}
                          disabled={index !== 0}
                        >
                          <TrendingUp className="w-3.5 h-3.5 mr-1" />
                          Analyze
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Info Box */}
          <div className="bg-muted/50 border border-border rounded-md p-4 text-sm text-muted-foreground">
            <strong>Demo note:</strong> Click "Analyze" on the first row (State DISCOM — Distribution Division) to proceed through the prototype workflow.
          </div>
        </div>
      </main>

      <AppFooter />
    </div>
  );
};

export default withLiveMode(DemoDashboard, LiveDashboard);
