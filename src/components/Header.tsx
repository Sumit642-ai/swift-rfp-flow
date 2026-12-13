import { useState } from "react";
import { Lock, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { NavLink } from "@/components/NavLink";
import ModeToggle from "@/components/ModeToggle";
import Logo from "@/components/Logo";
import { LIVE_STEPS, stepIndex, unlockedStep, useAppMode, useCurrentWorkspace } from "@/live/store";

export const WORKFLOW_NAV = [
  { to: "/rfp-discovery", label: "Discovery" },
  { to: "/summary", label: "Summary" },
  { to: "/spec-match", label: "Spec-match" },
  { to: "/pricing", label: "Pricing" },
  { to: "/compliance", label: "Compliance" },
  { to: "/proposal", label: "Proposal" },
];

export const ACCOUNT_NAV = [
  { to: "/dashboard", label: "Bid desk" },
  { to: "/analytics", label: "Analytics" },
  { to: "/company-profile", label: "Company profile" },
];

const linkBase = "rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

const Header = () => {
  const [open, setOpen] = useState(false);
  const mode = useAppMode();
  const ws = useCurrentWorkspace();
  const reach = unlockedStep(ws);
  /** In Live mode, a step is locked until the one before it is done. */
  const lockedReason = (to: string): string | null => {
    if (mode !== "live") return null;
    const i = stepIndex(to);
    return i > reach ? `Finish ${LIVE_STEPS[reach].label} first` : null;
  };
  const locked = (label: string, reason: string, className: string, key: string) => (
    <span key={key} role="link" aria-disabled="true" title={reason} className={`${className} inline-flex items-center gap-1.5 cursor-not-allowed opacity-45`}>
      <Lock className="w-3 h-3" aria-hidden="true" />
      {label}
      <span className="sr-only"> (locked: {reason})</span>
    </span>
  );

  return (
    <header className="sticky top-0 z-40 h-14 border-b border-border bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80">
      <div className="h-full px-4 sm:px-6 flex items-center justify-between gap-3">
        <Logo to="/dashboard" />

        <nav aria-label="Main" className="hidden xl:flex items-center gap-0.5">
          {[...ACCOUNT_NAV.slice(0, 1), ...WORKFLOW_NAV, ...ACCOUNT_NAV.slice(1)].map((item) => {
            const reason = lockedReason(item.to);
            if (reason) return locked(item.label, reason, `${linkBase} text-muted-foreground`, item.to);
            return (
            <NavLink
              key={item.to}
              to={item.to}
              className={`${linkBase} text-muted-foreground hover:text-foreground hover:bg-muted`}
              activeClassName="!text-foreground bg-muted"
            >
              {item.label}
            </NavLink>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <ModeToggle />
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="xl:hidden" aria-label="Open menu">
                <Menu className="w-5 h-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[85vw] max-w-xs flex flex-col gap-6">
              <SheetHeader>
                <SheetTitle className="text-left">
                  <Logo to="/dashboard" />
                </SheetTitle>
              </SheetHeader>
              <nav aria-label="Mobile" className="flex flex-col gap-6" onClick={(e) => (e.target as HTMLElement).closest("a") && setOpen(false)}>
                <div>
                  <p className="px-3 mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Bid workflow</p>
                  <ol className="space-y-0.5">
                    {WORKFLOW_NAV.map((item, i) => {
                      const reason = lockedReason(item.to);
                      return (
                      <li key={item.to}>
                        {reason ? (
                          locked(`${i + 1}  ${item.label}`, reason, `${linkBase} flex px-3 py-2.5 text-base`, item.to)
                        ) : (
                        <NavLink to={item.to} className={`${linkBase} flex items-center gap-3 px-3 py-2.5 text-base hover:bg-muted`} activeClassName="bg-muted text-primary">
                          <span className="font-mono text-xs text-muted-foreground w-4">{i + 1}</span>
                          {item.label}
                        </NavLink>
                        )}
                      </li>
                      );
                    })}
                  </ol>
                </div>
                <div className="space-y-0.5 border-t border-border pt-4">
                  {ACCOUNT_NAV.map((item) => (
                    <NavLink key={item.to} to={item.to} className={`${linkBase} block px-3 py-2.5 text-base hover:bg-muted`} activeClassName="bg-muted text-primary">
                      {item.label}
                    </NavLink>
                  ))}
                </div>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
};

export default Header;
