"""
FastAPI Router for RFP Analysis Endpoint

Provides the `/analyze-rfp` endpoint for analyzing tender documents.
"""

import logging
from typing import Optional
from pydantic import BaseModel, Field, HttpUrl
from fastapi import APIRouter, HTTPException, UploadFile, File, Form

from services.analysis_service import (
    RFPAnalysisResult,
    analyze_rfp,
    RFPAnalysisConfig
)

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Create router
router = APIRouter(prefix="/api/rfp", tags=["RFP Analysis"])


# ============================================================================
# Request/Response Models
# ============================================================================

class RFPAnalysisRequest(BaseModel):
    """Request model for RFP analysis endpoint"""
    
    url: Optional[HttpUrl] = Field(
        None,
        description="URL to the RFP PDF (e.g., from eproc.isro.gov.in)"
    )
    use_mock: bool = Field(
        default=False,
        description="If True, return mock data without processing the actual PDF"
    )
    
    class Config:
        json_schema_extra = {
            "example": {
                "url": "https://eproc.isro.gov.in/tenders/document/xyz.pdf",
                "use_mock": False
            }
        }


class RFPAnalysisErrorResponse(BaseModel):
    """Error response model"""
    
    error: str = Field(..., description="Error message")
    error_type: str = Field(..., description="Type of error")
    details: Optional[str] = Field(None, description="Additional error details")


class RFPDataRequest(BaseModel):
    """Request model for RFP data analysis endpoint"""
    
    title: str = Field(..., description="RFP title/name")
    client: str = Field(..., description="Organization issuing the RFP")
    sector: str = Field(..., description="Industry/sector")
    deadline: str = Field(..., description="Bid closing date")
    value: Optional[str] = Field(None, description="Estimated value")
    description: Optional[str] = Field(None, description="Additional description")
    
    class Config:
        json_schema_extra = {
            "example": {
                "title": "ISRO Satellite Communication Project",
                "client": "ISRO",
                "sector": "Space & Satellites",
                "deadline": "2024-12-31",
                "value": "₹50 Cr",
                "description": "Development of satellite communication system"
            }
        }


# ============================================================================
# Endpoints
# ============================================================================

@router.post(
    "/analyze",
    response_model=RFPAnalysisResult,
    responses={
        400: {
            "model": RFPAnalysisErrorResponse,
            "description": "Bad request (e.g., scanned PDF, invalid URL)"
        },
        500: {
            "model": RFPAnalysisErrorResponse,
            "description": "Internal server error"
        }
    },
    summary="Analyze an RFP Document",
    description=(
        "Accepts an RFP document URL, downloads and extracts text, "
        "then analyzes it using an LLM to extract structured information."
    )
)
async def analyze_rfp_endpoint(request: RFPAnalysisRequest) -> RFPAnalysisResult:
    """
    Analyze an RFP document and extract key procurement information.
    
    **Steps:**
    1. Download PDF from provided URL (with proper headers for eproc.isro.gov.in)
    2. Extract text using pdfplumber
    3. Optimize length if needed (keep first/last 5 pages if >20k tokens)
    4. Analyze with OpenAI LLM to extract: deadline, specs, summary, cost, eligibility
    
    **Returns:**
    - deadline: Bid submission closing date (YYYY-MM-DD)
    - specs_needed: List of technical requirements
    - summary: Executive summary
    - expected_cost: Estimated Tender Value or EMD
    - extra_details: Eligibility criteria and special notes
    
    **Error Handling:**
    - Returns 400 if PDF is scanned (OCR required)
    - Returns 400 if URL is invalid or download fails
    - Returns 500 if LLM analysis fails
    - Falls back to mock mode if no OpenAI API key is configured
    """
    
    try:
        # Validate request
        if not request.url:
            raise HTTPException(
                status_code=400,
                detail="Either 'url' must be provided"
            )
        
        url_str = str(request.url)
        logger.info(f"Analyzing RFP from URL: {url_str}")
        
        # Perform analysis
        result = analyze_rfp(
            source=url_str,
            is_url=True,
            use_mock=request.use_mock
        )
        
        logger.info(f"Successfully analyzed RFP. Deadline: {result.deadline}")
        return result
    
    except ValueError as e:
        error_msg = str(e)
        
        # Specific error for scanned PDFs
        if "OCR" in error_msg or "image-only" in error_msg:
            logger.warning(f"Scanned PDF detected: {error_msg}")
            raise HTTPException(
                status_code=400,
                detail={
                    "error": "Scanned PDF detected - OCR required",
                    "error_type": "SCANNED_PDF",
                    "details": "The provided PDF appears to be image-only (scanned). "
                               "OCR support is not implemented. Please provide a text-based PDF."
                }
            )
        
        # Generic validation error
        logger.error(f"Validation error: {error_msg}")
        raise HTTPException(
            status_code=400,
            detail={
                "error": error_msg,
                "error_type": "VALIDATION_ERROR"
            }
        )
    
    except Exception as e:
        error_msg = str(e)
        logger.error(f"Unexpected error during RFP analysis: {error_msg}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail={
                "error": "Failed to analyze RFP",
                "error_type": "ANALYSIS_ERROR",
                "details": error_msg
            }
        )


@router.post(
    "/analyze-file",
    response_model=RFPAnalysisResult,
    summary="Analyze an uploaded RFP file",
    description="Upload a PDF file directly and analyze it"
)
async def analyze_rfp_file(
    file: UploadFile = File(..., description="RFP PDF file"),
    use_mock: bool = Form(default=False, description="Use mock data if True")
) -> RFPAnalysisResult:
    """
    Analyze an uploaded RFP PDF file.
    
    **Parameters:**
    - file: PDF file to analyze (multipart/form-data)
    - use_mock: Return mock data without processing (optional)
    
    **Returns:** Same as /analyze endpoint
    """
    
    if not file.filename.lower().endswith('.pdf'):
        raise HTTPException(
            status_code=400,
            detail="File must be a PDF"
        )
    
    try:
        import tempfile
        import os
        
        # Save uploaded file to temporary location
        with tempfile.NamedTemporaryFile(delete=False, suffix='.pdf') as tmp_file:
            contents = await file.read()
            tmp_file.write(contents)
            temp_path = tmp_file.name
        
        logger.info(f"Analyzing uploaded file: {file.filename}")
        
        try:
            # Analyze the uploaded file
            result = analyze_rfp(
                source=temp_path,
                is_url=False,
                use_mock=use_mock
            )
            
            return result
        
        finally:
            # Clean up
            if os.path.exists(temp_path):
                os.remove(temp_path)
    
    except ValueError as e:
        error_msg = str(e)
        
        if "OCR" in error_msg or "image-only" in error_msg:
            logger.warning(f"Scanned PDF: {error_msg}")
            raise HTTPException(
                status_code=400,
                detail={
                    "error": "Scanned PDF detected - OCR required",
                    "error_type": "SCANNED_PDF"
                }
            )
        
        logger.error(f"Validation error: {error_msg}")
        raise HTTPException(
            status_code=400,
            detail={
                "error": error_msg,
                "error_type": "VALIDATION_ERROR"
            }
        )
    
    except Exception as e:
        logger.error(f"Error analyzing uploaded file: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail={
                "error": "Failed to analyze RFP",
                "error_type": "ANALYSIS_ERROR"
            }
        )


@router.post(
    "/analyze-data",
    response_model=RFPAnalysisResult,
    summary="Analyze RFP Data Directly",
    description="Analyze RFP from structured data (no PDF needed)"
)
async def analyze_rfp_data(request: RFPDataRequest) -> RFPAnalysisResult:
    """
    Analyze an RFP based on structured data fields.
    
    **Parameters:**
    - title: RFP title/name
    - client: Organization issuing the RFP
    - sector: Industry/sector
    - deadline: Bid closing date
    - value: Estimated value (optional)
    - description: Additional description (optional)
    
    **Returns:** RFPAnalysisResult with structured analysis
    """
    
    try:
        from services.analysis_service import analyze_rfp_data_with_llm
        
        logger.info(f"Analyzing RFP: {request.title}")
        
        # Construct RFP text for analysis
        rfp_text = f"""
RFP Details:
Title: {request.title}
Client: {request.client}
Sector: {request.sector}
Deadline: {request.deadline}
Estimated Value: {request.value or 'Not specified'}
Description: {request.description or 'No additional description provided'}
"""
        
        # Analyze with LLM
        result = await analyze_rfp_data_with_llm(rfp_text)
        
        logger.info(f"Successfully analyzed RFP: {request.title}")
        return result
    
    except Exception as e:
        logger.error(f"Error analyzing RFP data: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail={
                "error": str(e),
                "error_type": "ANALYSIS_ERROR"
            }
        )


@router.get(
    "/config",
    summary="Get RFP Analysis Configuration",
    description="Returns current configuration for debugging"
)
async def get_config():
    """
    Get current RFP analysis configuration.
    
    Useful for debugging to verify settings like USE_MOCK_AI, LLM_MODEL, etc.
    """
    return {
        "use_mock_ai": RFPAnalysisConfig.USE_MOCK_AI,
        "max_chars_for_llm": RFPAnalysisConfig.MAX_CHARS_FOR_LLM,
        "max_tokens_for_llm": RFPAnalysisConfig.MAX_TOKENS_FOR_LLM,
        "pages_to_keep_ends": RFPAnalysisConfig.PAGES_TO_KEEP_ENDS,
        "llm_model": RFPAnalysisConfig.LLM_MODEL,
        "llm_temperature": RFPAnalysisConfig.LLM_TEMPERATURE,
        "openai_api_key_set": bool(RFPAnalysisConfig.OPENAI_API_KEY),
    }


# Health check
@router.get("/health", summary="Health Check")
async def health_check():
    """Check if the RFP analysis service is available"""
    return {
        "status": "healthy",
        "service": "rfp-analysis",
        "mock_mode_enabled": RFPAnalysisConfig.USE_MOCK_AI
    }
