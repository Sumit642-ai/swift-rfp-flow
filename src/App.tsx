import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { lazy, Suspense, type ReactNode } from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import Index from "./pages/Index";
const Login = lazy(() => import("./pages/Login"));
const SignUp = lazy(() => import("./pages/SignUp"));
const CompanyProfile = lazy(() => import("./pages/CompanyProfile"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const RFPDiscovery = lazy(() => import("./pages/RFPDiscovery"));
const Summary = lazy(() => import("./pages/Summary"));
const SpecMatch = lazy(() => import("./pages/SpecMatch"));
const Pricing = lazy(() => import("./pages/Pricing"));
const Compliance = lazy(() => import("./pages/Compliance"));
const Proposal = lazy(() => import("./pages/Proposal"));
const Analytics = lazy(() => import("./pages/Analytics"));
import NotFound from "./pages/NotFound";
import RouteMeta from "./components/RouteMeta";
import PageErrorBoundary from "./components/PageErrorBoundary";

const queryClient = new QueryClient();

/** Resets the error boundary whenever the route changes. */
const RouteBoundary = ({ children }: { children: ReactNode }) => {
  const { pathname } = useLocation();
  return <PageErrorBoundary key={pathname}>{children}</PageErrorBoundary>;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <RouteMeta />
        <RouteBoundary>
        <Suspense fallback={<div className="min-h-screen" aria-busy="true" />}>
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
        </Suspense>
        </RouteBoundary>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
