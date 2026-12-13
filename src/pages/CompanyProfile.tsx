import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Building2,
  FileText,
  MapPin,
  DollarSign,
  CheckCircle,
  AlertCircle,
  Upload,
  ArrowRight,
  ArrowLeft,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { withLiveMode } from "@/live/ui";
import LiveCompanyProfile from "@/live/pages/LiveCompanyProfile";

type Step = "core-identity" | "financial" | "technical" | "preferences" | "review";

interface CompanyData {
  // Core Identity
  companyName: string;
  companyId: string;
  businessType: string;
  gst: string;
  pan: string;
  udyam: string;

  // Financial Strength
  annualTurnover1: string;
  annualTurnover2: string;
  annualTurnover3: string;
  solvencyCertificateValue: string;
  netWorth: string;

  // Technical Capability
  productCatalogFile: File | null;
  pastExperienceFile: File | null;
  oemAuthorizationsFile: File | null;

  // Strategic Preferences
  geographies: string[];
  minimumTicketSize: string;
  blacklistedDepartments: string;
}

interface FileInfo {
  name: string;
  size: string;
}

const DemoCompanyProfile = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [currentStep, setCurrentStep] = useState<Step>("core-identity");
  const [formData, setFormData] = useState<CompanyData>({
    companyName: "",
    companyId: "",
    businessType: "",
    gst: "",
    pan: "",
    udyam: "",
    annualTurnover1: "",
    annualTurnover2: "",
    annualTurnover3: "",
    solvencyCertificateValue: "",
    netWorth: "",
    productCatalogFile: null,
    pastExperienceFile: null,
    oemAuthorizationsFile: null,
    geographies: [],
    minimumTicketSize: "",
    blacklistedDepartments: "",
  });

  const [fileInfo, setFileInfo] = useState<{
    productCatalog: FileInfo | null;
    pastExperience: FileInfo | null;
    oemAuthorizations: FileInfo | null;
  }>({
    productCatalog: null,
    pastExperience: null,
    oemAuthorizations: null,
  });

  const geographyOptions = [
    "North (Delhi, NCR, Punjab, Himachal)",
    "South (Karnataka, Tamil Nadu, Kerala, Telangana)",
    "East (West Bengal, Odisha, Assam, Jharkhand)",
    "West (Maharashtra, Gujarat, Goa, Rajasthan)",
    "Central (Madhya Pradesh, Chhattisgarh, Uttar Pradesh)",
  ];

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSelectChange = (name: string, value: string) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    fileType: "productCatalog" | "pastExperience" | "oemAuthorizations"
  ) => {
    const file = e.target.files?.[0];
    if (file) {
      const sizeInMB = (file.size / 1024 / 1024).toFixed(2);
      const fieldName =
        fileType === "productCatalog"
          ? "productCatalogFile"
          : fileType === "pastExperience"
            ? "pastExperienceFile"
            : "oemAuthorizationsFile";

      setFormData((prev) => ({
        ...prev,
        [fieldName]: file,
      }));

      setFileInfo((prev) => ({
        ...prev,
        [fileType]: {
          name: file.name,
          size: `${sizeInMB} MB`,
        },
      }));

      toast({
        title: "File Uploaded",
        description: `${file.name} uploaded successfully.`,
      });
    }
  };

  const toggleGeography = (geography: string) => {
    setFormData((prev) => ({
      ...prev,
      geographies: prev.geographies.includes(geography)
        ? prev.geographies.filter((g) => g !== geography)
        : [...prev.geographies, geography],
    }));
  };

  const validateStep = (): boolean => {
    switch (currentStep) {
      case "core-identity":
        if (
          !formData.companyName ||
          !formData.businessType ||
          !formData.gst ||
          !formData.pan
        ) {
          toast({
            variant: "destructive",
            title: "Missing Information",
            description: "Please fill in all required Core Identity fields.",
          });
          return false;
        }
        return true;

      case "financial":
        if (
          !formData.annualTurnover1 ||
          !formData.solvencyCertificateValue ||
          !formData.netWorth
        ) {
          toast({
            variant: "destructive",
            title: "Missing Information",
            description: "Please fill in all required Financial Strength fields.",
          });
          return false;
        }
        return true;

      case "technical":
        if (!formData.productCatalogFile) {
          toast({
            variant: "destructive",
            title: "Missing File",
            description: "Please upload your Product/SKU Catalog.",
          });
          return false;
        }
        return true;

      case "preferences":
        if (!formData.minimumTicketSize || formData.geographies.length === 0) {
          toast({
            variant: "destructive",
            title: "Missing Information",
            description:
              "Please select preferred geographies and set minimum ticket size.",
          });
          return false;
        }
        return true;

      default:
        return true;
    }
  };

  const handleNext = () => {
    if (!validateStep()) return;

    const steps: Step[] = [
      "core-identity",
      "financial",
      "technical",
      "preferences",
      "review",
    ];
    const nextIndex = steps.indexOf(currentStep) + 1;
    if (nextIndex < steps.length) {
      setCurrentStep(steps[nextIndex]);
    }
  };

  const handleBack = () => {
    const steps: Step[] = [
      "core-identity",
      "financial",
      "technical",
      "preferences",
      "review",
    ];
    const prevIndex = steps.indexOf(currentStep) - 1;
    if (prevIndex >= 0) {
      setCurrentStep(steps[prevIndex]);
    }
  };

  const handleSubmit = () => {
    if (currentStep === "review") {
      toast({
        title: "Success",
        description: "Company profile setup complete. Redirecting to dashboard...",
      });
      setTimeout(() => navigate("/dashboard"), 1500);
    }
  };

  const progress = Math.round(
    ((["core-identity", "financial", "technical", "preferences", "review"].indexOf(
      currentStep
    ) +
      1) /
      5) *
      100
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-4">
            <Building2 className="w-6 h-6 text-primary" />
            <h1 className="text-3xl font-bold">RIFTO Company Profile Setup</h1>
          </div>
          <p className="text-muted-foreground">
            Complete your company information to unlock AI-powered RFP analysis
          </p>
        </div>

        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex justify-between mb-2 text-sm">
            <span className="text-muted-foreground">
              Step {["core-identity", "financial", "technical", "preferences", "review"].indexOf(currentStep) + 1} of 5
            </span>
            <span className="font-semibold">{progress}%</span>
          </div>
          <div className="w-full bg-muted rounded-full h-2">
            <div
              className="bg-primary h-2 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {/* Step Indicator */}
          <div className="hidden md:block space-y-4">
            {[
              {
                id: "core-identity",
                label: "Core Identity",
                icon: Building2,
              },
              {
                id: "financial",
                label: "Financial Strength",
                icon: DollarSign,
              },
              {
                id: "technical",
                label: "Technical Capability",
                icon: FileText,
              },
              {
                id: "preferences",
                label: "Strategic Preferences",
                icon: MapPin,
              },
              {
                id: "review",
                label: "Review & Confirm",
                icon: CheckCircle,
              },
            ].map((step) => {
              const isActive = currentStep === step.id;
              const isCompleted = ["core-identity", "financial", "technical", "preferences", "review"]
                .indexOf(step.id as Step) < ["core-identity", "financial", "technical", "preferences", "review"].indexOf(currentStep);
              const Icon = step.icon;

              return (
                <button
                  key={step.id}
                  onClick={() => setCurrentStep(step.id as Step)}
                  className={`w-full flex items-center gap-3 p-4 rounded-lg transition-all text-left ${
                    isActive
                      ? "bg-primary text-primary-foreground shadow-lg"
                      : isCompleted
                        ? "bg-primary/10 text-foreground hover:bg-primary/20"
                        : "bg-muted text-muted-foreground"
                  }`}
                >
                  <Icon className="w-5 h-5 flex-shrink-0" />
                  <div>
                    <p className="font-semibold text-sm">{step.label}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Form Content */}
          <div className="md:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>
                  {currentStep === "core-identity" && "Core Identity Information"}
                  {currentStep === "financial" && "Financial Strength"}
                  {currentStep === "technical" && "Technical Capability"}
                  {currentStep === "preferences" && "Strategic Preferences"}
                  {currentStep === "review" && "Review Your Information"}
                </CardTitle>
                <CardDescription>
                  {currentStep === "core-identity" &&
                    "Provide your company's basic information and registration details"}
                  {currentStep === "financial" &&
                    "Enter your financial metrics for qualification checks"}
                  {currentStep === "technical" &&
                    "Upload documents that showcase your technical capabilities"}
                  {currentStep === "preferences" &&
                    "Set your preferences for RFP discovery and filtering"}
                  {currentStep === "review" &&
                    "Review all information before completing setup"}
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-6">
                {/* Core Identity Step */}
                {currentStep === "core-identity" && (
                  <div className="space-y-4">
                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="companyName">
                          Company Name <span className="text-red-500">*</span>
                        </Label>
                        <Input
                          id="companyName"
                          name="companyName"
                          placeholder="Enter your company name"
                          value={formData.companyName}
                          onChange={handleInputChange}
                        />
                        <p className="text-xs text-muted-foreground">
                          Used to identify and link historical performance data
                        </p>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="companyId">Company ID</Label>
                        <Input
                          id="companyId"
                          name="companyId"
                          placeholder="Optional CIN or unique ID"
                          value={formData.companyId}
                          onChange={handleInputChange}
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label>
                        Business Type <span className="text-red-500">*</span>
                      </Label>
                      <Select
                        value={formData.businessType}
                        onValueChange={(value) =>
                          handleSelectChange("businessType", value)
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select business type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="msme">MSME</SelectItem>
                          <SelectItem value="startup">Start-up</SelectItem>
                          <SelectItem value="jv">Joint Venture</SelectItem>
                          <SelectItem value="large">Large Enterprise</SelectItem>
                        </SelectContent>
                      </Select>
                      <p className="text-xs text-muted-foreground">
                        Critical for EMD waivers and compliance exemptions
                      </p>
                    </div>

                    <div className="border-t pt-4">
                      <h4 className="font-semibold text-sm mb-4">
                        Registration Numbers
                      </h4>
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <Label htmlFor="gst">
                            GST Registration <span className="text-red-500">*</span>
                          </Label>
                          <Input
                            id="gst"
                            name="gst"
                            placeholder="27AABCT1234H1Z5"
                            value={formData.gst}
                            onChange={handleInputChange}
                          />
                          <p className="text-xs text-muted-foreground">
                            Mandatory for B2G tenders
                          </p>
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="pan">
                            PAN <span className="text-red-500">*</span>
                          </Label>
                          <Input
                            id="pan"
                            name="pan"
                            placeholder="AABCT1234H"
                            value={formData.pan}
                            onChange={handleInputChange}
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="udyam">Udyam MSME Number</Label>
                          <Input
                            id="udyam"
                            name="udyam"
                            placeholder="UDYAM-MH-07-0043210"
                            value={formData.udyam}
                            onChange={handleInputChange}
                          />
                          <p className="text-xs text-muted-foreground">
                            If applicable for MSME status
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Financial Step */}
                {currentStep === "financial" && (
                  <div className="space-y-4">
                    <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg p-4 flex gap-3">
                      <AlertCircle className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
                      <div className="text-sm text-blue-700 dark:text-blue-300">
                        <p className="font-semibold mb-1">Qualification Check</p>
                        <p>
                          Most tenders require bidders to have 30% of tender value
                          as annual turnover
                        </p>
                      </div>
                    </div>

                    <div className="border-t pt-4">
                      <h4 className="font-semibold text-sm mb-4">
                        Annual Turnover (Last 3 Years)
                      </h4>
                      <div className="space-y-3">
                        <div className="space-y-2">
                          <Label htmlFor="turnover1">
                            Year 1 (in ₹ Crores){" "}
                            <span className="text-red-500">*</span>
                          </Label>
                          <Input
                            id="turnover1"
                            name="annualTurnover1"
                            placeholder="e.g., 50"
                            value={formData.annualTurnover1}
                            onChange={handleInputChange}
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="turnover2">Year 2 (in ₹ Crores)</Label>
                          <Input
                            id="turnover2"
                            name="annualTurnover2"
                            placeholder="e.g., 60"
                            value={formData.annualTurnover2}
                            onChange={handleInputChange}
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="turnover3">Year 3 (in ₹ Crores)</Label>
                          <Input
                            id="turnover3"
                            name="annualTurnover3"
                            placeholder="e.g., 75"
                            value={formData.annualTurnover3}
                            onChange={handleInputChange}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="border-t pt-4">
                      <div className="space-y-2">
                        <Label htmlFor="solvency">
                          Solvency Certificate Value (in ₹ Crores){" "}
                          <span className="text-red-500">*</span>
                        </Label>
                        <Input
                          id="solvency"
                          name="solvencyCertificateValue"
                          placeholder="e.g., 100"
                          value={formData.solvencyCertificateValue}
                          onChange={handleInputChange}
                        />
                        <p className="text-xs text-muted-foreground">
                          Determines maximum project size your company can handle
                        </p>
                      </div>
                    </div>

                    <div className="border-t pt-4">
                      <div className="space-y-2">
                        <Label htmlFor="networth">
                          Net Worth (in ₹ Crores){" "}
                          <span className="text-red-500">*</span>
                        </Label>
                        <Input
                          id="networth"
                          name="netWorth"
                          placeholder="e.g., 50 (or -5 if negative)"
                          value={formData.netWorth}
                          onChange={handleInputChange}
                        />
                        <p className="text-xs text-muted-foreground">
                          Health check: Many tenders disqualify negative net worth
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Technical Capability Step */}
                {currentStep === "technical" && (
                  <div className="space-y-6">
                    <div className="bg-purple-50 dark:bg-purple-950 border border-purple-200 dark:border-purple-800 rounded-lg p-4 flex gap-3">
                      <AlertCircle className="w-5 h-5 text-purple-600 dark:text-purple-400 flex-shrink-0 mt-0.5" />
                      <div className="text-sm text-purple-700 dark:text-purple-300">
                        <p className="font-semibold mb-1">Spec-Match Foundation</p>
                        <p>
                          Your Product Catalog is essential - our Technical Agent
                          uses it to match RFP requirements against your offerings
                        </p>
                      </div>
                    </div>

                    {/* Product Catalog Upload */}
                    <div className="border-2 border-dashed rounded-lg p-6 hover:border-primary transition-colors">
                      <div className="flex flex-col items-center gap-2">
                        <Upload className="w-8 h-8 text-muted-foreground" />
                        <div className="text-center">
                          <p className="font-semibold text-sm">Product/SKU Catalog</p>
                          <p className="text-xs text-muted-foreground">
                            Upload Excel or CSV with your product list
                          </p>
                        </div>
                        <label className="cursor-pointer">
                          <span className="text-sm text-primary hover:underline">
                            Browse files
                          </span>
                          <input
                            type="file"
                            className="hidden"
                            accept=".xlsx,.xls,.csv,.pdf"
                            onChange={(e) => handleFileChange(e, "productCatalog")}
                          />
                        </label>
                        {fileInfo.productCatalog && (
                          <div className="mt-3 text-sm text-green-600">
                            ✓ {fileInfo.productCatalog.name} ({fileInfo.productCatalog.size})
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Past Experience Upload */}
                    <div className="border-2 border-dashed rounded-lg p-6 hover:border-primary transition-colors">
                      <div className="flex flex-col items-center gap-2">
                        <Upload className="w-8 h-8 text-muted-foreground" />
                        <div className="text-center">
                          <p className="font-semibold text-sm">Past Experience / Work Orders</p>
                          <p className="text-xs text-muted-foreground">
                            PDF or document showing your similar completed projects
                          </p>
                        </div>
                        <label className="cursor-pointer">
                          <span className="text-sm text-primary hover:underline">
                            Browse files
                          </span>
                          <input
                            type="file"
                            className="hidden"
                            accept=".pdf,.doc,.docx"
                            onChange={(e) => handleFileChange(e, "pastExperience")}
                          />
                        </label>
                        {fileInfo.pastExperience && (
                          <div className="mt-3 text-sm text-green-600">
                            ✓ {fileInfo.pastExperience.name} ({fileInfo.pastExperience.size})
                          </div>
                        )}
                      </div>
                    </div>

                    {/* OEM Authorizations Upload */}
                    <div className="border-2 border-dashed rounded-lg p-6 hover:border-primary transition-colors">
                      <div className="flex flex-col items-center gap-2">
                        <Upload className="w-8 h-8 text-muted-foreground" />
                        <div className="text-center">
                          <p className="font-semibold text-sm">OEM Authorizations</p>
                          <p className="text-xs text-muted-foreground">
                            Certificates showing manufacturer authorizations (Optional)
                          </p>
                        </div>
                        <label className="cursor-pointer">
                          <span className="text-sm text-primary hover:underline">
                            Browse files
                          </span>
                          <input
                            type="file"
                            className="hidden"
                            accept=".pdf,.doc,.docx,.jpg,.png"
                            onChange={(e) => handleFileChange(e, "oemAuthorizations")}
                          />
                        </label>
                        {fileInfo.oemAuthorizations && (
                          <div className="mt-3 text-sm text-green-600">
                            ✓ {fileInfo.oemAuthorizations.name} ({fileInfo.oemAuthorizations.size})
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Strategic Preferences Step */}
                {currentStep === "preferences" && (
                  <div className="space-y-6">
                    <div>
                      <h4 className="font-semibold text-sm mb-4">Preferred Geographies</h4>
                      <div className="space-y-3">
                        {geographyOptions.map((option) => (
                          <div key={option} className="flex items-center space-x-3">
                            <Checkbox
                              id={option}
                              checked={formData.geographies.includes(option)}
                              onCheckedChange={() => toggleGeography(option)}
                            />
                            <label
                              htmlFor={option}
                              className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                            >
                              {option}
                            </label>
                          </div>
                        ))}
                      </div>
                      <p className="text-xs text-muted-foreground mt-3">
                        Logistics Filter: We won't show you tenders outside your
                        preferred regions
                      </p>
                    </div>

                    <div className="border-t pt-4">
                      <div className="space-y-2">
                        <Label htmlFor="ticketSize">
                          Minimum Ticket Size (₹ in Crores){" "}
                          <span className="text-red-500">*</span>
                        </Label>
                        <Input
                          id="ticketSize"
                          name="minimumTicketSize"
                          placeholder="e.g., 5"
                          value={formData.minimumTicketSize}
                          onChange={handleInputChange}
                        />
                        <p className="text-xs text-muted-foreground">
                          ROI Filter: We won't analyze tenders below this value
                        </p>
                      </div>
                    </div>

                    <div className="border-t pt-4">
                      <div className="space-y-2">
                        <Label htmlFor="blacklisted">Blacklisted Departments</Label>
                        <Input
                          id="blacklisted"
                          name="blacklistedDepartments"
                          placeholder="e.g., Railways, Defense (comma-separated)"
                          value={formData.blacklistedDepartments}
                          onChange={handleInputChange}
                        />
                        <p className="text-xs text-muted-foreground">
                          Safety Check: We'll hide tenders from these departments
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Review Step */}
                {currentStep === "review" && (
                  <div className="space-y-6">
                    <div className="grid md:grid-cols-2 gap-6">
                      {/* Core Identity Review */}
                      <div className="border rounded-lg p-4">
                        <h4 className="font-semibold text-sm mb-3">Core Identity</h4>
                        <div className="space-y-2 text-sm">
                          <div>
                            <p className="text-muted-foreground">Company</p>
                            <p className="font-medium">{formData.companyName}</p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">Business Type</p>
                            <p className="font-medium">{formData.businessType}</p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">GST</p>
                            <p className="font-medium">{formData.gst}</p>
                          </div>
                        </div>
                      </div>

                      {/* Financial Review */}
                      <div className="border rounded-lg p-4">
                        <h4 className="font-semibold text-sm mb-3">
                          Financial Strength
                        </h4>
                        <div className="space-y-2 text-sm">
                          <div>
                            <p className="text-muted-foreground">Annual Turnover (Y1)</p>
                            <p className="font-medium">₹{formData.annualTurnover1} Cr</p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">Solvency Certificate</p>
                            <p className="font-medium">₹{formData.solvencyCertificateValue} Cr</p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">Net Worth</p>
                            <p className="font-medium">₹{formData.netWorth} Cr</p>
                          </div>
                        </div>
                      </div>

                      {/* Technical Review */}
                      <div className="border rounded-lg p-4">
                        <h4 className="font-semibold text-sm mb-3">
                          Technical Capability
                        </h4>
                        <div className="space-y-2 text-sm">
                          <div className="flex items-center gap-2">
                            <CheckCircle className="w-4 h-4 text-green-600" />
                            <span>Product Catalog uploaded</span>
                          </div>
                          <div className="flex items-center gap-2">
                            {fileInfo.pastExperience ? (
                              <>
                                <CheckCircle className="w-4 h-4 text-green-600" />
                                <span>Past Experience uploaded</span>
                              </>
                            ) : (
                              <span className="text-muted-foreground">
                                (Optional) Past Experience
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            {fileInfo.oemAuthorizations ? (
                              <>
                                <CheckCircle className="w-4 h-4 text-green-600" />
                                <span>OEM Authorizations uploaded</span>
                              </>
                            ) : (
                              <span className="text-muted-foreground">
                                (Optional) OEM Authorizations
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Preferences Review */}
                      <div className="border rounded-lg p-4">
                        <h4 className="font-semibold text-sm mb-3">
                          Strategic Preferences
                        </h4>
                        <div className="space-y-2 text-sm">
                          <div>
                            <p className="text-muted-foreground">
                              Preferred Geographies
                            </p>
                            <p className="font-medium">
                              {formData.geographies.length} selected
                            </p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">Min Ticket Size</p>
                            <p className="font-medium">
                              ₹{formData.minimumTicketSize} Cr
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-lg p-4 flex gap-3">
                      <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
                      <div className="text-sm text-green-700 dark:text-green-300">
                        <p className="font-semibold mb-1">Ready to Go!</p>
                        <p>
                          Your company profile is complete. Click "Complete Setup" to
                          start analyzing RFPs.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Navigation Buttons */}
                <div className="flex justify-between gap-4 pt-6 border-t">
                  <Button
                    variant="outline"
                    onClick={handleBack}
                    disabled={currentStep === "core-identity"}
                  >
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Back
                  </Button>

                  {currentStep === "review" ? (
                    <Button onClick={handleSubmit} size="lg">
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Complete Setup
                    </Button>
                  ) : (
                    <Button onClick={handleNext}>
                      Next
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default withLiveMode(DemoCompanyProfile, LiveCompanyProfile);
