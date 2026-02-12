from fastapi import APIRouter, HTTPException
from typing import List
from models.rfp import RFPData
from services.scraper_service import scrape_procurement_portals

router = APIRouter()

@router.get("/scan-portals", response_model=List[RFPData])
async def scan_portals():
    """
    Endpoint to trigger the web scraper and fetch RFP data from public procurement portals.
    Returns a list of RFP opportunities with relevance scores.
    """
    try:
        rfp_data = await scrape_procurement_portals()
        return rfp_data
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Scraping failed: {str(e)}")
