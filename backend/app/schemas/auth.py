from pydantic import BaseModel, Field


class RegisterRequest(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    username: str = Field(min_length=3, max_length=100)
    password: str = Field(min_length=8, max_length=128)
    registration_code: str = Field(min_length=1, max_length=128)


class LoginRequest(BaseModel):
    username: str
    password: str