import { useEffect } from "react";
import { useLocation } from "react-router-dom";

/** Title + meta description per route (this is a single-page app, so we set them on navigation). */
const META: Record<string, { title: string; description: string }> = {
  "/": {
    title: "Rifto — Read every government tender. Bid on the right ones.",
    description:
      "Rifto scans government procurement portals, reads the full tender PDF, matches it to your SKU catalog, prices the bid and checks your compliance documents before the deadline.",
  },
  "/login": { title: "Sign in · Rifto", description: "Sign in to your Rifto bid desk." },
  "/signup": { title: "Create an account · Rifto", description: "Create a Rifto account and set up your company profile for government tenders." },
  "/company-profile": {
    title: "Company profile · Rifto",
    description: "Your sectors, keywords, SKU catalog and compliance documents. Rifto uses them to score and check every tender.",
  },
  "/dashboard": { title: "Bid desk · Rifto", description: "Recently analysed government tenders and where each bid stands." },
  "/rfp-discovery": {
    title: "Discover tenders · Rifto",
    description: "Scan public procurement portals, score each tender against your company profile, or upload a tender PDF.",
  },
  "/summary": { title: "Tender summary · Rifto", description: "Scope, specs, quantities, EMD, deadlines, documents and disqualification clauses extracted from the tender." },
  "/spec-match": { title: "Spec-match · Rifto", description: "Each technical requirement matched against your SKU catalog, with gaps called out." },
  "/pricing": { title: "Pricing · Rifto", description: "Build the bid from matched SKUs, set margin and risk buffer, and compare against a known L1." },
  "/compliance": { title: "Compliance check · Rifto", description: "Required documents and eligibility criteria checked against what your company holds, with a risk level." },
  "/proposal": { title: "Proposal draft · Rifto", description: "Edit the drafted bid proposal, download it as a PDF and record the outcome." },
  "/analytics": { title: "Analytics · Rifto", description: "Tenders analysed, bids drafted, wins and losses from your real usage." },
};

const NOT_FOUND = { title: "Page not found · Rifto", description: "This page doesn't exist." };

function setDescription(content: string) {
  let tag = document.querySelector<HTMLMetaElement>('meta[name="description"]');
  if (!tag) {
    tag = document.createElement("meta");
    tag.name = "description";
    document.head.appendChild(tag);
  }
  tag.content = content;
}

const RouteMeta = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    const meta = META[pathname.replace(/\/+$/, "") || "/"] ?? NOT_FOUND;
    document.title = meta.title;
    setDescription(meta.description);
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

export default RouteMeta;
