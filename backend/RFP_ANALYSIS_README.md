# RFP Analysis Module Documentation

## Overview

The RFP Analysis module is a sophisticated PDF processing and AI-powered analysis system that:
1. **Downloads** RFP PDFs from URLs (e.g., `eproc.isro.gov.in`)
2. **Extracts** text intelligently using `pdfplumber`
3. **Analyzes** content with OpenAI LLM to extract structured procurement data
4. **Returns** structured JSON with deadline, specifications, costs, eligibility criteria

---

## Quick Start

### 1. Installation

```bash
# Install dependencies
pip install -r requirements.txt
```

**New packages added:**
- `pdfplumber>=0.14.0` - Advanced PDF text extraction
- `requests>=2.32.0` - HTTP requests for downloading PDFs
- `openai>=1.6.0` - OpenAI API client
- `python-dotenv>=1.0.0` - Environment variable management

### 2. Configuration

Set environment variables in a `.env` file:

```bash
# .env in backend/ directory
OPENAI_API_KEY=sk-your-api-key-here
USE_MOCK_AI=false  # Set to 'true' to use mock responses
```

**Or set via system environment:**

```powershell
# PowerShell
$env:OPENAI_API_KEY="sk-..."
$env:USE_MOCK_AI="false"
```

### 3. Start the Server

```bash
# From backend directory
python main.py

# Or with custom port
uvicorn main:app --reload --port 8000
```

The API will be available at `http://localhost:8000`

---

## API Endpoints

### POST /api/rfp/analyze

**Analyze an RFP from a URL**

```bash
curl -X POST "http://localhost:8000/api/rfp/analyze" \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://eproc.isro.gov.in/tenders/document/xyz.pdf",
    "use_mock": false
  }'
```

**Response (200 OK):**

```json
{
  "deadline": "2026-04-30",
  "specs_needed": [
    "Cryogenic tank capacity: 20 cu.m",
    "Rated operating pressure: 25 bar",
    "Inner vessel: Stainless steel 304L",
    "Insulation: Multi-layer reflective insulation"
  ],
  "summary": "ISRO Liquid Propulsion Systems Centre invites bids for the procurement of a cryogenic storage system...",
  "expected_cost": "Rs. 52,50,000 (EMD: Rs. 2,62,500)",
  "extra_details": "Class-1 suppliers with minimum 5 years experience. MSEs exempt from EMD..."
}
```

---

### POST /api/rfp/analyze-file

**Analyze an uploaded PDF file**

```bash
curl -X POST "http://localhost:8000/api/rfp/analyze-file" \
  -F "file=@/path/to/rfp.pdf" \
  -F "use_mock=false"
```

Used for uploading PDFs directly (multipart/form-data).

---

### GET /api/rfp/config

**Get current configuration (for debugging)**

```bash
curl "http://localhost:8000/api/rfp/config"
```

**Response:**

```json
{
  "use_mock_ai": false,
  "max_chars_for_llm": 80000,
  "max_tokens_for_llm": 20000,
  "pages_to_keep_ends": 5,
  "llm_model": "gpt-4-turbo-preview",
  "llm_temperature": 0.3,
  "openai_api_key_set": true
}
```

---

### GET /api/rfp/health

**Health check endpoint**

```bash
curl "http://localhost:8000/api/rfp/health"
```

---

## Features

### 1. Intelligent PDF Text Extraction

Uses **pdfplumber** for robust text extraction that:
- Handles complex layouts and tables
- Preserves page structure
- Better than pypdf2 for government tender documents

```python
# From analysis_service.py
extracted_text = extract_text_from_pdf(pdf_path, optimize_length=True)
```

### 2. Scanned PDF Detection

Automatically detects image-only (scanned) PDFs and returns 400 error:

```json
{
  "error": "Scanned PDF detected - OCR required",
  "error_type": "SCANNED_PDF",
  "details": "The provided PDF appears to be image-only..."
}
```

**Future enhancement:** Implement Tesseract OCR for scanned documents.

### 3. Token-Aware Text Optimization

If extracted text exceeds **20,000 tokens (~80,000 chars)**:
- Keeps first 5 pages
- Keeps last 5 pages
- Removes middle sections (where cost/deadline are rarely hidden)

```python
# Automatic optimization in extract_text_from_pdf()
if len(extracted_text) > RFPAnalysisConfig.MAX_CHARS_FOR_LLM:
    extracted_text = _truncate_text_intelligent(extracted_text)
```

### 4. LLM-Powered Structured Extraction

Uses **OpenAI GPT-4-Turbo** with:
- **System Prompt:** Instructs LLM to act as Procurement Expert
- **JSON Response Format:** Forces structured output
- **Temperature 0.3:** Low temperature for consistent, factual extraction

**System Prompt:**
```
You are a Procurement Expert specializing in Government and Research 
Organization tenders. Extract: deadline, specs_needed, summary, expected_cost, extra_details
Return ONLY valid JSON with these 5 keys.
```

### 5. Mock Mode for Testing

If `USE_MOCK_AI=true` or `use_mock=true` in request:

```python
# Returns hardcoded ISRO Liquid Propulsion Systems Centre tender
MOCK_RFP_ANALYSIS = RFPAnalysisResult(
    deadline="2026-04-30",
    specs_needed=[...],
    summary="...",
    expected_cost="Rs. 52,50,000 (EMD: Rs. 2,62,500, 5% of estimated cost)",
    extra_details="Class-1 suppliers with minimum 5 years experience..."
)
```

**Use when:**
- API key not available during development
- Testing frontend without LLM calls
- Demonstrating functionality

---

## Error Handling

### Scanned PDF (400)

```json
{
  "error": "Scanned PDF detected - OCR required",
  "error_type": "SCANNED_PDF",
  "details": "The provided PDF appears to be image-only (scanned)..."
}
```

**Action:** Provide text-based PDF or implement OCR

### Invalid URL (400)

```json
{
  "error": "Failed to download PDF from https://...: [reason]",
  "error_type": "VALIDATION_ERROR"
}
```

**Action:** Verify URL is accessible and returns a valid PDF

### LLM API Error (500)

```json
{
  "error": "OpenAI API error: [error details]",
  "error_type": "ANALYSIS_ERROR",
  "details": "..."
}
```

**Action:** Check API key, quota, and network connectivity

### Missing Fields from LLM (500)

```json
{
  "error": "LLM response missing required fields",
  "error_type": "ANALYSIS_ERROR",
  "details": "..."
}
```

**Action:** Check LLM response format; may indicate model issues

---

## Configuration Reference

**File:** `services/analysis_service.py` → `RFPAnalysisConfig` class

| Setting | Default | Description |
|---------|---------|-------------|
| `OPENAI_API_KEY` | From `OPENAI_API_KEY` env | OpenAI API key |
| `USE_MOCK_AI` | False | Use mock responses if True |
| `MAX_TOKENS_FOR_LLM` | 20000 | Max tokens to send to LLM |
| `MAX_CHARS_FOR_LLM` | ~80000 | Max characters (calculated from tokens) |
| `PAGES_TO_KEEP_ENDS` | 5 | Pages to keep from start/end if truncating |
| `LLM_MODEL` | gpt-4-turbo-preview | OpenAI model to use |
| `LLM_TEMPERATURE` | 0.3 | Temperature for consistent extraction |
| `REQUEST_TIMEOUT` | 30 seconds | Timeout for PDF download |
| `DEFAULT_USER_AGENT` | Chrome 120 | User-Agent for scraping eproc.isro.gov.in |

---

## Output Model: RFPAnalysisResult

```python
class RFPAnalysisResult(BaseModel):
    deadline: str              # YYYY-MM-DD format
    specs_needed: List[str]    # Technical requirements
    summary: str               # 2-3 sentence executive summary
    expected_cost: str         # With currency and components (ETV, EMD)
    extra_details: str         # Eligibility, MSE exemptions, etc.
```

**Example:**

```json
{
  "deadline": "2026-04-30",
  "specs_needed": [
    "Cryogenic tank capacity: 20 cu.m",
    "Rated operating pressure: 25 bar",
    "Inner vessel: Stainless steel 304L"
  ],
  "summary": "ISRO LPSC procures cryogenic storage system for liquid hydrogen/oxygen with ASME compliance and comprehensive testing.",
  "expected_cost": "Rs. 52,50,000 (EMD: Rs. 2,62,500)",
  "extra_details": "Class-1 suppliers (5+ yrs experience), MSEs exempt from EMD, local supplier preference, e-Procurement submission only"
}
```

---

## Usage Examples

### Python Backend Code

```python
from services.analysis_service import analyze_rfp, RFPAnalysisResult

# Analyze from URL
result = analyze_rfp(
    source="https://eproc.isro.gov.in/tenders/xyz.pdf",
    is_url=True,
    use_mock=False  # Set True to use mock data
)

print(result.deadline)      # "2026-04-30"
print(result.expected_cost) # "Rs. 52,50,000 (EMD: Rs. 2,62,500)"

# Convert to JSON
json_str = result.model_dump_json(indent=2)
```

### React Frontend Code (TypeScript)

```typescript
interface RFPAnalysisResult {
  deadline: string;
  specs_needed: string[];
  summary: string;
  expected_cost: string;
  extra_details: string;
}

async function analyzeRFP(url: string) {
  const response = await fetch("/api/rfp/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url, use_mock: false })
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error);
  }

  const result: RFPAnalysisResult = await response.json();
  return result;
}

// Usage
try {
  const analysis = await analyzeRFP("https://eproc.isro.gov.in/tender.pdf");
  console.log("Deadline:", analysis.deadline);
  console.log("Specs:", analysis.specs_needed);
} catch (error) {
  console.error("Failed to analyze RFP:", error.message);
}
```

---

## Testing

### Testing with Mock Data

```bash
# No API key needed
USE_MOCK_AI=true python main.py
```

Then make requests with `use_mock: true`:

```bash
curl -X POST "http://localhost:8000/api/rfp/analyze" \
  -H "Content-Type: application/json" \
  -d '{"url": "anything", "use_mock": true}'
```

### Testing with Real API

```bash
# Set API key
$env:OPENAI_API_KEY="sk-..."
python main.py
```

Test with a real ISRO tender URL:

```bash
curl -X POST "http://localhost:8000/api/rfp/analyze" \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://eproc.isro.gov.in/tenders/document/...",
    "use_mock": false
  }'
```

### Local File Testing

```bash
curl -X POST "http://localhost:8000/api/rfp/analyze-file" \
  -F "file=@sample_tender.pdf" \
  -F "use_mock=false"
```

---

## Advanced Usage

### Customizing the LLM Analysis

Edit `services/analysis_service.py` → `_build_system_prompt()`:

```python
def _build_system_prompt() -> str:
    return """You are a Procurement Expert...
    
    Custom: Also extract estimated number of units required.
    """
```

Then update `RFPAnalysisResult` model to include the new field.

### Swapping LLM Provider

To use a different LLM (e.g., Anthropic Claude, local Ollama):

```python
# In analyze_rfp_with_llm()
if use_mock or RFPAnalysisConfig.USE_MOCK_AI:
    return MOCK_RFP_ANALYSIS

# Replace OpenAI with your provider
client = AnthropicClient(api_key=os.getenv("ANTHROPIC_API_KEY"))
response = client.messages.create(...)
```

### Implementing OCR for Scanned PDFs

```bash
pip install pytesseract pillow
```

Then update `detect_scanned_pdf()` to run OCR:

```python
def extract_text_with_ocr(pdf_path: str):
    import pytesseract
    from pdf2image import convert_from_path
    
    # Convert to images and OCR
    for image in convert_from_path(pdf_path):
        text += pytesseract.image_to_string(image)
    return text
```

---

## Performance Notes

| Operation | Time | Notes |
|-----------|------|-------|
| PDF Download | 1-5 sec | Depends on file size and network |
| Text Extraction | 0.5-2 sec | `pdfplumber` is fast but thorough |
| LLM Analysis | 3-10 sec | OpenAI API latency |
| **Total Request** | 5-20 sec | Plan for typical tender documents |

**Optimization Tips:**
- Cache results if analyzing same PDF multiple times
- Use `/analyze-file` for local PDFs (saves download time)
- Set `USE_MOCK_AI=true` for faster testing

---

## Troubleshooting

### "OPENAI_API_KEY not set. Falling back to mock mode."

```bash
# Verify API key
echo $env:OPENAI_API_KEY  # Should show your key

# If empty, set it
$env:OPENAI_API_KEY = "sk-..."

# Or use mock mode intentionally
$env:USE_MOCK_AI = "true"
```

### "PDF appears to be image-only (scanned)"

The PDF is an image file, not text-based. Options:
1. Convert PDF to text-based format (use online tool)
2. Implement OCR (see Advanced Usage section)
3. Contact document provider for text-based version

### "Failed to download PDF from URL"

Check:
1. URL is publicly accessible
2. PDF is not behind authentication
3. Server isn't blocking requests (try adding User-Agent)
4. Network connection is stable

### LLM returns incomplete JSON

```python
# Verify response in logs
logger.debug(f"Response text: {response_text}")

# May need to adjust system prompt to be more explicit
```

---

## File Structure

```
backend/
├── services/
│   ├── analysis_service.py   # Core RFP analysis logic
│   ├── scraper_service.py
│   └── __init__.py
├── routers/
│   ├── analysis.py            # FastAPI endpoints for RFP analysis
│   ├── scraper.py
│   └── __init__.py
├── main.py                    # Updated to include analysis router
├── requirements.txt           # Updated with PDF/LLM dependencies
└── README.md
```

---

## Future Enhancements

- [ ] **OCR Support:** Use Tesseract for scanned PDFs
- [ ] **Multi-format:** Support DOCX, RFQ, other document types
- [ ] **Historical Tracking:** Store analyzed RFPs in database
- [ ] **Bid Comparison:** Compare multiple tender documents
- [ ] **Supplier Matching:** Match supplier capabilities to specs
- [ ] **Export Formats:** PDF, Excel summaries of analyses
- [ ] **Batch Processing:** Analyze multiple RFPs in parallel
- [ ] **Cost Estimation:** ML model for cost prediction

---

## License & Credits

Part of RIFTO (RFP Intelligence & Flow Technology Optimization)
Built with FastAPI, Pydantic, pdfplumber, and OpenAI LLM
