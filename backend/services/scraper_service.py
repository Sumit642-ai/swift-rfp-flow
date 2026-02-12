import asyncio
import os
from datetime import datetime
from typing import List
from bs4 import BeautifulSoup
from models.rfp import RFPData
from services.relevance_engine import calculate_relevance
import httpx

# ISRO e-procurement website
ISRO_URL = "https://eproc.isro.gov.in/home.html"
PDF_STORAGE_DIR = "downloaded_pdfs"

# Create PDF storage directory if it doesn't exist
if not os.path.exists(PDF_STORAGE_DIR):
    os.makedirs(PDF_STORAGE_DIR)


async def download_pdf(pdf_url: str, filename: str) -> bool:
    """
    Downloads a PDF from the given URL and saves it locally.
    """
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.get(pdf_url)
            response.raise_for_status()
            
            filepath = os.path.join(PDF_STORAGE_DIR, filename)
            with open(filepath, 'wb') as f:
                f.write(response.content)
            return True
    except Exception as e:
        print(f"Failed to download PDF from {pdf_url}: {str(e)}")
        return False


async def scrape_procurement_portals() -> List[RFPData]:
    """
    Scrapes ISRO e-procurement portal for RFP opportunities.
    Fetches only the top 5 most recent tenders.
    """
    rfp_list = []
    
    try:
        # Fetch the ISRO homepage
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.get(ISRO_URL)
            response.raise_for_status()
            
            html_content = response.text
            
        # Parse the HTML
        soup = BeautifulSoup(html_content, 'html.parser')
        
        # Look for tender listings - ISRO uses table structure
        tender_items = []
        
        # Method 1: Look for table rows (common in government portals)
        table_rows = soup.find_all('tr')
        if table_rows and len(table_rows) > 1:
            # Skip header row
            for row in table_rows[1:]:
                cols = row.find_all('td')
                if len(cols) >= 2:
                    tender_items.append(row)
        
        # Method 2: Look for divs with tender/RFP class names
        if not tender_items:
            tender_items = soup.find_all(['div', 'article'], class_=lambda x: x and any(
                keyword in x.lower() for keyword in ['tender', 'rfp', 'item', 'bid']
            ))
        
        # Limit to top 5 items and process
        tender_items = tender_items[:5]
        
        for idx, item in enumerate(tender_items, start=1):
            try:
                # Extract text content
                text_content = item.get_text(strip=True)
                
                if len(text_content) < 10:  # Skip very short items
                    continue
                
                # Split text by common delimiters
                lines = [line.strip() for line in text_content.split('\n') if line.strip()]
                
                # Extract title and clean it
                raw_title = lines[0] if lines else f"ISRO Tender {idx}"
                
                # Try to extract a cleaner title by removing tender codes and dates
                import re
                
                # Pattern to find the actual description part
                # Skip the tender code (mix of letters/numbers) and find the description
                # Example: SA202500218401SACFabrication testing... -> Fabrication testing
                cleaned = re.sub(r'^[A-Z0-9]{20,}', '', raw_title)  # Remove tender codes
                cleaned = re.sub(r'\d{2}-\w+-\d{4}.*', '', cleaned)  # Remove dates onwards
                cleaned = re.sub(r'\d{2}:\d{2}.*', '', cleaned)  # Remove times onwards
                cleaned = cleaned.replace('Tender Document', '').replace('View', '').strip()
                
                # If cleaning resulted in nothing, try a different approach
                if not cleaned or len(cleaned) < 5:
                    # Find the first alphabetic sequence
                    match = re.search(r'[A-Z][a-zA-Z\s]+', raw_title)
                    cleaned = match.group(0) if match else raw_title
                
                # Final cleanup
                title = cleaned[:100].strip() if cleaned else f"ISRO Tender {idx}"
                title = re.sub(r'\s+', ' ', title)  # Remove multiple spaces
                
                # Look for PDF links in the item
                pdf_links = item.find_all('a', href=lambda x: x and '.pdf' in x.lower())
                pdf_url = None
                pdf_filename = None
                
                if pdf_links:
                    pdf_link = pdf_links[0]
                    pdf_url = pdf_link.get('href')
                    
                    if pdf_url:
                        # Handle relative URLs
                        if pdf_url.startswith('/'):
                            pdf_url = "https://eproc.isro.gov.in" + pdf_url
                        elif not pdf_url.startswith('http'):
                            pdf_url = "https://eproc.isro.gov.in/" + pdf_url
                        
                        # Extract filename from URL
                        pdf_filename = pdf_url.split('/')[-1]
                        if not pdf_filename.endswith('.pdf'):
                            pdf_filename = f"isro_tender_{idx}.pdf"
                        
                        # Download the PDF
                        success = await download_pdf(pdf_url, pdf_filename)
                        if not success:
                            pdf_url = None
                            pdf_filename = None
                
                # Extract basic information
                client = "ISRO (Indian Space Research Organisation)"
                sector = "Aerospace & Space"
                deadline = get_approximate_deadline(text_content)
                
                # Calculate relevance
                relevance_score = calculate_relevance(title, sector)
                
                if relevance_score > 0.8:
                    relevance_label = "High"
                elif relevance_score > 0.5:
                    relevance_label = "Medium"
                else:
                    relevance_label = "Low"
                
                # Create RFP data object
                rfp_data = RFPData(
                    id=str(idx),
                    client=client,
                    title=title,
                    sector=sector,
                    deadline=deadline,
                    relevance_score=round(relevance_score, 2),
                    relevance_label=relevance_label,
                    pdf_url=pdf_url,
                    pdf_filename=pdf_filename
                )
                
                rfp_list.append(rfp_data)
                
            except Exception as e:
                print(f"Error processing tender item {idx}: {str(e)}")
                continue
        
        # If no items found, return a helpful message
        if not rfp_list:
            print("No tender items found. The website structure may have changed.")
        
        return rfp_list
        
    except httpx.HTTPError as e:
        print(f"Failed to fetch ISRO website: {str(e)}")
        return []
    except Exception as e:
        print(f"Error during web scraping: {str(e)}")
        return []


def get_approximate_deadline(text: str) -> str:
    """
    Attempts to extract deadline from text content.
    Falls back to a default date if not found.
    """
    # Look for common date patterns
    import re
    
    # Pattern for dates like "2026-02-28", "02-28-2026", "28/02/2026", etc.
    date_pattern = r'\d{1,4}[-/]\d{1,2}[-/]\d{1,4}'
    matches = re.findall(date_pattern, text)
    
    if matches:
        # Return the first match found
        date_str = matches[0]
        # Normalize to YYYY-MM-DD format if possible
        try:
            parts = re.split(r'[-/]', date_str)
            if len(parts) == 3:
                # Try different date formats
                for fmt in ['%d-%m-%Y', '%d/%m/%Y', '%Y-%m-%d', '%Y/%m/%d']:
                    try:
                        parsed_date = datetime.strptime(date_str, fmt)
                        return parsed_date.strftime('%Y-%m-%d')
                    except ValueError:
                        continue
                return date_str
        except:
            return date_str
    
    # Default fallback deadline (30 days from now)
    from datetime import timedelta
    default_deadline = (datetime.now() + timedelta(days=30)).strftime('%Y-%m-%d')
    return default_deadline
