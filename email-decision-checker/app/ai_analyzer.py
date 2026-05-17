import json
import logging
import os
from typing import Any, Dict, Optional

from dotenv import load_dotenv
from openai import OpenAI

LOG = logging.getLogger("email_decision_checker.ai")

load_dotenv()

OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")
client = OpenAI(api_key=OPENAI_API_KEY) if OPENAI_API_KEY else None

SYSTEM_PROMPT = (
    "You are an email decision-support assistant. Your job is to help the user understand workplace "
    "or professional emails before replying. Do not overreact. Do not create drama. Be practical, calm, "
    "and professional. Use UK workplace tone and simple English. Focus on objective, next action, consequence, "
    "people affected, and relationship impact. If the user provides a draft reply, check whether it is too "
    "emotional, too long, unclear, defensive, rude, or missing the main answer. Always return valid JSON only. "
    "Do not include markdown."
)

DEFAULT_RESPONSE = {
    "sender_objective": "The sender wants a clear decision or update related to the topic in the email.",
    "user_next_step": "Review the request, decide whether you can respond now, and reply with a concise professional answer.",
    "urgency": {
        "level": "medium",
        "reason": "The message needs a response soon, but it does not appear to be an emergency."
    },
    "consequences": {
        "if_reply_well": "The sender will feel informed and the issue can move forward smoothly.",
        "if_reply_poorly": "The sender may be confused, frustrated or ask for clarification, which delays progress.",
        "if_delay": "Delaying may cause the sender to wait and may slow the project or decision-making.",
        "if_ignore": "Ignoring the email may harm your professional reputation and create follow-up pressure."
    },
    "people_affected": [
        "You",
        "The sender",
        "Your team or project stakeholders"
    ],
    "relationship_impact": {
        "risk_level": "low",
        "explanation": "A calm and prompt response should keep the relationship stable."
    },
    "suggested_reply": "Reply with a short professional message, acknowledge the request, and explain the next step or timing.",
    "reply_check": {
        "tone_risk": "The draft seems safely professional if kept calm and factual.",
        "missing_information": "No major information missing, but make sure you answer the core request clearly.",
        "improved_reply": "Keep your reply short, polite and direct. Confirm the request and provide a clear next step."
    }
}


def _extract_json(text: str) -> Dict[str, Any]:
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        start = text.find("{")
        end = text.rfind("}")
        if start != -1 and end != -1 and end > start:
            try:
                return json.loads(text[start:end + 1])
            except json.JSONDecodeError:
                pass
    raise ValueError("Unable to parse JSON from model output")


def _build_prompt(email_content: str, analysis_mode: str, draft_reply: Optional[str]) -> str:
    prompt = [
        {
            "role": "system",
            "content": SYSTEM_PROMPT,
        },
        {
            "role": "user",
            "content": (
                f"Analyze this email with analysis_mode={analysis_mode}. "
                f"Email content:\n{email_content}\n"
            ),
        },
    ]
    if draft_reply:
        prompt.append(
            {
                "role": "user",
                "content": f"Draft reply:\n{draft_reply}\nPlease include a reply_check section about tone, missing information, and improved wording.",
            }
        )
    else:
        prompt.append(
            {
                "role": "user",
                "content": "If no draft reply is provided, still give a suggested_reply and a neutral reply_check assessment.",
            }
        )
    return prompt


def analyze_email(email_content: str, analysis_mode: str, draft_reply: Optional[str] = None) -> Dict[str, Any]:
    """Analyze email content with OpenAI, or fall back to a mock response.

    Privacy: email content is used only for this request. The app does not save
    messages locally, and logs should never include full email bodies.
    """
    if not client:
        LOG.warning("OPENAI_API_KEY missing, returning mock analysis")
        return DEFAULT_RESPONSE

    messages = _build_prompt(email_content, analysis_mode, draft_reply)

    try:
        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=messages,
            temperature=0.2,
            max_tokens=800,
            response_format={"type": "json_object"},
        )
        raw_text = response.choices[0].message.content.strip()
        result = _extract_json(raw_text)
        return result
    except Exception as exc:
        LOG.exception("OpenAI request failed, returning mock response")
        return DEFAULT_RESPONSE
