from decimal import Decimal
from pydantic import BaseModel, Field


class BOQRequest(BaseModel):
    requirements: str = Field(
        min_length=10, max_length=5000
    )


class BOQItem(BaseModel):
    description: str = Field(
        min_length=1, max_length=255
    )
    unit: str = Field(
        min_length=1, max_length=30
    )
    quantity: Decimal | None = Field(
        default=None, gt=0,
        max_digits=12, decimal_places=2
    )
    rate: Decimal | None = Field(
        default=None, ge=0,
        max_digits=12, decimal_places=2
    )


class BOQUpdate(BOQItem):
    verified: bool = False