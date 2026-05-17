from typing import List, Literal, Optional

from pydantic import BaseModel, Field, field_validator


class Urgency(BaseModel):
    level: Literal["low", "medium", "high"] = Field(..., description="Urgency level for the email")
    reason: str = Field(..., description="Why this urgency level applies")


class Consequences(BaseModel):
    if_reply_well: str = Field(..., description="Outcome if the user replies well")
    if_reply_poorly: str = Field(..., description="Outcome if the user replies poorly")
    if_delay: str = Field(..., description="Outcome if the user delays replying")
    if_ignore: str = Field(..., description="Outcome if the user ignores the email")


class RelationshipImpact(BaseModel):
    risk_level: Literal["low", "medium", "high"] = Field(..., description="Risk to the relationship")
    explanation: str = Field(..., description="Explanation of the relationship impact")


class ReplyCheck(BaseModel):
    tone_risk: str = Field(..., description="Tone risk assessment")
    missing_information: str = Field(..., description="What information is missing")
    improved_reply: str = Field(..., description="Suggested improvement for the draft reply")


class AnalyzeEmailRequest(BaseModel):
    email_content: str = Field(..., min_length=1)
    draft_reply: Optional[str] = Field(None, description="A draft reply to check")
    analysis_mode: Literal["basic", "full", "reply_check"] = Field(...)

    @field_validator("email_content")
    @classmethod
    def check_content(cls, email_content: str) -> str:
        if not email_content or not email_content.strip():
            raise ValueError("email_content must not be empty")
        return email_content


class AnalyzeEmailResponse(BaseModel):
    sender_objective: str
    user_next_step: str
    urgency: Urgency
    consequences: Consequences
    people_affected: List[str]
    relationship_impact: RelationshipImpact
    suggested_reply: str
    reply_check: ReplyCheck
