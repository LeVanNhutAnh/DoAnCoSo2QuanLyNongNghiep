from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from contextlib import asynccontextmanager
import os

from .config import settings
from .database import connect_to_mongo, close_mongo_connection
from .routers import auth, zones, crops, cycles, tasks, inventory, dashboard


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup and shutdown events"""
    # Startup
    await connect_to_mongo()

    # Create uploads directory
    os.makedirs("uploads", exist_ok=True)

    yield

    # Shutdown
    await close_mongo_connection()


app = FastAPI(
    title=settings.APP_NAME,
    description="Hệ thống Quản lý Nông trại Thông minh",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Static files for uploads
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

# Include routers
app.include_router(auth.router, prefix="/api/auth", tags=["Authentication"])
app.include_router(zones.router, prefix="/api/zones", tags=["Zones"])
app.include_router(crops.router, prefix="/api/crops", tags=["Crops"])
app.include_router(cycles.router, prefix="/api/cycles", tags=["Crop Cycles"])
app.include_router(tasks.router, prefix="/api/tasks", tags=["Tasks"])
app.include_router(inventory.router, prefix="/api/inventory", tags=["Inventory"])
app.include_router(dashboard.router, prefix="/api/dashboard", tags=["Dashboard"])


@app.get("/")
async def root():
    return {
        "message": "Chào mừng đến với Hệ thống Quản lý Nông trại Thông minh",
        "docs": "/docs",
        "version": "1.0.0",
    }


@app.get("/health")
async def health_check():
    return {"status": "healthy"}
