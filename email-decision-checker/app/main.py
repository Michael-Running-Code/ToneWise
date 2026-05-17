import logging
from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.ai_analyzer import analyze_email
from app.schemas import AnalyzeEmailRequest, AnalyzeEmailResponse

LOG = logging.getLogger("email_decision_checker")

BASE_DIR = Path(__file__).resolve().parent
STATIC_DIR = BASE_DIR / "static"

app = FastAPI(
    title="ToneWise API",
    description="Backend for the ToneWise Outlook add-in MVP.",
    version="0.1.0",
)

# Development CORS for Outlook task panes served from localhost, ngrok, or
# another HTTPS tunnel. The API does not store email content and should not log
# full message bodies.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)

app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")


@app.get("/", response_class=FileResponse)
def root() -> FileResponse:
    """Serve the paste-in browser demo page."""
    return FileResponse(STATIC_DIR / "index.html")


@app.post("/api/analyze-email", response_model=AnalyzeEmailResponse)
def analyze_email_endpoint(payload: AnalyzeEmailRequest) -> Any:
    """Analyze the email and return a structured decision checklist."""
    if not payload.email_content.strip():
        raise HTTPException(status_code=422, detail="Email content cannot be empty.")

    try:
        # Privacy: process the current request only. Do not persist or log full
        # email content from Outlook or the browser demo.
        response = analyze_email(
            email_content=payload.email_content.strip(),
            analysis_mode=payload.analysis_mode,
            draft_reply=payload.draft_reply.strip() if payload.draft_reply else None,
        )
        return response
    except Exception as exc:
        LOG.exception("Failed to analyze email")
        raise HTTPException(status_code=500, detail="Unable to analyze email at this time.")
