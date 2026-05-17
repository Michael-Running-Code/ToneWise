# ToneWise

ToneWise is an Outlook add-in MVP that helps users understand the current email before replying.

The main product is the Outlook task pane at `/static/taskpane.html`. The older paste-in browser demo still exists at `/` for quick backend testing.

## What it does

- Adds an Outlook ribbon button called **Analyze Email**
- Opens a task pane inside Outlook
- Reads the currently open email with Office.js
- Sends the current email text to the FastAPI backend
- Returns sender objective, next step, urgency, consequences, people affected, relationship impact, and a suggested reply
- Falls back to a mock response when `OPENAI_API_KEY` is missing

## Tech stack

- Outlook add-in: Office.js task pane
- Backend: Python FastAPI
- Frontend: plain HTML, CSS, and vanilla JavaScript
- AI: OpenAI API when configured
- No database, login, payment, or quota yet

## Setup

1. Create a virtual environment
   ```bash
   python -m venv .venv
   ```

2. Activate it
   ```powershell
   .\.venv\Scripts\Activate.ps1
   ```

3. Install requirements
   ```bash
   pip install -r requirements.txt
   ```

4. Copy `.env.example` to `.env`
   ```powershell
   copy .env.example .env
   ```

5. Add your OpenAI key to `.env` if you want real analysis
   ```text
   OPENAI_API_KEY=your-openai-api-key-here
   ```

6. Run the backend
   ```bash
   uvicorn app.main:app --reload
   ```

7. Browser demo
   ```text
   http://127.0.0.1:8000/
   ```

## Outlook add-in

See `README_OUTLOOK_ADDIN.md` for sideloading and HTTPS development setup.

## Privacy

Version 1 reads only the current email item selected/opened by the user. The backend processes email content for the current request only. It does not save email content and should not log full email bodies.
