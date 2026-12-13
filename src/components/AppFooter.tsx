import { useAppMode } from "@/live/store";

const AppFooter = () => {
  const mode = useAppMode();
  return (
    <footer className="p-4 text-center text-xs text-muted-foreground border-t border-border">
      MVP: live scraping, AI relevance scoring, document analysis, spec-match and compliance. L1 prediction coming next.
      {mode === "demo" && <span className="block mt-1">Demo mode: screens show sample data. Switch to Live in the header.</span>}
    </footer>
  );
};

export default AppFooter;
