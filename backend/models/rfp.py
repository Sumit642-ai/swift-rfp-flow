from pydantic import BaseModel
from typing import Literal, Optional

class RFPData(BaseModel):
    """Model representing an RFP opportunity from procurement portals"""
    id: str
    client: str
    title: str
    sector: str
    deadline: str
    relevance_score: float
    relevance_label: Literal["High", "Medium", "Low"]
    pdf_url: Optional[str] = None
    pdf_filename: Optional[str] = None
