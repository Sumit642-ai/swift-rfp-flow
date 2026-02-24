from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routers import scraper, analysis

app = FastAPI(title="RIFTO API", version="1.0.0")

# CORS configuration for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://rifto.vercel.app",
        "http://localhost:5173",
        "http://localhost:3000",
        "http://localhost:8080"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(scraper.router, prefix="/api", tags=["scraper"])
app.include_router(analysis.router)

@app.get("/")
def read_root():
    return {"message": "RIFTO API is running", "version": "1.0.0"}

@app.get("/health")
def health_check():
    return {"status": "healthy"}
