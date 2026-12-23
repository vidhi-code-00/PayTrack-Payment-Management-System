
import os

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

# Load environment variables
load_dotenv(override=False)

from database import engine, Base
import models

from auth import router as auth_router
from transactions import router as transaction_router
from payments import router as payment_router
from admin import router as admin_router


# --------------------------------
# CORS CONFIGURATION
# --------------------------------

default_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",

    # Capacitor Android origins
    "http://localhost",
    "https://localhost",
]

# Allow production website and additional app origins
configured_origins = []

frontend_url = os.getenv("FRONTEND_URL", "")
frontend_urls = os.getenv("FRONTEND_URLS", "")

if frontend_url.strip():
    configured_origins.append(frontend_url.strip())

if frontend_urls.strip():
    configured_origins.extend(
        origin.strip()
        for origin in frontend_urls.split(",")
        if origin.strip()
    )

allowed_origins = list(
    dict.fromkeys(
        origin.rstrip("/")
        for origin in default_origins + configured_origins
    )
)


# --------------------------------
# FASTAPI APPLICATION
# --------------------------------

app = FastAPI(
    title="PayTrack - Payment Management System",
    description="Full Stack Personal Finance and Payment Management API",
    version="1.0.0"
)


# --------------------------------
# CORS MIDDLEWARE
# --------------------------------

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --------------------------------
# ROUTERS
# --------------------------------

app.include_router(auth_router)
app.include_router(transaction_router)
app.include_router(payment_router)
app.include_router(admin_router)


# --------------------------------
# DATABASE STARTUP
# --------------------------------

@app.on_event("startup")
def create_tables():
    Base.metadata.create_all(bind=engine)


# --------------------------------
# HOME API
# --------------------------------

@app.get("/")
def home():
    return {
        "application": "PayTrack",
        "message": "Welcome to PayTrack Payment Management System",
        "status": "Backend Running Successfully"
    }


# --------------------------------
# HEALTH CHECK
# --------------------------------

@app.get("/health")
def health_check():
    return {
        "status": "Healthy",
        "application": "PayTrack"
    }


# --------------------------------
# DATABASE CONNECTION TEST
# --------------------------------

@app.get("/database-test")
def database_test():
    with engine.connect() as connection:
        connection.execute(text("SELECT 1"))

    return {
        "status": "success",
        "message": "MySQL Database Connected Successfully"
    }
