import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

/** The Rifto mark: a tender sheet with a cobalt folded corner. */
export const LogoMark = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 64 64" aria-hidden="true" className={cn("w-7 h-7 flex-shrink-0", className)}>
    <rect width="64" height="64" rx="14" fill="#0B0F17" />
    <path d="M18 10h20l10 10v34H18z" fill="#F4F6FA" />
    <path d="M38 10v10h10z" fill="#2747E8" />
    <path d="M24 30h18M24 37h18M24 44h11" stroke="#0B0F17" strokeWidth="3" strokeLinecap="round" />
  </svg>
);

const Logo = ({ to = "/", tone = "dark", className }: { to?: string; tone?: "dark" | "light"; className?: string }) => (
  <Link
    to={to}
    aria-label="Rifto home"
    className={cn(
      "inline-flex items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
      className,
    )}
  >
    <LogoMark />
    <span className={cn("font-display text-xl font-bold tracking-tight", tone === "light" ? "text-paper" : "text-foreground")} style={{ fontVariationSettings: '"opsz" 36' }}>
      Rifto
    </span>
  </Link>
);

export default Logo;
