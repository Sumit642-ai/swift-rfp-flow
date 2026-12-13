/**
 * The landing page's single subject: a real ISRO tender (SAC/CPUR/SA202600165401),
 * on a desk, in three depth planes, lit by one key light from the top-left.
 * Every shadow falls down-right. `step` adds layers as the visitor scrolls:
 *   -1 hero · 0 found · 1 read · 2 matched · 3 priced · 4 checked · 5 drafted
 *
 * All sizes inside the stack use container units (cqw) so the sheet scales as one object.
 */
import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useCountUp } from "./motion";

// Real rows from the ISRO e-procurement listing (scanned Dec 2026).
const LISTING = [
  ["SA202600165401", "SAC", "Space qualified DC wires", "08-Jan-2027"],
  ["SA202600187801", "SAC", "Coaxial Savers SMA and Super SMA", "08-Jan-2027"],
  ["IS202600122701", "URSC", "Active components for CBSP card in IAP", "08-Jan-2027"],
  ["IS202600136001", "URSC", "IEPE Based Accelerometers", "07-Jan-2027"],
  ["IS202600139001", "URSC", "1666 Clamp Band along with accessories", "04-Jan-2027"],
  ["TR202600030801", "ISTRAC", "Ext.C-Band Frequency Converters for Skylinks", "11-Jan-2027"],
  ["SA202600246601", "SAC", "Dual-Resolution 3D TOF Solid-state LiDAR", "08-Jan-2027"],
];

// The tender's four line items, and how the sample catalog (public/sample-sku-catalog.csv) lines up.
const ITEMS = [
  { n: 1, text: "WIRE: FM GRADE 26 AWG TP DC WIRE", qty: "7500–9999 m", sku: "WR-PT26-TP-WH", state: "partial", note: "confirm FM grade" },
  { n: 2, text: "WIRE: FM GRADE 26 AWG 3 CORE DC WIRE", qty: "250–499 m", sku: "WR-PT26-3C-WH", state: "partial", note: "confirm FM grade" },
  { n: 3, text: "WIRE: FM GRADE 26 AWG O (ORDINARY): RED", qty: "2500–4999 m", sku: "WR-PT26-RD", state: "matched", note: "red, 26 AWG" },
  { n: 4, text: "WIRE: FM GRADE 26 AWG O (ORDINARY): KHAKI", qty: "2500–4999 m", sku: null, state: "missing", note: "no khaki in catalog" },
] as const;

// 7500 m × ₹68 + 250 m × ₹96 + 2500 m × ₹29, then × (1 + 12% margin + 3% buffer)
const COST = 7500 * 68 + 250 * 96 + 2500 * 29;
const BID = Math.round(COST * 1.15);

const CLOSES_AT = new Date("2027-01-08T15:30:00+05:30");

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

function daysLeft(): string {
  const days = Math.ceil((CLOSES_AT.getTime() - Date.now()) / 86_400_000);
  if (days < 0) return "Closed 08 Jan 2027";
  if (days === 0) return "Closes today";
  return `Closes in ${days} day${days === 1 ? "" : "s"}`;
}

/** Paper lit from the top-left: bright corner, cooler falloff, shadow cast down-right. */
const paper = (tone: "front" | "back" | "deep"): CSSProperties => ({
  background:
    tone === "front"
      ? "linear-gradient(135deg, #FFFFFF 0%, #F3F5FA 38%, #DDE3EE 100%)"
      : tone === "back"
        ? "linear-gradient(135deg, #E9EDF5 0%, #CCD4E2 55%, #AEB8CA 100%)"
        : "linear-gradient(135deg, #C9D1DF 0%, #A3AEC3 60%, #828EA6 100%)",
  boxShadow:
    tone === "front"
      ? "inset 1px 1px 0 rgba(255,255,255,.95), 2cqw 3.5cqw 5cqw -1cqw rgba(0,0,0,.55), 0.6cqw 1cqw 1.4cqw rgba(0,0,0,.35)"
      : "inset 1px 1px 0 rgba(255,255,255,.6), 1.6cqw 2.6cqw 4cqw -1cqw rgba(0,0,0,.6)",
});

function Mark({ on, delay, children }: { on: boolean; delay: number; children: ReactNode }) {
  return (
    <span
      className="bg-no-repeat motion-safe:transition-[background-size] motion-safe:duration-700 motion-safe:ease-out"
      style={{
        backgroundImage: "linear-gradient(transparent 55%, rgba(92,120,255,.28) 55%)",
        backgroundSize: on ? "100% 100%" : "0% 100%",
        transitionDelay: on ? `${delay}ms` : "0ms",
      }}
    >
      {children}
    </span>
  );
}

const show = (on: boolean, extra = "") =>
  cn("motion-safe:transition-all motion-safe:duration-700 motion-safe:ease-out", on ? "opacity-100" : "opacity-0 pointer-events-none", extra);

export default function TenderScene({ step, reduced }: { step: number; reduced: boolean }) {
  const price = useCountUp(BID, step >= 3, reduced);
  const read = step >= 1;
  const matched = step >= 2;

  return (
    <div
      className="relative h-full w-full overflow-hidden bg-ink"
      style={{
        // Key light, top-left. Everything below is lit by this one source.
        backgroundImage:
          "radial-gradient(120% 90% at 8% -10%, rgba(120,146,255,.26) 0%, rgba(60,80,170,.10) 35%, transparent 62%), radial-gradient(60% 50% at 100% 100%, rgba(0,0,0,.55), transparent 70%)",
      }}
      aria-hidden="true"
    >
      {/* FAR: the portal listing the tender came from */}
      <div
        className="absolute left-[6%] right-[-20%] top-[9%] font-mono text-[clamp(9px,1.05vw,13px)] leading-[2.1] select-none"
        style={{ transform: "translate3d(0, calc(var(--p, 0) * -60px), 0) rotate(-2deg)", filter: "blur(0.6px)" }}
      >
        <p className="text-paper/25 tracking-widest uppercase text-[0.85em] mb-2">eproc.isro.gov.in · open tenders</p>
        {LISTING.map(([id, centre, title, date], i) => {
          const hit = i === 0 && step >= 0;
          return (
            <div
              key={id}
              className={cn(
                "whitespace-nowrap motion-safe:transition-colors motion-safe:duration-500",
                hit ? "text-paper/90" : step >= 1 ? "text-paper/[.07]" : "text-paper/[.16]",
              )}
            >
              <span className={cn("inline-block w-1 h-[1em] mr-3 align-middle", hit ? "bg-cobalt-light" : "bg-transparent")} />
              {id} &nbsp; {centre.padEnd(6, " ")} &nbsp; {title} &nbsp; {date}
            </div>
          );
        })}
      </div>

      {/* The desk the stack stands on */}
      <div
        className="absolute inset-x-0 bottom-0 h-[34%]"
        style={{
          background: "linear-gradient(180deg, rgba(255,255,255,.035) 0%, rgba(0,0,0,.0) 1px, rgba(0,0,0,.25) 40%, rgba(0,0,0,.55) 100%)",
          borderTop: "1px solid rgba(160,180,255,.10)",
        }}
      />

      {/* MIDDLE + CLOSE: the stack */}
      <div
        className="absolute left-1/2 top-[54%] w-[min(80%,500px)] aspect-[3/4] [container-type:inline-size]"
        style={{ transform: `translate(-50%, -50%) translate3d(0, calc(var(--p, 0) * -24px), 0) scale(${step < 0 ? 1 : 0.97})`, transition: reduced ? undefined : "transform 700ms ease-out" }}
      >
        {/* contact shadow on the desk, pushed right by the key light */}
        <div
          className="absolute left-[10%] right-[-12%] bottom-[-5cqw] h-[10cqw] rounded-[50%]"
          style={{ background: "radial-gradient(closest-side, rgba(0,0,0,.75), transparent)", filter: "blur(2cqw)" }}
        />

        {/* deepest sheet */}
        <div className="absolute inset-0 rounded-[1cqw]" style={{ ...paper("deep"), transform: "translate(5cqw, 3.5cqw) rotate(4deg)" }} />

        {/* proposal sheet: hidden behind, slides out at step 5 */}
        <div
          className="absolute inset-0 rounded-[1cqw] p-[7cqw] motion-safe:transition-transform motion-safe:duration-1000 motion-safe:ease-[cubic-bezier(.2,.8,.2,1)]"
          style={{
            ...paper(step >= 5 ? "front" : "back"),
            transform: step >= 5 ? "translate(-30cqw, -9cqw) rotate(-7deg)" : "translate(-3cqw, 2cqw) rotate(-3.5deg)",
          }}
        >
          <div className={show(step >= 5)}>
            <p className="font-mono text-[2.2cqw] tracking-[.2em] text-ink/50 uppercase">Bid proposal</p>
            <p className="font-display font-bold text-[4.6cqw] leading-tight text-ink mt-[1.5cqw]">Shakti Power Systems Pvt Ltd</p>
            <p className="text-[2.4cqw] text-ink/60 mt-[0.8cqw]">to Space Applications Centre, Ahmedabad</p>
            {["Executive summary", "Technical response", "Pricing sheet", "Compliance annexure"].map((h) => (
              <div key={h} className="mt-[3.5cqw]">
                <p className="text-[2.5cqw] font-semibold text-ink">{h}</p>
                <div className="mt-[1cqw] space-y-[1cqw]">
                  <div className="h-[0.9cqw] rounded bg-ink/15 w-full" />
                  <div className="h-[0.9cqw] rounded bg-ink/15 w-[86%]" />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* FRONT: the tender, page 1 */}
        <div className="absolute inset-0 rounded-[1cqw] text-ink" style={paper("front")}>
          {/* filing tab: live countdown to the real deadline */}
          <div
            className={cn(
              "absolute -top-[4.4cqw] right-[7cqw] rounded-t-[1cqw] px-[2.4cqw] py-[1cqw] font-mono text-[2.3cqw] font-semibold motion-safe:transition-colors",
              step >= 0 ? "bg-cobalt text-white" : "bg-[#DDE3EE] text-ink/70",
            )}
            style={{ boxShadow: "0.6cqw 0 1cqw rgba(0,0,0,.25)" }}
          >
            {daysLeft()}
          </div>

          <div className="h-full grid grid-cols-[1fr_31%]">
            {/* page body */}
            <div className="p-[6cqw] pr-[3cqw] min-w-0">
              <p className="font-mono text-[1.9cqw] tracking-[.18em] text-ink/55 uppercase leading-snug">
                Government of India · Department of Space
                <br />
                Space Applications Centre (SAC), Ahmedabad
              </p>
              <p className="font-display font-extrabold text-[5.6cqw] leading-[1.02] mt-[3cqw]" style={{ fontVariationSettings: '"opsz" 96' }}>
                Tender for Space qualified DC&nbsp;wires
              </p>
              <div className="mt-[3cqw] space-y-[1.1cqw] text-[2.25cqw] leading-snug text-ink/80">
                <p className="font-mono">
                  <Mark on={read} delay={0}>Tender No.: SAC/CPUR/SA202600165401</Mark>
                </p>
                <p>
                  Bid submission due: <Mark on={read} delay={180}><b>08-01-2027 15:30</b></Mark>
                </p>
                <p>
                  Evaluation: <Mark on={read} delay={360}>item-wise lowest offer</Mark>
                </p>
                <p>
                  <Mark on={read} delay={540}>Only Class I &amp; Class II Local Suppliers are eligible</Mark> (Make in India Order 2017, rev. 19.07.2024)
                </p>
              </div>

              <div className="mt-[3.5cqw] border-t border-ink/15 pt-[2cqw]">
                <p className="font-mono text-[1.8cqw] tracking-[.15em] text-ink/50 uppercase mb-[1.2cqw]">Items</p>
                <ol className="space-y-[1.6cqw]">
                  {ITEMS.map((it, i) => (
                    <li key={it.n} className="grid grid-cols-[3cqw_1fr] text-[2.2cqw] leading-snug">
                      <span className="font-mono text-ink/45">{it.n}</span>
                      <span>
                        <Mark on={read} delay={720 + i * 140}>{it.text}</Mark>
                        <span className="block font-mono text-[1.9cqw] text-ink/50">{it.qty}</span>
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>

            {/* margin: Rifto's notes, in cobalt pen. Only Rifto writes your SKUs next to their lines. */}
            <div className="relative border-l border-dashed border-ink/15 pt-[49cqw] pr-[3cqw] pl-[2.2cqw]">
              <div className="space-y-[1.6cqw]">
                {ITEMS.map((it, i) => (
                  <div
                    key={it.n}
                    className={show(matched)}
                    style={{ transitionDelay: matched ? `${i * 160}ms` : "0ms", transform: matched ? "none" : "translateX(2cqw)" }}
                  >
                    <p
                      className={cn(
                        "font-mono font-semibold text-[2cqw] leading-tight",
                        it.state === "missing" ? "text-[#C2341F]" : "text-cobalt",
                      )}
                    >
                      ← {it.sku ?? "no SKU"}
                    </p>
                    <p className="text-[1.8cqw] leading-tight text-ink/55">
                      {it.state === "matched" ? "match" : it.state === "partial" ? "partial" : "gap"} · {it.note}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* price stamp, inked onto the page */}
          <div
            className={cn(
              "absolute left-[8cqw] bottom-[7cqw] origin-center rounded-[1cqw] border-[0.6cqw] border-double border-cobalt px-[2.6cqw] py-[1.4cqw] text-cobalt mix-blend-multiply",
              show(step >= 3),
            )}
            style={{ transform: step >= 3 ? "rotate(-7deg) scale(1)" : "rotate(-7deg) scale(1.35)" }}
          >
            <p className="font-mono text-[1.8cqw] tracking-[.2em] uppercase">Bid price</p>
            <p className="font-display font-black text-[6cqw] leading-none tabular-nums">{inr(price)}</p>
            <p className="font-mono text-[1.6cqw] mt-[0.6cqw] opacity-80">cost {inr(COST)} × 1.15 · L1: needs award history</p>
          </div>

          <p className="absolute bottom-[2.5cqw] right-[4cqw] font-mono text-[1.7cqw] text-ink/40">Page 1 of 27</p>
        </div>

        {/* compliance slip, laid on top of the page */}
        <div
          className={cn("absolute -right-[4cqw] bottom-[22cqw] w-[44cqw] rounded-[1cqw] p-[2.6cqw] text-ink", show(step >= 4))}
          style={{ ...paper("front"), transform: step >= 4 ? "rotate(3deg)" : "rotate(3deg) translateY(4cqw)" }}
        >
          <p className="font-mono text-[1.8cqw] tracking-[.18em] uppercase text-ink/50">Compliance</p>
          <ul className="mt-[1.2cqw] space-y-[0.7cqw] text-[2.1cqw]">
            <li><span className="text-[#1E8E4F] font-bold">✓</span> GST · PAN · Udyam</li>
            <li><span className="text-[#1E8E4F] font-bold">✓</span> EMD capability</li>
            <li><span className="text-[#A86B00] font-bold">?</span> Class-I local content declaration</li>
            <li><span className="text-[#C2341F] font-bold">✗</span> Khaki wire not stocked</li>
          </ul>
          <p className="mt-[1.4cqw] inline-block rounded px-[1.4cqw] py-[0.4cqw] bg-[#A86B00]/15 text-[#7A4E00] font-semibold text-[2cqw]">Risk: MEDIUM</p>
        </div>
      </div>
    </div>
  );
}
