from typing import Annotated, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, field_validator

class CustomerFeatures(BaseModel):
    model_config = ConfigDict(extra="forbid")

    CreditScore: int = Field(ge=300, le=850)
    Geography: Literal["France", "Germany", "Spain"]
    Gender: Literal["Male", "Female"]
    Age: int = Field(ge=18, le=100)
    Tenure: int = Field(ge=0, le=10)
    Balance: float = Field(ge=0, allow_inf_nan=False)
    NumOfProducts: int = Field(ge=1, le=4)
    HasCrCard: int = Field(ge=0, le=1)
    IsActiveMember: int = Field(ge=0, le=1)
    EstimatedSalary: float = Field(ge=0, allow_inf_nan=False)

EmailAddress = Annotated[str, StringConstraints(
    strip_whitespace=True,
    max_length=254,
    pattern=r"^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$",
)]


class LoginRequest(BaseModel):
    email: EmailAddress
    password: str

    @field_validator("email")
    @classmethod
    def normalize_domain(cls, email: str) -> str:
        local, domain = email.rsplit("@", 1)
        return f"{local}@{domain.lower()}"


class RegisterRequest(LoginRequest):
    password: str = Field(min_length=6)
    name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]
    role: Literal["analyst"] = "analyst"

    @field_validator("password")
    @classmethod
    def check_password_bytes(cls, password: str) -> str:
        if len(password.encode("utf-8")) > 72:
            raise ValueError("Password must be at most 72 bytes")
        return password

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: dict

class PredictionOut(BaseModel):
    probability: float
    riskLevel: Literal["Low", "Medium", "High"]

class PredictionRecord(BaseModel):
    id: str
    customer: CustomerFeatures
    probability: float
    riskLevel: str
    createdAt: str
    createdBy: Optional[str] = None

class Kpis(BaseModel):
    total_predictions: int
    high_risk: int
    medium_risk: int
    low_risk: int
    average_probability: float