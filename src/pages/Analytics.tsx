import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Cell, Legend } from "recharts";
import PrototypeBanner from "@/components/PrototypeBanner";
import Header from "@/components/Header";
import { analyticsData } from "@/data/mockData";

const Analytics = () => {
  const responseTimeData = [
    { name: "Manual", value: analyticsData.responseTime.manual, label: analyticsData.responseTime.manualLabel },
    { name: "RIFTO", value: analyticsData.responseTime.rifto, label: analyticsData.responseTime.riftoLabel },
  ];

  const timeAllocationData = [
    { name: "Manual", lowValue: analyticsData.timeAllocation.manual.lowValue, highValue: analyticsData.timeAllocation.manual.highValue },
    { name: "RIFTO", lowValue: analyticsData.timeAllocation.rifto.lowValue, highValue: analyticsData.timeAllocation.rifto.highValue },
  ];

  const winRateData = analyticsData.winRate;

  const roiData = [
    { metric: "Avg RFPs/year", value: analyticsData.roi.avgRfpsYear.toString() },
    { metric: "Team hours per RFP (manual)", value: analyticsData.roi.teamHoursManual.toString() },
    { metric: "Team hours per RFP (RIFTO)", value: analyticsData.roi.teamHoursRifto.toString() },
    { metric: "Hourly blended cost", value: `₹${analyticsData.roi.hourlyBlendedCost.toLocaleString()}` },
    { metric: "Annual saving (mock)", value: analyticsData.roi.annualSaving },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <PrototypeBanner />
      <Header />
      
      <main className="flex-1 p-6 animate-fade-in">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Page Header */}
          <div>
            <h1 className="text-2xl font-semibold">Analytics & ROI</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Performance metrics and return on investment analysis
            </p>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            {/* Charts Column */}
            <div className="space-y-6">
              {/* Response Time Chart */}
              <div className="section-card">
                <h2 className="font-semibold mb-4">Avg Response Time (hours)</h2>
                <div className="h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={responseTimeData} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis type="number" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                      <YAxis dataKey="name" type="category" stroke="hsl(var(--muted-foreground))" fontSize={12} width={60} />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: "hsl(var(--card))", 
                          border: "1px solid hsl(var(--border))",
                          borderRadius: "6px",
                          fontSize: "12px"
                        }}
                        formatter={(value: number, name: string, props: any) => [
                          `${value} hrs (${props.payload.label})`,
                          "Time"
                        ]}
                      />
                      <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                        {responseTimeData.map((entry, index) => (
                          <Cell 
                            key={`cell-${index}`} 
                            fill={index === 0 ? "hsl(var(--muted-foreground))" : "hsl(var(--primary))"} 
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <p className="text-xs text-muted-foreground mt-2 text-center">
                  ~{analyticsData.responseTime.reduction} typical reduction (mock)
                </p>
              </div>

              {/* Time Allocation Chart */}
              <div className="section-card">
                <h2 className="font-semibold mb-4">Time Allocation</h2>
                <div className="h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={timeAllocationData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                      <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: "hsl(var(--card))", 
                          border: "1px solid hsl(var(--border))",
                          borderRadius: "6px",
                          fontSize: "12px"
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: "12px" }} />
                      <Bar dataKey="lowValue" name="Low-value tasks" stackId="a" fill="hsl(var(--muted-foreground))" radius={[0, 0, 0, 0]} />
                      <Bar dataKey="highValue" name="High-value tasks" stackId="a" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <p className="text-xs text-muted-foreground mt-2 text-center">
                  Manual: 80% low-value → RIFTO: 80% high-value
                </p>
              </div>

              {/* Win Rate Chart */}
              <div className="section-card">
                <h2 className="font-semibold mb-4">Win Rate Trend</h2>
                <div className="h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={winRateData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                      <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} domain={[0, 50]} />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: "hsl(var(--card))", 
                          border: "1px solid hsl(var(--border))",
                          borderRadius: "6px",
                          fontSize: "12px"
                        }}
                        formatter={(value: number) => [`${value}%`, "Win Rate"]}
                      />
                      <Line 
                        type="monotone" 
                        dataKey="rate" 
                        stroke="hsl(var(--primary))" 
                        strokeWidth={2}
                        dot={{ fill: "hsl(var(--primary))", strokeWidth: 2 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                <p className="text-xs text-muted-foreground mt-2 text-center">
                  +12% uplift over 6 months (mock)
                </p>
              </div>
            </div>

            {/* ROI Table Column */}
            <div className="section-card h-fit">
              <h2 className="font-semibold mb-4">ROI Summary</h2>
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Metric</th>
                      <th className="text-right">Value</th>
                    </tr>
                  </thead>
                  <tbody>
                    {roiData.map((row, index) => (
                      <tr key={index} className={index === roiData.length - 1 ? "bg-primary/5 font-semibold" : ""}>
                        <td>{row.metric}</td>
                        <td className="text-right font-mono">{row.value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-6 p-4 bg-muted/50 border border-border rounded-lg">
                <p className="text-xs text-muted-foreground">
                  <strong>Assumptions listed in docs.</strong> All figures are simulations for demo only.
                </p>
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

export default Analytics;
