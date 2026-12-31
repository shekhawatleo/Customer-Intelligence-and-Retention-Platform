from contextlib import asynccontextmanager
from datetime import datetime

import joblib
import pandas as pd
from fastapi import Depends, FastAPI, File, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import ValidationError
from motor.motor_asyncio import AsyncIOMotorCollection
from pymongo.errors import DuplicateKeyError
from pymongo.uri_parser import parse_uri
from starlette.concurrency import run_in_threadpool

from config import settings
from db import get_db, close_client
from auth import (
    hash_password, verify_password, create_access_token,
    get_current_user, require_role,
)
from risk import risk_band
from schemas import (
    CustomerFeatures, PredictionOut, PredictionRecord, Kpis,
    LoginRequest, RegisterRequest, TokenResponse,
)


DEMO_USERS = (
    ("admin@bank.com", "admin123", "Admin User", "admin"),
    ("manager@bank.com", "manager123", "Priya Manager", "manager"),
    ("analyst@bank.com", "analyst123", "Arjun Analyst", "analyst"),
)


def _auto_seed_demo_users() -> bool:
    if not settings.SEED_DEMO_USERS or not settings.MONGODB_URL.startswith("mongodb://"):
        return False

    hosts = parse_uri(settings.MONGODB_URL)["nodelist"]
    return all(host in {"localhost", "127.0.0.1", "::1"} for host, _port in hosts)


async def seed_demo_users(users: AsyncIOMotorCollection) -> int:
    emails = [email for email, *_ in DEMO_USERS]
    existing = {
        user["email"]
        async for user in users.find({"email": {"$in": emails}}, {"email": 1, "_id": 0})
    }
    created = 0
    for email, password, name, role in DEMO_USERS:
        if email in existing:
            continue
        password_hash = await run_in_threadpool(hash_password, password)
        result = await users.update_one(
            {"email": email},
            {"$setOnInsert": {
                "password": password_hash,
                "name": name,
                "role": role,
                "createdAt": datetime.utcnow(),
            }},
            upsert=True,
        )
        created += int(result.upserted_id is not None)

    return created


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.model = joblib.load(settings.model_path)
    try:
        db = get_db()
        await db.users.create_index("email", unique=True)
        await db.predictions.create_index([("createdAt", -1), ("_id", -1)])
        if _auto_seed_demo_users():
            demo_emails = [email for email, *_ in DEMO_USERS]
            other_user = await db.users.find_one({"email": {"$nin": demo_emails}}, {"_id": 1})
            if other_user is None:
                await seed_demo_users(db.users)
        yield
    finally:
        close_client()


app = FastAPI(title="Churn Intelligence API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ─────────────────────────── Auth ───────────────────────────

@app.post("/api/auth/register", response_model=TokenResponse)
async def register(body: RegisterRequest):
    db = get_db()
    doc = {
        "email": body.email,
        "password": await run_in_threadpool(hash_password, body.password),
        "name": body.name,
        "role": body.role,
        "createdAt": datetime.utcnow(),
    }
    try:
        res = await db.users.insert_one(doc)
    except DuplicateKeyError as exc:
        raise HTTPException(400, "Email already registered") from exc
    token = create_access_token(body.email)
    return TokenResponse(
        access_token=token,
        user={"id": str(res.inserted_id), "email": body.email,
              "name": body.name, "role": body.role},
    )


@app.post("/api/auth/login", response_model=TokenResponse)
async def login(body: LoginRequest):
    db = get_db()
    user = await db.users.find_one({"email": body.email})
    if not user or not await run_in_threadpool(verify_password, body.password, user["password"]):
        raise HTTPException(401, "Invalid email or password")
    token = create_access_token(user["email"])
    return TokenResponse(
        access_token=token,
        user={"id": str(user["_id"]), "email": user["email"],
              "name": user["name"], "role": user["role"]},
    )


@app.get("/api/auth/me")
async def me(user = Depends(get_current_user)):
    return user


# ─────────────────────── Prediction ───────────────────────

def _score(features: CustomerFeatures) -> PredictionOut:
    df = pd.DataFrame([features.model_dump()])
    prob = float(app.state.model.predict_proba(df)[0, 1])
    return PredictionOut(probability=prob, riskLevel=risk_band(prob))


@app.post("/api/predict", response_model=PredictionOut)
async def predict(c: CustomerFeatures, user = Depends(require_role("admin", "manager"))):
    out = await run_in_threadpool(_score, c)
    await get_db().predictions.insert_one({
        "customer": c.model_dump(),
        "probability": out.probability,
        "riskLevel": out.riskLevel,
        "createdBy": user["email"],
        "createdAt": datetime.utcnow().isoformat(),
    })
    return out


@app.post("/api/predict/dry-run", response_model=PredictionOut)
async def predict_dry(c: CustomerFeatures, user = Depends(get_current_user)):
    return await run_in_threadpool(_score, c)


@app.get("/api/predictions", response_model=list[PredictionRecord])
async def history(limit: int = Query(20, ge=1), user = Depends(get_current_user)):
    limit = min(limit, 100)
    docs = (
        await get_db().predictions
        .find({}, {"_id": 1, "customer": 1, "probability": 1,
                   "riskLevel": 1, "createdAt": 1, "createdBy": 1})
        .sort([("createdAt", -1), ("_id", -1)])
        .limit(limit)
        .to_list(length=limit)
    )
    return [
        PredictionRecord(
            id=str(d["_id"]),
            customer=d["customer"],
            probability=d["probability"],
            riskLevel=d["riskLevel"],
            createdAt=d.get("createdAt", ""),
            createdBy=d.get("createdBy"),
        )
        for d in docs
    ]


@app.get("/api/kpis", response_model=Kpis)
async def kpis(user = Depends(get_current_user)):
    groups = await get_db().predictions.aggregate([
        {"$group": {
            "_id": None,
            "total_predictions": {"$sum": 1},
            "high_risk": {"$sum": {"$cond": [{"$eq": ["$riskLevel", "High"]}, 1, 0]}},
            "medium_risk": {"$sum": {"$cond": [{"$eq": ["$riskLevel", "Medium"]}, 1, 0]}},
            "low_risk": {"$sum": {"$cond": [{"$eq": ["$riskLevel", "Low"]}, 1, 0]}},
            "average_probability": {"$avg": "$probability"},
        }},
        {"$project": {"_id": 0}},
    ]).to_list(1)
    if groups:
        return Kpis(**groups[0])
    return Kpis(total_predictions=0, high_risk=0, medium_risk=0,
                low_risk=0, average_probability=0.0)


FEATURE_COLUMNS = list(CustomerFeatures.model_fields)


def _score_csv(file, email: str) -> list[dict]:
    try:
        df = pd.read_csv(file)
    except (ValueError, OSError) as exc:
        raise HTTPException(400, "Could not read CSV") from exc

    missing = set(FEATURE_COLUMNS) - set(df.columns)
    if missing:
        raise HTTPException(400, f"Missing required columns: {', '.join(sorted(missing))}")
    if df.empty:
        return []

    customers = []
    for row_number, row in enumerate(df[FEATURE_COLUMNS].to_dict("records"), start=2):
        try:
            customers.append(CustomerFeatures.model_validate(row).model_dump())
        except ValidationError as exc:
            error = exc.errors()[0]
            field = ".".join(map(str, error["loc"]))
            raise HTTPException(400, f"CSV row {row_number}, {field}: {error['msg']}") from exc

    probabilities = app.state.model.predict_proba(pd.DataFrame(customers))[:, 1]
    now = datetime.utcnow().isoformat()
    return [
        {
            "customer": customer,
            "probability": float(probability),
            "riskLevel": risk_band(float(probability)),
            "createdBy": email,
            "createdAt": now,
        }
        for customer, probability in zip(customers, probabilities, strict=True)
    ]


@app.post("/api/import")
async def import_csv(file: UploadFile = File(...),
                     user = Depends(require_role("admin", "manager"))):
    docs = await run_in_threadpool(_score_csv, file.file, user["email"])
    if docs:
        await get_db().predictions.insert_many(docs)
    return {
        "imported": len(docs),
        "high_risk": sum(doc["riskLevel"] == "High" for doc in docs),
    }


@app.get("/health")
async def health():
    return {"status": "ok"}