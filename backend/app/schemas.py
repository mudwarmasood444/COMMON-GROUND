# COMMONGROUND — Copyright (c) 2026 Shaik Mudwar Masood. All rights reserved.
from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class Availability(BaseModel):
    days: list[str] = []
    slots: list[str] = []
    remote: bool = False


class RegisterIn(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    bio: str = ""
    skills: list[str] = []
    interests: list[str] = []
    languages: list[str] = []
    area: str = ""
    latitude: float | None = None
    longitude: float | None = None
    service_radius: int = Field(5, ge=1, le=100)
    availability: Availability = Availability()


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    email: EmailStr
    avatar: str
    bio: str
    skills: list[str]
    interests: list[str]
    languages: list[str]
    area: str
    latitude: float | None = None
    longitude: float | None = None
    service_radius: int
    availability: dict
    rating: float
    credits: int
    trust_score: int
    completed_tasks: int
    hours_contributed: float
    impact_score: int
    verification_status: str
    role: str = "user"
    badges: list
    achievements: list
    joined_at: datetime


class ProfileUpdate(BaseModel):
    """Editable profile fields. Everything is optional; only supplied fields are changed."""
    name: str | None = Field(default=None, min_length=2, max_length=120)
    bio: str | None = Field(default=None, max_length=1000)
    skills: list[str] | None = Field(default=None, max_length=30)
    interests: list[str] | None = Field(default=None, max_length=30)
    languages: list[str] | None = Field(default=None, max_length=15)
    area: str | None = Field(default=None, max_length=200)
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)
    service_radius: int | None = Field(default=None, ge=1, le=100)
    availability: Availability | None = None


class RequestIn(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    description: str = ""
    category: str = "Other"
    required_skill: str = ""
    estimated_hours: float = Field(1, gt=0, le=100)
    latitude: float
    longitude: float
    radius_km: int = Field(5, ge=1, le=100)
    preferred_time: str = ""
    privacy: str = Field("public", pattern="^(public|verified|private)$")


class RequestOut(RequestIn):
    model_config = ConfigDict(from_attributes=True)
    id: int
    author_id: int
    helper_id: int | None = None
    status: str
    created_at: datetime
    distance_km: float | None = None
    author_name: str | None = None


class MatchOut(BaseModel):
    id: int
    name: str
    rating: float
    trust_score: int
    match_percent: int
    distance_km: float
    skills: list[str]
    availability: str
    reasons: list[str]


class TransactionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    label: str
    amount: int
    created_at: datetime


class SuggestIn(BaseModel):
    text: str


class SuggestOut(BaseModel):
    category: str | None
    skills: list[str]


class MessageIn(BaseModel):
    body: str = Field(min_length=1, max_length=2000)


class MessageOut(BaseModel):
    id: int
    sender_id: int
    sender_name: str
    body: str
    created_at: datetime
