# RFP Analysis Module - Quick Reference Card

## 📌 Files Created/Modified

### NEW FILES ✨
```
backend/services/analysis_service.py        Core RFP analysis logic
backend/routers/analysis.py                 FastAPI endpoints
backend/test_analysis.py                    Test suite
backend/.env.example                        Config template
backend/RFP_ANALYSIS_README.md              Full documentation
backend/SETUP_RFP_ANALYSIS.md               Quick start guide
backend/IMPLEMENTATION_SUMMARY.md           Overview
backend/QUICK_REFERENCE.md                  This file
```

### UPDATED FILES 📝
```
backend/main.py                             Added analysis router import
backend/requirements.txt                    Added PDF/LLM dependencies
```

---

## ⚡ Common Commands

### Install & Setup
```bash
# Install dependencies
pip install -r requirements.txt

# Run tests
python test_analysis.py

# Start server
python main.py

# Check config
curl http://localhost:8000/api/rfp/config
```

### API Calls

**Analyze with Mock Data (No API Key)**
```bash
curl -X POST http://localhost:8000/api/rfp/analyze \
  -H "Content-Type: application/json" \
  -d '{"url": "https://example.com/rfp.pdf", "use_mock": true}'
```

**Analyze Real PDF (With API Key)**
```bash
curl -X POST http://localhost:8000/api/rfp/analyze \
  -H "Content-Type: application/json" \
  -d '{"url": "https://eproc.isro.gov.in/tender.pdf", "use_mock": false}'
```

**Upload Local PDF**
```bash
curl -X POST http://localhost:8000/api/rfp/analyze-file \
  -F "file=@sample.pdf" \
  -F "use_mock=false"
```

**Health Check**
```bash
curl http://localhost:8000/api/rfp/health
```

---

## 🔐 Environment Variables

### Required
```bash
# Option 1: Set via PowerShell
$env:OPENAI_API_KEY = "sk-your-key-here"

# Option 2: Create .env file
OPENAI_API_KEY=sk-your-key-here
USE_MOCK_AI=false
```

### Optional
```bash
# Use mock responses (no API key needed)
USE_MOCK_AI=true

# Change log level
LOG_LEVEL=DEBUG
```

---

## 📋 API Response Format

```json
{
  "deadline": "2026-04-30",
  "specs_needed": [
    "Specification 1",
    "Specification 2"
  ],
  "summary": "Executive summary here",
  "expected_cost": "Rs. 100,000",
  "extra_details": "Eligibility info here"
}
```

---

## ❌ Common Errors & Fixes

| Error | Cause | Solution |
|-------|-------|----------|
| `ModuleNotFoundError: pdfplumber` | Missing dependency | `pip install pdfplumber` |
| `OPENAI_API_KEY not set` | No API key | Set env var or use mock mode |
| `Scanned PDF detected` | Image-only PDF | Provide text-based PDF |
| `Failed to download PDF` | URL invalid/blocked | Check URL accessibility |
| `LLM returned invalid JSON` | Bad LLM response | Check API quota/model |

---

## 🎯 Code Snippets

### Python - Analyze from URL
```python
from services.analysis_service import analyze_rfp

result = analyze_rfp(
    source="https://eproc.isro.gov.in/rfp.pdf",
    is_url=True,
    use_mock=False
)

print(result.deadline)      # "2026-04-30"
print(result.expected_cost) # "Rs. 100,000"
```

### Python - Test with Mock Data
```python
from services.analysis_service import MOCK_RFP_ANALYSIS

result = MOCK_RFP_ANALYSIS
print(result.model_dump_json(indent=2))
```

### Python - Convert to JSON
```python
from services.analysis_service import analyze_rfp
import json

result = analyze_rfp(url)
json_str = result.model_dump_json()
json_obj = json.loads(json_str)
```

### TypeScript/React - Fetch Result
```typescript
const response = await fetch("/api/rfp/analyze", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ 
    url: "https://example.com/rfp.pdf",
    use_mock: false 
  })
});

const result = await response.json();
console.log(result.deadline);
```

### FastAPI - Test Endpoint
```python
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)
response = client.post(
    "/api/rfp/analyze",
    json={"url": "https://...", "use_mock": True}
)
assert response.status_code == 200
result = response.json()
```

---

## 🔧 Configuration Tweaks

### Change LLM Model
```python
# In services/analysis_service.py, RFPAnalysisConfig class
LLM_MODEL = "gpt-3.5-turbo"  # Faster, cheaper
```

### Increase Token Limit
```python
# In services/analysis_service.py, RFPAnalysisConfig class
MAX_TOKENS_FOR_LLM = 40000  # Larger documents
```

### Customize System Prompt
```python
# In services/analysis_service.py
def _build_system_prompt() -> str:
    return """Your custom instructions here..."""
```

### Change User-Agent
```python
# In services/analysis_service.py, RFPAnalysisConfig class
DEFAULT_USER_AGENT = "Your custom user agent"
```

---

## 📚 Documentation Map

```
Quick Start              → SETUP_RFP_ANALYSIS.md
Full Documentation      → RFP_ANALYSIS_README.md
Implementation Details  → IMPLEMENTATION_SUMMARY.md
Code Examples          → This file
API Reference          → FastAPI /docs endpoint
Testing Guide          → test_analysis.py
```

---

## 🚀 Deployment Checklist

- [ ] Set `OPENAI_API_KEY` environment variable
- [ ] Set `USE_MOCK_AI=false` in production
- [ ] Run `python test_analysis.py` - all pass
- [ ] Test with real URL: `/api/rfp/analyze`
- [ ] Check `/api/rfp/health` returns healthy
- [ ] Monitor `/api/rfp/config` for API key status
- [ ] Set up error logging/monitoring
- [ ] Configure CORS for frontend origin
- [ ] Set rate limiting (optional)
- [ ] Setup PDF cache cleanup (optional)

---

## 💡 Pro Tips

1. **Mock Mode Development**
   ```bash
   USE_MOCK_AI=true python main.py
   ```
   Test UI without API key

2. **Debug API Responses**
   ```bash
   curl http://localhost:8000/api/rfp/config | jq .
   ```
   Check configuration

3. **Test Scanned PDF Error**
   ```bash
   # Download a scanned PDF, then:
   curl -X POST http://localhost:8000/api/rfp/analyze-file \
     -F "file=@scanned.pdf"
   ```
   Should get 400 with "OCR required"

4. **Monitor Token Usage**
   ```python
   # In analyze_rfp_with_llm():
   print(f"Text length: {len(pdf_text)} chars")
   # ≈ text_length / 4 tokens
   ```

5. **Local Testing with Sample PDF**
   ```bash
   # Download any PDF, save as sample.pdf
   curl -X POST http://localhost:8000/api/rfp/analyze-file \
     -F "file=@sample.pdf" \
     -F "use_mock=true"
   ```

---

## 📞 Debug Endpoints

### Health Check
```bash
curl http://localhost:8000/api/rfp/health
# Returns: {"status": "healthy", "service": "rfp-analysis", ...}
```

### Config Inspection
```bash
curl http://localhost:8000/api/rfp/config
# Returns: {
#   "use_mock_ai": true,
#   "llm_model": "gpt-4-turbo-preview",
#   "openai_api_key_set": false,
#   ...
# }
```

### Main API Docs
```bash
# Swagger UI
http://localhost:8000/docs

# ReDoc
http://localhost:8000/redoc

# OpenAPI JSON
http://localhost:8000/openapi.json
```

---

## 🎓 Learning Path

1. **Start Here** → Read `SETUP_RFP_ANALYSIS.md`
2. **Try It** → Run `python test_analysis.py`
3. **Understand** → Read `RFP_ANALYSIS_README.md`
4. **Customize** → Edit `services/analysis_service.py`
5. **Integrate** → Use in React frontend
6. **Production** → Follow deployment checklist

---

**Version:** 1.0.0 | **Status:** ✅ Production Ready | **Updated:** Feb 2026
