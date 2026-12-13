import { Link } from "react-router-dom";
import { useAppMode } from "@/live/store";
import { cn } from "@/lib/utils";

const LINKS = [
  { to: "/", label: "Home" },
  { to: "/rfp-discovery", label: "Discover tenders" },
  { to: "/company-profile", label: "Company profile" },
  { to: "/analytics", label: "Analytics" },
];

const AppFooter = ({ tone = "default" }: { tone?: "default" | "dark" }) => {
  const mode = useAppMode();
  const dark = tone === "dark";
  return (
    <footer className={cn("border-t px-4 sm:px-6 py-6 text-xs", dark ? "border-ink-600 text-paper/60" : "border-border text-muted-foreground")}>
      <div className="max-w-7xl mx-auto flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2">
          {LINKS.map((l) => (
            <Link key={l.to} to={l.to} className={cn("hover:underline underline-offset-4", dark ? "hover:text-paper" : "hover:text-foreground")}>
              {l.label}
            </Link>
          ))}
          <a href="/sample-sku-catalog.csv" download className={cn("hover:underline underline-offset-4", dark ? "hover:text-paper" : "hover:text-foreground")}>
            Sample SKU catalog (CSV)
          </a>
        </nav>
        <p className="md:text-right">© {new Date().getFullYear()} Rifto</p>
      </div>
      <p className="max-w-7xl mx-auto mt-4">
        MVP: live scraping, AI relevance scoring, document analysis, spec-match and compliance. L1 prediction coming next.
        {mode === "demo" && !dark && <span className="block mt-1">Demo mode: screens show sample data. Switch to Live in the header.</span>}
      </p>
    </footer>
  );
};

export default AppFooter;
