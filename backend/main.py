
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from database import engine, Base
import models
from auth import router as auth_router
from transactions import router as transaction_router
from payments import router as payment_router

app = FastAPI(
    title="Payment Management System",
    description="Full Stack Payment Management API",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(auth_router)
app.include_router(transaction_router)
app.include_router(payment_router)


@app.on_event("startup")
def create_tables():
    Base.metadata.create_all(bind=engine)


@app.get("/")
def home():
    return {
        "message": "Welcome to Payment Management System",
        "status": "Backend Running Successfully"
    }


@app.get("/health")
def health_check():
    return {
        "status": "Healthy",
        "application": "Payment Management System"
    }


@app.get("/database-test")
def database_test():
    with engine.connect() as connection:
        connection.execute(text("SELECT 1"))

    return {
        "status": "success",
        "message": "MySQL Database Connected Successfully"
    }

