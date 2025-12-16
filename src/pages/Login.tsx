import { useNavigate } from "react-router-dom";
import { Building2, Shield, Zap, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import PrototypeBanner from "@/components/PrototypeBanner";

const Login = () => {
  const navigate = useNavigate();

  const kpis = [
    { label: "Active RFPs", value: "5", icon: Building2 },
    { label: "Deadlines this week", value: "3", icon: Clock },
    { label: "Avg response time", value: "48 hrs", subtitle: "(mock)", icon: Zap },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <PrototypeBanner />
      
      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-5xl grid md:grid-cols-2 gap-12 items-center animate-fade-in">
          {/* Login Panel */}
          <div className="section-card max-w-md mx-auto w-full">
            <div className="mb-8">
              <h1 className="text-3xl font-bold mb-2">RIFTO</h1>
              <p className="text-muted-foreground text-sm">
                RFP Automation — Prototype (mock)
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">
                  Company ID
                </label>
                <Input 
                  placeholder="ACME_CORP" 
                  className="bg-background"
                  disabled
                />
              </div>

              <div className="flex flex-col gap-3 pt-2">
                <Button variant="outline" disabled className="w-full">
                  <Shield className="w-4 h-4 mr-2" />
                  SSO Login
                </Button>
                <Button 
                  variant="cta" 
                  className="w-full"
                  onClick={() => navigate("/dashboard")}
                >
                  Continue as Demo
                </Button>
              </div>
            </div>

            <p className="text-xs text-muted-foreground mt-6 pt-4 border-t border-border">
              Demo mode uses hard-coded mock data. All "AI" outputs are mock.
            </p>
          </div>

          {/* KPI Tiles */}
          <div className="space-y-4">
            <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wide mb-4">
              Dashboard Preview
            </h2>
            <div className="grid gap-4">
              {kpis.map((kpi, index) => (
                <div 
                  key={kpi.label}
                  className="kpi-card flex items-center gap-4 animate-fade-in"
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <div className="w-12 h-12 rounded-lg bg-muted flex items-center justify-center">
                    <kpi.icon className="w-5 h-5 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="text-2xl font-semibold">{kpi.value}</p>
                    <p className="text-sm text-muted-foreground">
                      {kpi.label}
                      {kpi.subtitle && <span className="ml-1">{kpi.subtitle}</span>}
                    </p>
                  </div>
                </div>
              ))}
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

export default Login;
