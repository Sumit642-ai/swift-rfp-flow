import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Building2, CheckCircle, Download, FileSpreadsheet, Save, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { COMPANY_DOCS, TURNOVER_BANDS, type CompanyProfile } from "../../../shared/schemas";
import { getState, update } from "../store";
import { parseCatalogCsv } from "../csv";
import { LiveShell } from "../ui";
import { SAMPLE_CATALOG_FILE, SAMPLE_PROFILE } from "../../../shared/sampleProfile";

const splitList = (s: string) =>
  s
    .split(/[,;\n]/)
    .map((x) => x.trim())
    .filter(Boolean);

const blank: CompanyProfile = {
  company_name: "",
  sectors: [],
  keywords: [],
  locations: [],
  turnover_band: "",
  is_mse: false,
  docs: {},
  catalog: [],
  catalog_filename: null,
};

const LiveCompanyProfile = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const saved = getState().profile ?? blank;

  const [name, setName] = useState(saved.company_name);
  const [sectors, setSectors] = useState(saved.sectors.join(", "));
  const [keywords, setKeywords] = useState(saved.keywords.join(", "));
  const [locations, setLocations] = useState(saved.locations.join(", "));
  const [turnover, setTurnover] = useState(saved.turnover_band);
  const [isMse, setIsMse] = useState(saved.is_mse);
  const [docs, setDocs] = useState<Record<string, boolean>>(saved.docs);
  const [catalog, setCatalog] = useState(saved.catalog);
  const [catalogFile, setCatalogFile] = useState(saved.catalog_filename);
  const [csvErrors, setCsvErrors] = useState<string[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  const onCsv = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setCsvErrors(["CSV is larger than 2 MB. Please trim the catalog."]);
      return;
    }
    const { skus, errors } = parseCatalogCsv(await file.text());
    setCsvErrors(errors);
    if (skus.length) {
      setCatalog(skus);
      setCatalogFile(file.name);
      toast({ title: "Catalog parsed", description: `${skus.length} SKUs loaded from ${file.name}. Click Save to keep them.` });
    }
    if (fileRef.current) fileRef.current.value = "";
  };

  const save = () => {
    if (!name.trim()) {
      toast({ variant: "destructive", title: "Company name is required" });
      return;
    }
    const profile: CompanyProfile = {
      company_name: name.trim(),
      sectors: splitList(sectors),
      keywords: splitList(keywords),
      locations: splitList(locations),
      turnover_band: turnover,
      is_mse: isMse,
      docs: Object.fromEntries(COMPANY_DOCS.map((d) => [d.key, !!docs[d.key]])),
      catalog,
      catalog_filename: catalogFile,
    };
    update((s) => ({ ...s, profile, scan: s.scan ? { ...s.scan, relevance: {} } : s.scan }));
    toast({ title: "Profile saved", description: "Relevance scores will be recalculated on your next scan." });
  };

  const loadSample = async () => {
    try {
      const res = await fetch(`/${SAMPLE_CATALOG_FILE}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const { skus } = parseCatalogCsv(await res.text());
      const profile: CompanyProfile = { ...SAMPLE_PROFILE, catalog: skus, catalog_filename: SAMPLE_CATALOG_FILE };
      setName(profile.company_name);
      setSectors(profile.sectors.join(", "));
      setKeywords(profile.keywords.join(", "));
      setLocations(profile.locations.join(", "));
      setTurnover(profile.turnover_band);
      setIsMse(profile.is_mse);
      setDocs(profile.docs);
      setCatalog(skus);
      setCatalogFile(SAMPLE_CATALOG_FILE);
      setCsvErrors([]);
      update((s) => ({ ...s, profile, scan: s.scan ? { ...s.scan, relevance: {} } : s.scan }));
      toast({ title: "Sample company loaded and saved", description: `${profile.company_name} with ${skus.length} SKUs. Go to Discovery to scan tenders.` });
    } catch (err) {
      toast({ variant: "destructive", title: "Couldn't load the sample", description: (err as Error).message });
    }
  };

  return (
    <LiveShell>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold flex items-center gap-2">
            <Building2 className="w-6 h-6 text-muted-foreground" />
            Company Profile
          </h1>
          <p className="text-sm text-muted-foreground mt-1">Used to score tenders, match specs, check compliance and draft proposals. Stored in this browser.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={loadSample}>Load sample company</Button>
          <Button variant="outline" onClick={() => navigate("/rfp-discovery")}>Go to Discovery</Button>
          <Button variant="cta" onClick={save}>
            <Save className="w-4 h-4 mr-2" />
            Save profile
          </Button>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="section-card space-y-4">
          <h2 className="font-semibold">Company details</h2>
          <div className="space-y-2">
            <Label htmlFor="cp-name">Company name *</Label>
            <Input id="cp-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Shakti Power Systems Pvt Ltd" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="cp-sectors">Sectors (comma-separated)</Label>
            <Input id="cp-sectors" value={sectors} onChange={(e) => setSectors(e.target.value)} placeholder="Electrical equipment, Power distribution, Cables" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="cp-keywords">Keywords / products (comma-separated)</Label>
            <Input id="cp-keywords" value={keywords} onChange={(e) => setKeywords(e.target.value)} placeholder="DC wire, PTFE cable, transformer, switchgear" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="cp-locations">Locations served (comma-separated)</Label>
            <Input id="cp-locations" value={locations} onChange={(e) => setLocations(e.target.value)} placeholder="Gujarat, Maharashtra, Karnataka, Pan-India" />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Annual turnover band</Label>
              <Select value={turnover} onValueChange={setTurnover}>
                <SelectTrigger>
                  <SelectValue placeholder="Select band" />
                </SelectTrigger>
                <SelectContent>
                  {TURNOVER_BANDS.map((b) => (
                    <SelectItem key={b} value={b}>{b}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>MSE registered?</Label>
              <div className="flex gap-2">
                {[true, false].map((v) => (
                  <Button key={String(v)} type="button" size="sm" variant={isMse === v ? "default" : "outline"} onClick={() => setIsMse(v)}>
                    {v ? "Yes" : "No"}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="section-card space-y-4">
          <h2 className="font-semibold">Compliance documents you have</h2>
          <div className="space-y-3">
            {COMPANY_DOCS.map((d) => (
              <label key={d.key} className="flex items-center gap-3 p-3 rounded-lg border border-border hover:bg-muted/30 cursor-pointer">
                <Checkbox checked={!!docs[d.key]} onCheckedChange={(c) => setDocs((prev) => ({ ...prev, [d.key]: c === true }))} />
                <span className="text-sm font-medium">{d.label}</span>
              </label>
            ))}
          </div>
        </div>
      </div>

      <div className="section-card space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="font-semibold flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-muted-foreground" />
              SKU catalog
            </h2>
            <p className="text-sm text-muted-foreground">CSV with columns: sku, name, specs, unit_cost (INR per unit).</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" asChild>
              <a href="/sample-sku-catalog.csv" download>
                <Download className="w-3.5 h-3.5 mr-1.5" />
                Sample CSV
              </a>
            </Button>
            <Button size="sm" onClick={() => fileRef.current?.click()}>
              <Upload className="w-3.5 h-3.5 mr-1.5" />
              Upload CSV
            </Button>
            <input ref={fileRef} type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => onCsv(e.target.files?.[0])} />
          </div>
        </div>

        {csvErrors.length > 0 && (
          <div className="rounded-md border border-warning/30 bg-warning/5 p-3 text-sm space-y-1">
            {csvErrors.slice(0, 8).map((e) => (
              <p key={e}>{e}</p>
            ))}
            {csvErrors.length > 8 && <p>…and {csvErrors.length - 8} more.</p>}
          </div>
        )}

        {catalog.length > 0 ? (
          <>
            <p className="text-sm flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-success" />
              {catalog.length} SKUs loaded{catalogFile ? ` from ${catalogFile}` : ""}
            </p>
            <div className="overflow-x-auto max-h-80 border border-border rounded-md">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>SKU</th>
                    <th>Name</th>
                    <th>Specs</th>
                    <th className="text-right">Unit cost</th>
                  </tr>
                </thead>
                <tbody>
                  {catalog.slice(0, 50).map((s) => (
                    <tr key={s.sku}>
                      <td className="font-mono text-xs">{s.sku}</td>
                      <td>{s.name}</td>
                      <td className="text-muted-foreground text-xs max-w-md">{s.specs}</td>
                      <td className="text-right font-mono">₹{s.unit_cost.toLocaleString("en-IN")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {catalog.length > 50 && <p className="text-xs text-muted-foreground">Showing first 50 of {catalog.length}.</p>}
          </>
        ) : (
          <p className="text-sm text-muted-foreground">No catalog uploaded yet. Spec-match and pricing need one.</p>
        )}
      </div>
    </LiveShell>
  );
};

export default LiveCompanyProfile;
