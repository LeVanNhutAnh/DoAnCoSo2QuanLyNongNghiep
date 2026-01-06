from fastapi import APIRouter, HTTPException, status, Depends
from datetime import datetime, timedelta
from bson import ObjectId

from ..database import get_users_collection
from ..schemas.user import UserCreate, UserResponse, Token, LoginRequest
from ..utils.security import (
    get_password_hash,
    verify_password,
    create_access_token,
    get_current_user,
)
from ..config import settings

router = APIRouter()


@router.post("/register", response_model=UserResponse)
async def register(user_data: UserCreate):
    """Đăng ký tài khoản mới"""
    users = get_users_collection()

    # Check if email exists
    existing_user = await users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Email đã được sử dụng"
        )

    # Create user
    now = datetime.utcnow()
    user_dict = {
        "email": user_data.email,
        "full_name": user_data.full_name,
        "phone": user_data.phone,
        "role": user_data.role.value,
        "hashed_password": get_password_hash(user_data.password),
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }

    result = await users.insert_one(user_dict)
    user_dict["id"] = str(result.inserted_id)

    return UserResponse(**user_dict)


@router.post("/login", response_model=Token)
async def login(credentials: LoginRequest):
    """Đăng nhập"""
    users = get_users_collection()

    user = await users.find_one({"email": credentials.email})
    if not user or not verify_password(credentials.password, user["hashed_password"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email hoặc mật khẩu không đúng",
        )

    if not user.get("is_active", True):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Tài khoản đã bị vô hiệu hóa"
        )

    access_token = create_access_token(
        data={"sub": str(user["_id"])},
        expires_delta=timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES),
    )

    return Token(access_token=access_token)


@router.get("/me", response_model=UserResponse)
async def get_me(current_user=Depends(get_current_user)):
    """Lấy thông tin người dùng hiện tại"""
    return UserResponse(
        id=str(current_user["_id"]),
        email=current_user["email"],
        full_name=current_user["full_name"],
        phone=current_user.get("phone"),
        role=current_user["role"],
        is_active=current_user.get("is_active", True),
        created_at=current_user["created_at"],
    )
