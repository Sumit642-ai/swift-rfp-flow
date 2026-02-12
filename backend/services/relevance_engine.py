import re
from typing import Dict, List

# Define keyword categories with associated weights
RELEVANCE_KEYWORDS: Dict[str, List[str]] = {
    "high_priority": ["construction", "software", "electrical", "infrastructure", "cloud", "modernization"],
    "medium_priority": ["installation", "development", "upgrade", "migration", "monitoring"],
    "sector_match": ["grid", "power", "energy", "technology", "building", "transmission"]
}

# Weight configuration
WEIGHTS = {
    "high_priority": 0.4,
    "medium_priority": 0.3,
    "sector_match": 0.2,
    "sector_bonus": 0.1
}

# Preferred sectors
PREFERRED_SECTORS = ["Software", "Infrastructure", "Electrical", "Construction"]

def calculate_relevance(title: str, sector: str) -> float:
    """
    Calculates a relevance score (0.0 to 1.0) based on keyword matching in title and sector.
    
    Args:
        title: The RFP title
        sector: The RFP sector/category
    
    Returns:
        float: Relevance score between 0.0 and 1.0
    """
    score = 0.0
    title_lower = title.lower()
    sector_lower = sector.lower()
    
    # Check high priority keywords
    high_priority_matches = sum(
        1 for keyword in RELEVANCE_KEYWORDS["high_priority"] 
        if keyword in title_lower or keyword in sector_lower
    )
    if high_priority_matches > 0:
        score += WEIGHTS["high_priority"] * min(high_priority_matches / 2, 1.0)
    
    # Check medium priority keywords
    medium_priority_matches = sum(
        1 for keyword in RELEVANCE_KEYWORDS["medium_priority"] 
        if keyword in title_lower
    )
    if medium_priority_matches > 0:
        score += WEIGHTS["medium_priority"] * min(medium_priority_matches / 2, 1.0)
    
    # Check sector-specific keywords
    sector_matches = sum(
        1 for keyword in RELEVANCE_KEYWORDS["sector_match"] 
        if keyword in title_lower
    )
    if sector_matches > 0:
        score += WEIGHTS["sector_match"] * min(sector_matches / 2, 1.0)
    
    # Sector preference bonus
    if sector in PREFERRED_SECTORS:
        score += WEIGHTS["sector_bonus"]
    
    # Ensure score is within bounds
    return min(max(score, 0.0), 1.0)
