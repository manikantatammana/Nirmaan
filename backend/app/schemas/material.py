from datetime import date
from decimal import Decimal
from typing import Literal
from pydantic import BaseModel, Field


class MaterialCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    unit: str = Field(min_length=1, max_length=30)
    unit_cost: Decimal = Field(
        ge=0, max_digits=12, decimal_places=2
    )
    reorder_level: Decimal = Field(
        ge=0, max_digits=12, decimal_places=2
    )


class TransactionCreate(BaseModel):
    type: Literal["received", "used"]
    quantity: Decimal = Field(
        gt=0, max_digits=12, decimal_places=2
    )
    date: date