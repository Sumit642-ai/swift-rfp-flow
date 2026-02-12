import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import Login from "./pages/Login";
import SignUp from "./pages/SignUp";
import CompanyProfile from "./pages/CompanyProfile";
import Dashboard from "./pages/Dashboard";
import RFPDiscovery from "./pages/RFPDiscovery";
import Summary from "./pages/Summary";
import SpecMatch from "./pages/SpecMatch";
import Pricing from "./pages/Pricing";
import Compliance from "./pages/Compliance";
import Proposal from "./pages/Proposal";
import Analytics from "./pages/Analytics";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<SignUp />} />
          <Route path="/company-profile" element={<CompanyProfile />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/rfp-discovery" element={<RFPDiscovery />} />
          <Route path="/summary" element={<Summary />} />
          <Route path="/spec-match" element={<SpecMatch />} />
          <Route path="/pricing" element={<Pricing />} />
          <Route path="/compliance" element={<Compliance />} />
          <Route path="/proposal" element={<Proposal />} />
          <Route path="/analytics" element={<Analytics />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
