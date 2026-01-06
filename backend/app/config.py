from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    # MongoDB Atlas
    MONGODB_URL: str = (
        "mongodb+srv://smartfarm:smartfarm123@cluster0.4wsqjf2.mongodb.net/?appName=Cluster0"
    )
    DATABASE_NAME: str = "smart_farm"

    # JWT
    SECRET_KEY: str = "your-super-secret-key-change-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days

    # Weather API
    WEATHER_API_KEY: Optional[str] = None
    WEATHER_API_URL: str = "https://api.openweathermap.org/data/2.5/weather"

    # App
    APP_NAME: str = "Smart Farm Management"
    DEBUG: bool = True

    class Config:
        env_file = ".env"


settings = Settings()
