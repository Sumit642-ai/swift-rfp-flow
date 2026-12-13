import { setAppMode, useAppMode, type AppMode } from "@/live/store";

const OPTIONS: { value: AppMode; label: string; hint: string }[] = [
  { value: "demo", label: "Demo", hint: "Sample data walkthrough" },
  { value: "live", label: "Live", hint: "Real tenders, your profile, AI analysis" },
];

const ModeToggle = () => {
  const mode = useAppMode();
  return (
    <div className="flex items-center rounded-md border border-border bg-muted/40 p-0.5" role="radiogroup" aria-label="Data mode">
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={mode === o.value}
          title={o.hint}
          onClick={() => setAppMode(o.value)}
          className={`px-3 py-1 text-xs font-medium rounded transition-colors ${
            mode === o.value
              ? o.value === "live"
                ? "bg-primary text-primary-foreground shadow-sm"
                : "bg-card text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          {o.label}
          {o.value === "live" && mode === "live" && <span className="ml-1.5 inline-block w-1.5 h-1.5 rounded-full bg-success align-middle" />}
        </button>
      ))}
    </div>
  );
};

export default ModeToggle;
