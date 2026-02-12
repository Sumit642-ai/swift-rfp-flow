# RIFTO RFP Analysis - Quick Setup Guide

## 📋 What's New

The RFP Analysis module has been implemented with:

✅ **Core Service** (`backend/services/analysis_service.py`)
- PDF downloading from URLs with proper headers
- Advanced text extraction with `pdfplumber`
- Scanned PDF detection
- Token-aware text optimization
- LLM-powered structured analysis with OpenAI API
- Mock mode for testing without API key

✅ **FastAPI Router** (`backend/routers/analysis.py`)
- `POST /api/rfp/analyze` - Analyze from URL
- `POST /api/rfp/analyze-file` - Analyze uploaded PDF
- `GET /api/rfp/config` - View configuration
- `GET /api/rfp/health` - Health check

✅ **Updated Integration** (`backend/main.py`)
- Analysis router registered with FastAPI

✅ **Dependencies** (`backend/requirements.txt`)
- pdfplumber, requests, openai, python-dotenv

✅ **Documentation & Examples**
- `RFP_ANALYSIS_README.md` - Comprehensive documentation
- `test_analysis.py` - Test suite demonstrating all features
- `.env.example` - Configuration template

---

## 🚀 Quick Start (5 minutes)

### Step 1: Install Dependencies

```bash
cd backend
pip install -r requirements.txt
```

**What gets installed:**
- `pdfplumber` - PDF text extraction
- `requests` - HTTP client
- `openai` - OpenAI API client
- `python-dotenv` - Environment variable management

### Step 2: Setup Environment

**Option A: Using Mock Mode (No API Key Needed)**

```bash
# Copy example configuration
copy .env.example .env

# Edit .env and set:
# USE_MOCK_AI=true
```

Or just skip creating `.env` - mock mode is the fallback.

**Option B: Using Real OpenAI API**

```bash
# In PowerShell:
$env:OPENAI_API_KEY = "sk-your-api-key-here"
```

Or create `.env` file:
```
OPENAI_API_KEY=sk-your-api-key-here
USE_MOCK_AI=false
```

### Step 3: Run Tests

```bash
python test_analysis.py
```

**Expected output:**
```
Test 1: Mock Mode Analysis ✅
Test 2: Configuration Validation ✅
Test 3: Pydantic Model Validation ✅
Test 4: Mock Response Structure ✅
Test 5: Example Workflows ✅
Test 6: Environment Setup Check ✅
Test 7: API Call Examples ✅

🎉 All tests passed! RFP Analysis Service is ready to use.
```

### Step 4: Start Server

```bash
python main.py
```

**Expected output:**
```
INFO:     Uvicorn running on http://127.0.0.1:8000
INFO:     Application startup complete
```

### Step 5: Test API

**In another terminal:**

```bash
# Test with mock data
curl -X POST "http://localhost:8000/api/rfp/analyze" ^
  -H "Content-Type: application/json" ^
  -d "{\"url\": \"https://example.com/rfp.pdf\", \"use_mock\": true}"
```

**Expected response:**
```json
{
  "deadline": "2026-04-30",
  "specs_needed": [
    "Cryogenic tank capacity: 20 cu.m",
    ...
  ],
  "summary": "ISRO Liquid Propulsion Systems Centre...",
  "expected_cost": "Rs. 52,50,000 (EMD: Rs. 2,62,500)",
  "extra_details": "Class-1 suppliers with minimum 5 years experience..."
}
```

---

## 💡 Usage Scenarios

### Scenario 1: Testing Frontend (No API Key)

```bash
# Terminal 1: Backend
USE_MOCK_AI=true python main.py

# Terminal 2: Frontend can now test with:
curl -X POST "http://localhost:8000/api/rfp/analyze" \
  -H "Content-Type: application/json" \
  -d '{"url": "any-url", "use_mock": true}'
```

### Scenario 2: Production Analysis (With API Key)

```bash
# Set API key (Windows PowerShell)
$env:OPENAI_API_KEY = "sk-proj-xxxxx"

# Start server
python main.py

# Analyze real ISRO tenders
curl -X POST "http://localhost:8000/api/rfp/analyze" \
  -H "Content-Type: application/json" \
  -d '{"url": "https://eproc.isro.gov.in/tenders/xyz.pdf", "use_mock": false}'
```

### Scenario 3: Local PDF Testing

```bash
# Upload a local PDF file
curl -X POST "http://localhost:8000/api/rfp/analyze-file" \
  -F "file=@sample_tender.pdf" \
  -F "use_mock=true"
```

---

## 📊 Response Format

All successful responses include:

```json
{
  "deadline": "2026-04-30",
  "specs_needed": [
    "Specification 1",
    "Specification 2",
    "..."
  ],
  "summary": "2-3 sentence executive summary",
  "expected_cost": "Currency and amount breakdown",
  "extra_details": "Eligibility criteria, exemptions, etc."
}
```

**Example:**
```json
{
  "deadline": "2026-04-30",
  "specs_needed": [
    "Cryogenic tank capacity: 20 cu.m",
    "Rated operating pressure: 25 bar",
    "Inner vessel: Stainless steel 304L",
    "Insulation: Multi-layer reflective insulation",
    "Relief valve: Size 25mm with rupture disc",
    "Weighing tolerance: ±0.5% of total mass",
    "Certification: ASME Section VIII Division 1"
  ],
  "summary": "ISRO Liquid Propulsion Systems Centre invites bids for the procurement of a cryogenic storage system optimized for liquid hydrogen/oxygen storage. The system must meet ASME standards and include comprehensive testing and commissioning at the LPSC facility.",
  "expected_cost": "Rs. 52,50,000 (EMD: Rs. 2,62,500, 5% of estimated cost)",
  "extra_details": "Eligibility: Class-1 suppliers with minimum 5 years experience in aerospace equipment supply. MSEs (Micro & Small Enterprises) exempted from EMD. Preference given to local suppliers. Bid submission only through e-Procurement portal (eproc.isro.gov.in). Technical specifications and compliance with ZPPP (Zero Private Placement Policy) mandatory."
}
```

---

## ⚠️ Error Handling

### Scanned PDF Error (400)

**When:** PDF is image-only without text

```json
{
  "error": "Scanned PDF detected - OCR required",
  "error_type": "SCANNED_PDF",
  "details": "The provided PDF appears to be image-only (scanned)..."
}
```

**Solution:** Provide a text-based PDF or implement OCR

### Invalid URL Error (400)

**When:** URL is inaccessible or doesn't return a PDF

```json
{
  "error": "Failed to download PDF from https://...",
  "error_type": "VALIDATION_ERROR"
}
```

**Solution:** Verify URL is correct and accessible

### API Key Error (500)

**When:** OpenAI API call fails

```json
{
  "error": "OpenAI API error: invalid_api_key",
  "error_type": "ANALYSIS_ERROR"
}
```

**Solution:** Check API key is valid and has quota

### Automatic Fallback

If no API key is set, the system automatically uses **mock mode**:

```python
if not RFPAnalysisConfig.OPENAI_API_KEY:
    logger.warning("OPENAI_API_KEY not set. Falling back to mock mode.")
    return MOCK_RFP_ANALYSIS
```

---

## 🔧 Configuration

Edit `RFPAnalysisConfig` class in `services/analysis_service.py`:

| Option | Default | Purpose |
|--------|---------|---------|
| `OPENAI_API_KEY` | From env | Your OpenAI API key |
| `USE_MOCK_AI` | false | Use mock responses |
| `LLM_MODEL` | gpt-4-turbo-preview | Which LLM to use |
| `MAX_CHARS_FOR_LLM` | 80,000 | Max text to send to LLM |
| `PAGES_TO_KEEP_ENDS` | 5 | Pages to keep if truncating |

To swap to a different LLM:

```python
# In services/analysis_service.py
LLM_MODEL = "gpt-3.5-turbo"  # Faster, cheaper
```

---

## 📁 File Structure

```
backend/
├── services/
│   └── analysis_service.py          # ✨ NEW: Core RFP analysis logic
├── routers/
│   └── analysis.py                  # ✨ NEW: FastAPI endpoints
├── main.py                          # Updated: Added analysis router
├── requirements.txt                 # Updated: Added dependencies
├── test_analysis.py                 # ✨ NEW: Test suite
├── RFP_ANALYSIS_README.md           # ✨ NEW: Full documentation
├── .env.example                     # ✨ NEW: Config template
└── requirements.txt
```

---

## 🧪 Running Tests

```bash
# Run the full test suite
python test_analysis.py

# Run specific test
python -c "from test_analysis import test_mock_mode; test_mock_mode()"
```

**What's tested:**
1. Mock mode functionality
2. Configuration validation
3. Pydantic model validation
4. Mock response structure
5. Example workflows
6. Environment setup
7. API examples

---

## 📚 Next Steps

### For Frontend Integration

React component to display results:

```typescript
interface RFPResult {
  deadline: string;
  specs_needed: string[];
  summary: string;
  expected_cost: string;
  extra_details: string;
}

async function AnalyzeRFP({ pdfUrl }: { pdfUrl: string }) {
  const response = await fetch("/api/rfp/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url: pdfUrl, use_mock: false })
  });
  
  const result: RFPResult = await response.json();
  
  return (
    <div>
      <h2>Deadline: {result.deadline}</h2>
      <p>Cost: {result.expected_cost}</p>
      <p>{result.summary}</p>
      {/* More UI components */}
    </div>
  );
}
```

### For Advanced Features

See `RFP_ANALYSIS_README.md` for:
- Custom LLM providers
- OCR implementation for scanned PDFs
- Batch processing
- Database integration
- Caching strategies

### For Production Deployment

1. Use environment variables for API keys
2. Implement request validation & rate limiting
3. Add logging & monitoring
4. Set up PDF cache/cleanup
5. Use production OpenAI model
6. Add input validation

---

## 🆘 Troubleshooting

### ImportError: No module named 'pdfplumber'

```bash
pip install pdfplumber
```

### ModuleNotFoundError: No module named 'openai'

```bash
pip install openai>=1.6.0
```

### "USE_MOCK_AI not recognized"

Set environment variable:
```powershell
$env:USE_MOCK_AI = "true"
```

### PDF download times out

Increase timeout in `analysis_service.py`:
```python
REQUEST_TIMEOUT = 60  # Default is 30
```

---

## 📖 Full Documentation

For complete documentation, API examples, and advanced usage, see:
**`RFP_ANALYSIS_README.md`**

---

## 🎉 You're All Set!

The RFP Analysis module is now ready to:

✅ Download RFP PDFs from URLs
✅ Extract text intelligently with `pdfplumber`
✅ Analyze content with OpenAI LLM
✅ Return structured procurement data
✅ Support both mock mode and real API
✅ Handle errors gracefully

**Start the server and try it out!**

```bash
python main.py
```

Then visit the API documentation:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

Questions? Check `RFP_ANALYSIS_README.md` or the code comments in:
- `services/analysis_service.py`
- `routers/analysis.py`
- `test_analysis.py`
