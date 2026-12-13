/**
 * Live-mode state, persisted in localStorage (single key, versioned).
 * Demo mode never reads or writes this.
 */
import { useSyncExternalStore } from "react";
import type {
  CompanyProfile,
  ComplianceResult,
  ProfileSummary,
  ProposalDraft,
  Relevance,
  ScrapedTender,
  SpecMatch,
  TenderAnalysis,
} from "../../shared/schemas";

export type AppMode = "demo" | "live";

export interface TenderRef {
  id: string;
  title: string;
  client: string;
  source: "isro" | "upload";
  deadline: string | null;
  filename?: string;
}

export interface PricingLine {
  qty: number;
  unit_cost: number;
}

export interface PricingState {
  /** Keyed by spec-match row index. */
  lines: Record<number, PricingLine>;
  extra_costs: number;
  margin_pct: number;
  risk_buffer_pct: number;
  known_l1: number | null;
  /** Set when the user accepts the price and moves on to compliance. */
  confirmed?: boolean;
}

export interface Workspace {
  tender: TenderRef;
  analyzedAt: string;
  pages: number;
  truncated: boolean;
  scanned: boolean;
  analysis: TenderAnalysis | null;
  specMatch: (SpecMatch & { generatedAt: string; catalogSize: number }) | null;
  compliance: (ComplianceResult & { generatedAt: string }) | null;
  pricing: PricingState | null;
  proposal: (ProposalDraft & { generatedAt: string }) | null;
}

export interface Outcome {
  tenderId: string;
  title: string;
  client: string;
  outcome: "won" | "lost";
  final_price: number | null;
  date: string;
}

export interface LiveState {
  mode: AppMode;
  profile: CompanyProfile | null;
  workspaces: Record<string, Workspace>;
  currentTenderId: string | null;
  scan: { tenders: ScrapedTender[]; scannedAt: string; relevance: Record<string, Relevance> } | null;
  outcomes: Outcome[];
  proposalsDrafted: string[];
}

const KEY = "rifto.live.v1";

const initial: LiveState = {
  mode: "demo",
  profile: null,
  workspaces: {},
  currentTenderId: null,
  scan: null,
  outcomes: [],
  proposalsDrafted: [],
};

function load(): LiveState {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...initial, ...JSON.parse(raw) } : initial;
  } catch {
    return initial;
  }
}

let state: LiveState = typeof window === "undefined" ? initial : load();
const listeners = new Set<() => void>();

export function getState(): LiveState {
  return state;
}

export function update(fn: (s: LiveState) => LiveState): void {
  state = fn(state);
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch (err) {
    console.warn("[rifto] could not persist state (storage full?)", err);
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Keep tabs in sync.
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      state = load();
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useLive<T>(selector: (s: LiveState) => T): T {
  return useSyncExternalStore(subscribe, () => selector(state));
}

// ---- convenience -----------------------------------------------------------

export const useAppMode = () => useLive((s) => s.mode);

// Selectors must return a stable reference: a fresh [] on every call makes useSyncExternalStore
// think the store changed each render, and React bails out with "Maximum update depth exceeded".
const NO_CATALOG: CompanyProfile["catalog"] = [];
export const useCatalog = () => useLive((s) => s.profile?.catalog ?? NO_CATALOG);
export const setAppMode = (mode: AppMode) => update((s) => ({ ...s, mode }));

export const useCurrentWorkspace = () => useLive((s) => (s.currentTenderId ? s.workspaces[s.currentTenderId] ?? null : null));

export function updateWorkspace(id: string, fn: (w: Workspace) => Workspace): void {
  update((s) => (s.workspaces[id] ? { ...s, workspaces: { ...s.workspaces, [id]: fn(s.workspaces[id]) } } : s));
}

export function profileSummary(p: CompanyProfile): ProfileSummary {
  const { catalog, catalog_filename, ...rest } = p;
  return rest;
}

export function isProfileReady(p: CompanyProfile | null): p is CompanyProfile {
  return !!p && p.company_name.trim().length > 0;
}

export function computeFinalBid(cost: number, marginPct: number, bufferPct: number): number {
  return cost * (1 + marginPct / 100 + bufferPct / 100);
}

/** Sum of priced lines + extra costs. */
export function estimatedCost(p: PricingState): number {
  return Object.values(p.lines).reduce((sum, l) => sum + (l.qty || 0) * (l.unit_cost || 0), 0) + (p.extra_costs || 0);
}

export const formatINR = (n: number) =>
  `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;

/** Whole days from today to an ISO date (negative if past). */
export function daysUntil(isoDate: string | null): number | null {
  if (!isoDate) return null;
  const d = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(d.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((d.getTime() - today.getTime()) / 86_400_000);
}

// ---------------------------------------------------------------------------
// Step order. Live mode is strictly sequential: a step opens only when the one
// before it is done for the current tender.
// ---------------------------------------------------------------------------

export const LIVE_STEPS = [
  { path: "/rfp-discovery", label: "Discovery", todo: "Pick a tender in Discovery and analyse it." },
  { path: "/summary", label: "Summary", todo: "Review the tender summary." },
  { path: "/spec-match", label: "Spec-match", todo: "Run spec-match against your catalog." },
  { path: "/pricing", label: "Pricing", todo: "Review the price and click Continue to compliance." },
  { path: "/compliance", label: "Compliance", todo: "Run the compliance check." },
  { path: "/proposal", label: "Proposal", todo: "" },
] as const;

/** Index of the furthest step the user may open for this workspace. */
export function unlockedStep(ws: Workspace | null | undefined): number {
  if (!ws?.analysis) return 0;
  if (!ws.specMatch) return 2;
  if (!ws.pricing?.confirmed) return 3;
  if (!ws.compliance) return 4;
  return 5;
}

export function stepIndex(pathname: string): number {
  return LIVE_STEPS.findIndex((s) => s.path === pathname.replace(/\/+$/, ""));
}
