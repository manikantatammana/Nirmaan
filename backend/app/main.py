from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from app.database import get_db
from app.config import settings
from app.routers import admin

import pymysql

from app.routers import (
    auth,
    projects,
    workers,
    attendance,
    materials,
    logs,
    dashboard,
    reports,
    milestones,
    boq
)


app = FastAPI(title=settings.APP_NAME)


# Frontend communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        settings.FRONTEND_URL.rstrip("/")
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


# Register all API routers
app.include_router(auth.router)
app.include_router(projects.router)
app.include_router(workers.router)
app.include_router(attendance.router)
app.include_router(materials.router)
app.include_router(logs.router)
app.include_router(dashboard.router)
app.include_router(reports.router)
app.include_router(milestones.router)
app.include_router(boq.router)
app.include_router(admin.router)


@app.get("/")
def home():
    return {"message": "Welcome to Nirmaan"}


@app.get("/health/database")
def check_database():
    try:
        with get_db() as db:
            with db.cursor() as cursor:
                cursor.execute("SELECT 1")

        return {
            "message": "Database connected successfully"
        }

    except pymysql.MySQLError:
        raise HTTPException(
            503,
            "Database connection failed"
        )