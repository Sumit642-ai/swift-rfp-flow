# Backend Setup - Python 3.14 Compatibility

## Issue Resolved

The original error was caused by incompatibility between **Python 3.14** and older versions of FastAPI/Pydantic.

### Root Cause
- Python 3.14 is very new (released recently)
- Older Pydantic versions (1.x) don't support Python 3.14
- `pydantic-core` requires Rust compilation for older versions

### Solution Implemented
Upgraded to the latest package versions with Python 3.14 support:

```
fastapi==0.128.7
uvicorn==0.40.0  
pydantic==2.12.5 (v2! no Rust needed)
pydantic-core==2.41.5 (pre-built wheel for Python 3.14)
beautifulsoup4==4.12.2
python-multipart==0.0.6
httpx==0.25.2
```

## Installation Steps

1. **Uninstall old versions:**
   ```powershell
   python -m pip uninstall -y fastapi uvicorn pydantic pydantic-core
   ```

2. **Install latest versions:**
   ```powershell
   python -m pip install --no-cache-dir fastapi uvicorn beautifulsoup4 python-multipart httpx
   ```

3. **Start the server:**
   ```powershell
   cd backend
   python -m uvicorn main:app --reload --host 0.0.0.0 --port 8000
   ```

## Server Status

✅ FastAPI Backend: **http://localhost:8000**  
✅ API Documentation: **http://localhost:8000/docs**  
✅ ReDoc: **http://localhost:8000/redoc**

## Testing the API

### Test Health Endpoint
```powershell
curl http://localhost:8000/health
```

### Test RFP Scraper
```powershell
curl http://localhost:8000/api/scan-portals
```

## Important Notes

- **Python 3.14** requires the latest package versions
- Using **Pydantic v2** (not v1) for Python 3.14 compatibility
- All pre-built wheels available - no Rust compilation needed
- `uvicorn.exe` is in your Python Scripts folder - add to PATH if you want to use `uvicorn` directly

## Alternative: Use Python 3.11 or 3.12

If you encounter issues with Python 3.14, consider using **Python 3.11** or **3.12** which have better package ecosystem support:

1. Download Python 3.11/3.12 from python.org
2. Create a virtual environment:
   ```powershell
   python -m venv venv
   .\venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   ```
