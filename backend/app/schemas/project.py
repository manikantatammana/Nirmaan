from datetime import date
from decimal import Decimal
from typing import Literal
from pydantic import BaseModel, Field


class ProjectCreate(BaseModel):
    name: str = Field(min_length=1, max_length=150)
    location: str = Field(max_length=200)
    budget: Decimal = Field(gt=0, max_digits=15, decimal_places=2)
    start_date: date
    end_date: date


class MemberCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    username: str = Field(min_length=3, max_length=100)
    password: str = Field(min_length=8, max_length=128)
    role: Literal["supervisor", "owner"]