"""
RFP Analysis Service

This module provides functionality to:
1. Download and extract text from RFP PDFs
2. Use LLM to analyze and extract structured information
3. Return a structured summary with key procurement details

Supports both real OpenAI API and mock mode for testing.
"""

import os
import re
import json
import logging
from typing import Optional, List
from datetime import datetime
from io import BytesIO
import tempfile

import requests
import pdfplumber
from pydantic import BaseModel, Field
import google.generativeai as genai
from google.generativeai.types import HarmCategory, HarmBlockThreshold
from dotenv import load_dotenv

# Load environment variables from .env early so config picks them up.
load_dotenv()

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# ============================================================================
# Pydantic Models
# ============================================================================

class RFPAnalysisResult(BaseModel):
    """
    Structured output from RFP analysis.
    All fields are required in the response from the LLM.
    """
    deadline: str = Field(
        ..., 
        description="Bid submission closing date in YYYY-MM-DD format"
    )
    specs_needed: List[str] = Field(
        default_factory=list,
        description="Key technical specifications required (e.g., 'Cryogenic tank 20 cu.m')"
    )
    summary: str = Field(
        ...,
        description="Concise 3-sentence executive summary of procurement"
    )
    expected_cost: str = Field(
        ...,
        description="Estimated Tender Value (ETV) or EMD amount"
    )
    extra_details: str = Field(
        default="",
        description="Special eligibility criteria, MSE exemptions, etc."
    )

    class Config:
        json_schema_extra = {
            "example": {
                "deadline": "2026-03-15",
                "specs_needed": ["Cryogenic tank 20 cu.m", "Welded stainless steel construction"],
                "summary": "ISRO Liquid Propulsion Systems Centre is procuring specialized "
                           "cryogenic storage equipment. The tender is open to Class-1 suppliers "
                           "with prior experience in aerospace applications.",
                "expected_cost": "Rs. 5,00,000 (EMD: Rs. 25,000)",
                "extra_details": "MSEs exempt from EMD. Class-1 Local Supplier preferred. "
                                 "Response only by online bid."
            }
        }


# ============================================================================
# Mock Data
# ============================================================================

MOCK_RFP_ANALYSIS: RFPAnalysisResult = RFPAnalysisResult(
    deadline="2026-04-30",
    specs_needed=[
        "Cryogenic tank capacity: 20 cu.m",
        "Rated operating pressure: 25 bar",
        "Inner vessel: Stainless steel 304L",
        "Insulation: Multi-layer reflective insulation",
        "Relief valve: Size 25mm with rupture disc",
        "Weighing tolerance: ±0.5% of total mass",
        "Certification: ASME Section VIII Division 1"
    ],
    summary=(
        "ISRO Liquid Propulsion Systems Centre invites bids for the procurement of a cryogenic "
        "storage system optimized for liquid hydrogen/oxygen storage. The system must meet "
        "ASME standards and include comprehensive testing and commissioning at the LPSC facility."
    ),
    expected_cost="Rs. 52,50,000 (EMD: Rs. 2,62,500, 5% of estimated cost)",
    extra_details=(
        "Eligibility: Class-1 suppliers with minimum 5 years experience in aerospace equipment supply. "
        "MSEs (Micro & Small Enterprises) exempted from EMD. Preference given to local suppliers. "
        "Bid submission only through e-Procurement portal (eproc.isro.gov.in). "
        "Technical specifications and compliance with ZPPP (Zero Private Placement Policy) mandatory."
    )
)


# ============================================================================
# Configuration
# ============================================================================

class RFPAnalysisConfig:
    """Configuration for RFP analysis"""
    
    # API Configuration
    GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY", "")
    USE_MOCK_AI = os.getenv("USE_MOCK_AI", "false").lower() == "true"
    
    # PDF Processing Configuration
    MAX_TOKENS_FOR_LLM = 20000  # Approximate token limit
    TOKENS_PER_CHAR = 0.25  # Rough estimate: 1 token ≈ 4 characters
    MAX_CHARS_FOR_LLM = int(MAX_TOKENS_FOR_LLM / TOKENS_PER_CHAR)  # ~80k chars
    PAGES_TO_KEEP_ENDS = 5  # Keep first N and last N pages
    
    # Request Configuration
    DEFAULT_USER_AGENT = (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
        "(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    )
    REQUEST_TIMEOUT = 30  # seconds
    
    # LLM Configuration
    LLM_MODEL = "gemini-2.0-flash"  # Google's latest model
    LLM_TEMPERATURE = 0.3  # Lower temperature for structured extraction


# ============================================================================
# PDF Extraction Functions
# ============================================================================

def detect_scanned_pdf(pdf_path: str) -> bool:
    """
    Detect if a PDF is image-only (scanned) with minimal text.
    
    Returns True if PDF appears to be scanned (contains mostly images, little text).
    """
    try:
        with pdfplumber.open(pdf_path) as pdf:
            total_text_length = 0
            for page in pdf.pages[:min(5, len(pdf.pages))]:  # Check first 5 pages
                text = page.extract_text() or ""
                total_text_length += len(text)
            
            # If we get very little text from first 5 pages, likely scanned
            avg_text_per_page = total_text_length / min(5, len(pdf.pages))
            is_scanned = avg_text_per_page < 100  # Threshold: less than 100 chars per page
            
            if is_scanned:
                logger.warning("PDF appears to be image-only (scanned). Text extraction minimal.")
            
            return is_scanned
    except Exception as e:
        logger.error(f"Error detecting if PDF is scanned: {e}")
        return False


def extract_text_from_pdf(pdf_path: str, optimize_length: bool = True) -> str:
    """
    Extract text from PDF using pdfplumber.
    
    Args:
        pdf_path: Path to the PDF file
        optimize_length: If True and text is too long, keep first and last N pages
    
    Returns:
        Extracted text from the PDF
        
    Raises:
        FileNotFoundError: If PDF file not found
        ValueError: If PDF is image-only
    """
    if not os.path.exists(pdf_path):
        raise FileNotFoundError(f"PDF file not found: {pdf_path}")
    
    # Check if scanned
    if detect_scanned_pdf(pdf_path):
        raise ValueError(
            "PDF appears to be image-only (scanned). OCR support not implemented. "
            "Please provide a text-based PDF or implement Tesseract OCR."
        )
    
    extracted_text = ""
    
    try:
        with pdfplumber.open(pdf_path) as pdf:
            logger.info(f"Extracting text from {len(pdf.pages)} pages...")
            
            # Extract text from all pages
            for i, page in enumerate(pdf.pages):
                page_text = page.extract_text() or ""
                extracted_text += f"\n--- Page {i+1} ---\n{page_text}"
            
            logger.info(f"Extracted {len(extracted_text)} characters from PDF")
    
    except Exception as e:
        logger.error(f"Error extracting text from PDF: {e}")
        raise ValueError(f"Failed to extract text from PDF: {str(e)}")
    
    # Optimize length if needed
    if optimize_length and len(extracted_text) > RFPAnalysisConfig.MAX_CHARS_FOR_LLM:
        extracted_text = _truncate_text_intelligent(extracted_text)
    
    return extracted_text


def _truncate_text_intelligent(text: str) -> str:
    """
    Intelligently truncate text by keeping first and last N pages.
    
    Assumes text includes page markers like "--- Page X ---"
    """
    lines = text.split('\n')
    page_markers = [i for i, line in enumerate(lines) if line.startswith('--- Page')]
    
    if len(page_markers) <= 2 * RFPAnalysisConfig.PAGES_TO_KEEP_ENDS:
        # Text is not that long, keep as is
        return text
    
    # Keep first N and last N pages
    keep_until = page_markers[RFPAnalysisConfig.PAGES_TO_KEEP_ENDS]
    keep_from = page_markers[-RFPAnalysisConfig.PAGES_TO_KEEP_ENDS]
    
    first_part = '\n'.join(lines[:keep_until])
    last_part = '\n'.join(lines[keep_from:])
    
    middle_note = (
        f"\n\n[... Content from pages "
        f"{RFPAnalysisConfig.PAGES_TO_KEEP_ENDS + 1} to "
        f"{len(page_markers) - RFPAnalysisConfig.PAGES_TO_KEEP_ENDS} omitted for token limit ...]\n\n"
    )
    
    optimized_text = first_part + middle_note + last_part
    logger.info(
        f"Optimized text length from {len(text)} to {len(optimized_text)} characters "
        f"by keeping first {RFPAnalysisConfig.PAGES_TO_KEEP_ENDS} and last "
        f"{RFPAnalysisConfig.PAGES_TO_KEEP_ENDS} pages"
    )
    
    return optimized_text


def download_pdf(url: str) -> str:
    """
    Download PDF from URL and save to temporary file.
    
    Args:
        url: URL to the PDF (e.g., from eproc.isro.gov.in)
    
    Returns:
        Path to the downloaded PDF file
        
    Raises:
        ValueError: If download fails or response is not valid PDF
    """
    try:
        logger.info(f"Downloading PDF from {url}")
        
        headers = {
            "User-Agent": RFPAnalysisConfig.DEFAULT_USER_AGENT
        }
        
        response = requests.get(
            url,
            headers=headers,
            timeout=RFPAnalysisConfig.REQUEST_TIMEOUT
        )
        response.raise_for_status()
        
        # Verify it's a PDF
        if response.headers.get('content-type', '').lower() != 'application/pdf':
            logger.warning(f"Response content-type: {response.headers.get('content-type')}")
        
        # Save to temporary file
        with tempfile.NamedTemporaryFile(delete=False, suffix='.pdf') as tmp_file:
            tmp_file.write(response.content)
            temp_path = tmp_file.name
        
        logger.info(f"PDF downloaded successfully: {temp_path}")
        return temp_path
    
    except requests.RequestException as e:
        logger.error(f"Failed to download PDF: {e}")
        raise ValueError(f"Failed to download PDF from {url}: {str(e)}")


# ============================================================================
# LLM Analysis Functions
# ============================================================================

def _build_system_prompt() -> str:
    """Build the system prompt for the LLM."""
    return """You are a Procurement Expert specializing in Government and Research Organization tenders.

Your task is to extract key information from a Tender/RFP (Request for Proposal) document and return a valid JSON object.

Extract the following information:
1. deadline: The bid submission closing date (in YYYY-MM-DD format)
2. specs_needed: List of key technical specifications and requirements
3. summary: A concise 2-3 sentence executive summary of what is being procured
4. expected_cost: The Estimated Tender Value (ETV) or EMD amount
5. extra_details: Any special eligibility criteria, MSE exemptions, supplier class requirements, etc.

IMPORTANT RULES:
- Always return a valid JSON object with exactly these 5 keys
- If a field is not found in the document, use a reasonable default or "Not specified"
- For deadline, if only month/year is given, use the last day of that month
- For specs_needed, return as a list of strings, each 5-15 words describing a requirement
- For expected_cost, include the currency and both ETV and EMD if available
- Be thorough but concise

Return ONLY the JSON object, no additional text."""


def _build_user_prompt(extracted_text: str) -> str:
    """Build the user prompt with the extracted PDF text."""
    return f"""Please analyze this tender document and extract the required information:

{extracted_text}

Return a JSON object with keys: deadline, specs_needed, summary, expected_cost, extra_details"""


async def analyze_rfp_data_with_llm(rfp_text: str, use_mock: bool = False) -> RFPAnalysisResult:
    """
    Analyze RFP data directly (without PDF) using Google Gemini.
    
    Args:
        rfp_text: Text representation of RFP data
        use_mock: If True, return mock data instead of calling LLM
    
    Returns:
        RFPAnalysisResult object with structured data
        
    Raises:
        ValueError: If LLM analysis fails or returns invalid JSON
    """
    
    # Use mock data if requested
    if use_mock or RFPAnalysisConfig.USE_MOCK_AI:
        logger.info("Using mock AI response for data analysis (USE_MOCK_AI=True)")
        return MOCK_RFP_ANALYSIS
    
    # Check for API key
    if not RFPAnalysisConfig.GOOGLE_API_KEY:
        logger.warning("GOOGLE_API_KEY not set. Falling back to mock mode.")
        return MOCK_RFP_ANALYSIS
    
    try:
        logger.info("Calling Google Gemini API for RFP data analysis...")
        
        # Configure Google API
        genai.configure(api_key=RFPAnalysisConfig.GOOGLE_API_KEY)
        
        # Create model instance
        model = genai.GenerativeModel(
            model_name=RFPAnalysisConfig.LLM_MODEL,
            generation_config={
                "temperature": RFPAnalysisConfig.LLM_TEMPERATURE,
                "top_p": 0.95,
                "top_k": 40,
                "max_output_tokens": 2048,
            },
            safety_settings=[
                {"category": HarmCategory.HARM_CATEGORY_HATE_SPEECH, "threshold": HarmBlockThreshold.BLOCK_NONE},
                {"category": HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, "threshold": HarmBlockThreshold.BLOCK_NONE},
                {"category": HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, "threshold": HarmBlockThreshold.BLOCK_NONE},
                {"category": HarmCategory.HARM_CATEGORY_HARASSMENT, "threshold": HarmBlockThreshold.BLOCK_NONE},
            ],
        )
        
        # Build prompt
        system_and_user_prompt = _build_system_prompt() + "\n\n" + _build_user_prompt(rfp_text)
        
        # Call the API
        response = model.generate_content(system_and_user_prompt, stream=False)
        response_text = response.text
        logger.info(f"Received response from Gemini: {len(response_text)} characters")
        
        # Parse JSON response
        try:
            json_str = response_text
            # If response contains markdown code blocks, extract the JSON
            if "```json" in response_text:
                json_str = response_text.split("```json")[1].split("```")[0].strip()
            elif "```" in response_text:
                json_str = response_text.split("```")[1].split("```")[0].strip()
            
            response_json = json.loads(json_str)
        except json.JSONDecodeError as e:
            logger.error(f"Failed to parse LLM response as JSON: {e}")
            logger.debug(f"Response text: {response_text}")
            raise ValueError(f"LLM returned invalid JSON: {str(e)}")
        
        # Validate and construct RFPAnalysisResult
        try:
            result = RFPAnalysisResult(**response_json)
            logger.info("Successfully created RFPAnalysisResult from Gemini response")
            return result
        except Exception as e:
            logger.error(f"Failed to validate RFPAnalysisResult: {e}")
            # Return a partial result with what we have
            return RFPAnalysisResult(
                deadline=response_json.get("deadline", "Not specified"),
                specs_needed=response_json.get("specs_needed", []),
                summary=response_json.get("summary", rfp_text[:200]),
                expected_cost=response_json.get("expected_cost", "Not specified"),
                extra_details=response_json.get("extra_details", "")
            )
    
    except Exception as e:
        logger.error(f"Unexpected error during LLM analysis: {e}")
        raise ValueError(f"Failed to analyze RFP: {str(e)}")


def analyze_rfp_with_llm(pdf_text: str, use_mock: bool = False) -> RFPAnalysisResult:
    """
    Analyze RFP using Google Gemini LLM.
    
    Args:
        pdf_text: Extracted text from the PDF
        use_mock: If True, return mock data instead of calling LLM
    
    Returns:
        RFPAnalysisResult object with structured data
        
    Raises:
        ValueError: If LLM analysis fails or returns invalid JSON
    """
    
    # Use mock data if requested
    if use_mock or RFPAnalysisConfig.USE_MOCK_AI:
        logger.info("Using mock AI response (USE_MOCK_AI=True)")
        return MOCK_RFP_ANALYSIS
    
    # Check for API key
    if not RFPAnalysisConfig.GOOGLE_API_KEY:
        logger.warning("GOOGLE_API_KEY not set. Falling back to mock mode.")
        return MOCK_RFP_ANALYSIS
    
    try:
        logger.info("Calling Google Gemini API for RFP analysis...")
        
        # Configure Google API
        genai.configure(api_key=RFPAnalysisConfig.GOOGLE_API_KEY)
        
        # Create model instance
        model = genai.GenerativeModel(
            model_name=RFPAnalysisConfig.LLM_MODEL,
            generation_config={
                "temperature": RFPAnalysisConfig.LLM_TEMPERATURE,
                "top_p": 0.95,
                "top_k": 40,
                "max_output_tokens": 2048,
            },
            safety_settings=[
                {"category": HarmCategory.HARM_CATEGORY_HATE_SPEECH, "threshold": HarmBlockThreshold.BLOCK_NONE},
                {"category": HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, "threshold": HarmBlockThreshold.BLOCK_NONE},
                {"category": HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, "threshold": HarmBlockThreshold.BLOCK_NONE},
                {"category": HarmCategory.HARM_CATEGORY_HARASSMENT, "threshold": HarmBlockThreshold.BLOCK_NONE},
            ],
        )
        
        # Build messages
        messages = [
            {
                "role": "user",
                "parts": [_build_system_prompt() + "\n\n" + _build_user_prompt(pdf_text)]
            }
        ]
        
        # Call the API
        response = model.generate_content(messages[0]["parts"][0], stream=False)
        response_text = response.text
        logger.info(f"Received response from Gemini: {len(response_text)} characters")
        
        # Parse JSON response
        try:
            # Try to extract JSON from response
            json_str = response_text
            # If response contains markdown code blocks, extract the JSON
            if "```json" in response_text:
                json_str = response_text.split("```json")[1].split("```")[0].strip()
            elif "```" in response_text:
                json_str = response_text.split("```")[1].split("```")[0].strip()
            
            response_json = json.loads(json_str)
        except json.JSONDecodeError as e:
            logger.error(f"Failed to parse LLM response as JSON: {e}")
            logger.debug(f"Response text: {response_text}")
            raise ValueError(f"LLM returned invalid JSON: {str(e)}")
        
        # Validate and construct RFPAnalysisResult
        try:
            result = RFPAnalysisResult(**response_json)
            logger.info("Successfully created RFPAnalysisResult from LLM response")
            return result
        except Exception as e:
            logger.error(f"Failed to validate RFPAnalysisResult: {e}")
            raise ValueError(f"LLM response missing required fields: {str(e)}")
    
    except Exception as e:
        logger.error(f"Unexpected error during LLM analysis: {e}")
        raise ValueError(f"Failed to analyze RFP: {str(e)}")


# ============================================================================
# Main Analysis Function
# ============================================================================

def analyze_rfp(
    source: str,
    is_url: bool = True,
    use_mock: bool = False
) -> RFPAnalysisResult:
    """
    Analyze an RFP document end-to-end.
    
    Args:
        source: Either a URL to a PDF or a local file path
        is_url: If True, treat source as URL and download; if False, treat as file path
        use_mock: If True, return mock data without processing
    
    Returns:
        RFPAnalysisResult object with structured analysis
        
    Raises:
        FileNotFoundError: If local file not found
        ValueError: If PDF is scanned, malformed, or analysis fails
    """
    
    temp_file_path = None
    
    try:
        # Step 1: Download or load PDF
        if is_url:
            pdf_path = download_pdf(source)
            temp_file_path = pdf_path
        else:
            pdf_path = source
        
        # Step 2: Extract text from PDF
        extracted_text = extract_text_from_pdf(pdf_path)
        
        # Step 3: Analyze with LLM
        result = analyze_rfp_with_llm(extracted_text, use_mock=use_mock)
        
        return result
    
    finally:
        # Clean up temporary file if created
        if temp_file_path and os.path.exists(temp_file_path):
            try:
                os.remove(temp_file_path)
                logger.info(f"Cleaned up temporary file: {temp_file_path}")
            except Exception as e:
                logger.warning(f"Failed to clean up temporary file: {e}")


# ============================================================================
# Utility Functions
# ============================================================================

def validate_deadline(deadline_str: str) -> str:
    """
    Validate and normalize deadline to YYYY-MM-DD format.
    
    Args:
        deadline_str: Deadline string in various formats
    
    Returns:
        Normalized deadline in YYYY-MM-DD format
    """
    # Common date patterns
    patterns = [
        (r'(\d{2}[-/]\d{2}[-/]\d{4})', '%d-%m-%Y'),  # DD-MM-YYYY
        (r'(\d{4}[-/]\d{2}[-/]\d{2})', '%Y-%m-%d'),  # YYYY-MM-DD
        (r'(\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4})', '%d %b %Y'),  # DD Mon YYYY
    ]
    
    for pattern, fmt in patterns:
        match = re.search(pattern, deadline_str, re.IGNORECASE)
        if match:
            try:
                date_obj = datetime.strptime(match.group(1), fmt)
                return date_obj.strftime('%Y-%m-%d')
            except ValueError:
                continue
    
    return deadline_str  # Return as-is if normalization fails


if __name__ == "__main__":
    # Example usage
    logger.info("RFP Analysis Service loaded")
