from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from datetime import datetime, timedelta

from app.database import get_db
from app.models.user import User
from app.schemas.auth import LoginRequest, Token, TokenData
from app.schemas.user import UserOut
from app.services.auth_service import (
    verify_password,
    create_access_token,
    create_refresh_token,
    decode_token
)
from app.dependencies import get_current_user
from app.models.audit import AuditTrail

router = APIRouter(prefix="/auth", tags=["Authentication"])

@router.post("/login", response_model=Token)
async def login(
    login_data: LoginRequest,
    db: AsyncSession = Depends(get_db)
):
    # Retrieve user
    res = await db.execute(select(User).filter_by(email=login_data.email))
    user = res.scalar_one_or_none()
    
    if not user or not verify_password(login_data.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
        
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User is inactive"
        )
        
    # Update last login
    user.last_login = datetime.utcnow()
    
    # Audit log
    audit = AuditTrail(
        user_id=user.id,
        action="login",
        resource_type="User",
        resource_id=str(user.id),
        changes={"timestamp": user.last_login.isoformat()}
    )
    db.add(audit)
    await db.commit()
    
    # Generate tokens
    access = create_access_token(data={"sub": user.email, "role": user.role.value})
    refresh = create_refresh_token(data={"sub": user.email, "role": user.role.value})
    
    return {
        "access_token": access,
        "refresh_token": refresh,
        "token_type": "bearer"
    }

@router.post("/refresh", response_model=Token)
async def refresh(
    refresh_token: str,
    db: AsyncSession = Depends(get_db)
):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
    )
    
    payload = decode_token(refresh_token)
    if not payload or payload.get("type") != "refresh":
        raise credentials_exception
        
    email: str = payload.get("sub")
    if not email:
        raise credentials_exception
        
    # Verify user
    res = await db.execute(select(User).filter_by(email=email))
    user = res.scalar_one_or_none()
    
    if not user or not user.is_active:
        raise credentials_exception
        
    access = create_access_token(data={"sub": user.email, "role": user.role.value})
    refresh = create_refresh_token(data={"sub": user.email, "role": user.role.value})
    
    return {
        "access_token": access,
        "refresh_token": refresh,
        "token_type": "bearer"
    }

@router.post("/logout")
async def logout(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    # Audit log
    audit = AuditTrail(
        user_id=current_user.id,
        action="logout",
        resource_type="User",
        resource_id=str(current_user.id)
    )
    db.add(audit)
    await db.commit()
    return {"detail": "Successfully logged out"}

@router.get("/me", response_model=UserOut)
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user
