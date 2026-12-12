from pydantic import BaseModel, Field
from decimal import Decimal
from datetime import date
from typing import Literal


class WorkerCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    trade: str = Field(min_length=1, max_length=100)
    daily_wage: Decimal | None = Field(
        default=None, gt=0, max_digits=10, decimal_places=2
    )
    joining_date: date = Field(default_factory=date.today)


class WorkerUpdate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    trade: str = Field(min_length=1, max_length=100)


class WageUpdate(BaseModel):
    daily_wage: Decimal = Field(
        gt=0, max_digits=10, decimal_places=2
    )


class WorkerRemove(BaseModel):
    reason: str = Field(min_length=1, max_length=255)


class AttendanceCreate(BaseModel):
    date: date
    status: Literal["present", "absent"]