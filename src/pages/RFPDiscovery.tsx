import { useState } from "react";
import { Upload, RefreshCw, Search, ExternalLink } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import Header from "@/components/Header";
import { withLiveMode } from "@/live/ui";
import LiveDiscovery from "@/live/pages/LiveDiscovery";

interface RFPData {
  id: string;
  client: string;
  title: string;
  sector: string;
  deadline: string;
  relevance_score: number;
  relevance_label: "High" | "Medium" | "Low";
}

const DemoRFPDiscovery = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [rfpData, setRfpData] = useState<RFPData[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const handleScanPortals = async () => {
    setIsLoading(true);
    
    try {
      const response = await fetch("http://localhost:8000/api/scan-portals");
      
      if (!response.ok) {
        throw new Error("Failed to fetch RFP data");
      }
      
      const data: RFPData[] = await response.json();
      setRfpData(data);
      
      toast({
        title: "Scan Complete",
        description: `Found ${data.length} RFP opportunities`,
      });
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Scan Failed",
        description: error instanceof Error ? error.message : "Unable to connect to the scraping service",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleUploadRFP = () => {
    toast({
      title: "Upload works in Live mode",
      description: "Switch to Live in the header, then upload a tender PDF to have it read and analysed.",
    });
  };

  const handleAnalyze = async (rfp: RFPData) => {
    toast({
      title: "Analyzing RFP",
      description: `Analyzing: ${rfp.title}`,
    });

    try {
      const response = await fetch("/api/rfp/analyze-data", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: rfp.title,
          client: rfp.client,
          sector: rfp.sector,
          deadline: rfp.deadline,
          value: "TBD",
          description: `RFP from ${rfp.client} in ${rfp.sector} sector with deadline ${rfp.deadline}`,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
          errorData.detail?.error || errorData.detail || `Analysis failed: ${response.statusText}`
        );
      }

      const analysisResult = await response.json();

      // Navigate to Summary tab with the analysis results
      navigate("/summary", {
        state: {
          rfp,
          analysis: analysisResult,
          timestamp: new Date().toISOString(),
        },
      });

      toast({
        title: "Analysis Complete",
        description: "Summary tab opened with analysis results",
      });
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Analysis Failed",
        description: error instanceof Error ? error.message : "Failed to analyze RFP",
      });
    }
  };

  const getRelevanceBadgeColor = (label: string, score: number) => {
    if (label === "High") {
      return "bg-green-100 text-green-800 border-green-200";
    } else if (label === "Medium") {
      return "bg-yellow-100 text-yellow-800 border-yellow-200";
    } else {
      return "bg-gray-100 text-gray-600 border-gray-200";
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="container mx-auto py-6 sm:py-8 max-w-7xl min-w-0">
        {/* Page Header */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4 mb-6">
            <div>
              <h1 className="text-3xl font-bold tracking-tight mb-2">
                Discover tenders
              </h1>
              <p className="text-muted-foreground">
                Upload new RFPs or scan public procurement portals
              </p>
            </div>
            
            <div className="flex flex-wrap gap-3">
              <Button 
                variant="outline" 
                onClick={handleUploadRFP}
                className="gap-2"
              >
                <Upload className="w-4 h-4" />
                Upload RFP
              </Button>
              <Button 
                onClick={handleScanPortals}
                disabled={isLoading}
                className="gap-2"
              >
                {isLoading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Scanning...
                  </>
                ) : (
                  <>
                    <Search className="w-4 h-4" />
                    Scan public portals
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>

        {/* RFP Table Card */}
        <Card className="border-gray-200 shadow-sm">
          <CardHeader className="border-b bg-gray-50/50">
            <CardTitle className="text-lg font-semibold">
              Discovered Opportunities
            </CardTitle>
            <CardDescription>
              {rfpData.length > 0 
                ? `${rfpData.length} RFP opportunities found` 
                : "Click 'Scan public portals' to discover new opportunities"}
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {rfpData.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mb-4">
                  <Search className="w-8 h-8 text-gray-400" />
                </div>
                <h3 className="text-lg font-semibold mb-2">No RFPs discovered yet</h3>
                <p className="text-sm text-muted-foreground mb-6 max-w-md">
                  Start scanning public procurement portals to discover relevant RFP opportunities
                </p>
                <Button onClick={handleScanPortals} disabled={isLoading}>
                  <Search className="w-4 h-4 mr-2" />
                  Start Scanning
                </Button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b bg-gray-50/50">
                      <th className="text-left py-4 px-6 font-semibold text-sm text-gray-700">
                        Client
                      </th>
                      <th className="text-left py-4 px-6 font-semibold text-sm text-gray-700">
                        Title
                      </th>
                      <th className="text-left py-4 px-6 font-semibold text-sm text-gray-700">
                        Sector
                      </th>
                      <th className="text-left py-4 px-6 font-semibold text-sm text-gray-700">
                        Deadline
                      </th>
                      <th className="text-left py-4 px-6 font-semibold text-sm text-gray-700">
                        Relevance
                      </th>
                      <th className="text-left py-4 px-6 font-semibold text-sm text-gray-700">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {rfpData.map((rfp, index) => (
                      <tr 
                        key={rfp.id} 
                        className={`border-b hover:bg-gray-50/50 transition-colors ${
                          index % 2 === 0 ? 'bg-white' : 'bg-gray-50/30'
                        }`}
                      >
                        <td className="py-4 px-6">
                          <div className="font-medium text-sm">{rfp.client}</div>
                        </td>
                        <td className="py-4 px-6">
                          <div className="font-medium text-sm max-w-md">
                            {rfp.title}
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          <Badge 
                            variant="outline" 
                            className="bg-gray-100 text-gray-700 border-gray-200 font-normal"
                          >
                            {rfp.sector}
                          </Badge>
                        </td>
                        <td className="py-4 px-6">
                          <div className="text-sm text-gray-600">
                            {formatDate(rfp.deadline)}
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          <Badge 
                            variant="outline"
                            className={`font-medium ${getRelevanceBadgeColor(
                              rfp.relevance_label, 
                              rfp.relevance_score
                            )}`}
                          >
                            {rfp.relevance_label} ({rfp.relevance_score.toFixed(2)})
                          </Badge>
                        </td>
                        <td className="py-4 px-6">
                          <Button
                            size="sm"
                            onClick={() => handleAnalyze(rfp)}
                            className="gap-2 font-medium"
                            style={{ 
                              backgroundColor: '#EAB308',
                              color: '#000',
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.backgroundColor = '#CA8A04';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.backgroundColor = '#EAB308';
                            }}
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            Analyze
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Summary Stats */}
        {rfpData.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
            <Card className="border-gray-200">
              <CardContent className="pt-6">
                <div className="text-2xl font-bold text-green-600">
                  {rfpData.filter(r => r.relevance_label === "High").length}
                </div>
                <p className="text-sm text-muted-foreground">High Relevance</p>
              </CardContent>
            </Card>
            <Card className="border-gray-200">
              <CardContent className="pt-6">
                <div className="text-2xl font-bold text-yellow-600">
                  {rfpData.filter(r => r.relevance_label === "Medium").length}
                </div>
                <p className="text-sm text-muted-foreground">Medium Relevance</p>
              </CardContent>
            </Card>
            <Card className="border-gray-200">
              <CardContent className="pt-6">
                <div className="text-2xl font-bold text-gray-600">
                  {rfpData.filter(r => r.relevance_label === "Low").length}
                </div>
                <p className="text-sm text-muted-foreground">Low Relevance</p>
              </CardContent>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
};

export default withLiveMode(DemoRFPDiscovery, LiveDiscovery);
