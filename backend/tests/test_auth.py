import pytest
import pytest_asyncio
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.user import User, UserRole
from app.services.auth_service import get_password_hash

@pytest_asyncio.fixture
async def test_user(db_session: AsyncSession) -> User:
    user = User(
        email="testanalyst@breach-r.io",
        password_hash=get_password_hash("TestAnalyst2026!"),
        full_name="Test Analyst",
        role=UserRole.ANALYST,
        is_active=True
    )
    db_session.add(user)
    await db_session.commit()
    await db_session.refresh(user)
    return user

@pytest.mark.asyncio
async def test_login_success(client, test_user):
    payload = {
        "email": "testanalyst@breach-r.io",
        "password": "TestAnalyst2026!"
    }
    response = await client.post("/api/v1/auth/login", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert "refresh_token" in data
    assert data["token_type"] == "bearer"

@pytest.mark.asyncio
async def test_login_invalid_password(client, test_user):
    payload = {
        "email": "testanalyst@breach-r.io",
        "password": "WrongPassword!"
    }
    response = await client.post("/api/v1/auth/login", json=payload)
    assert response.status_code == 401
    assert response.json()["detail"] == "Incorrect email or password"

@pytest.mark.asyncio
async def test_protected_route_without_token(client):
    response = await client.get("/api/v1/auth/me")
    assert response.status_code == 401
    assert response.json()["detail"] == "Not authenticated"

@pytest.mark.asyncio
async def test_token_refresh(client, test_user):
    # Log in first to get refresh token
    payload = {
        "email": "testanalyst@breach-r.io",
        "password": "TestAnalyst2026!"
    }
    login_response = await client.post("/api/v1/auth/login", json=payload)
    refresh_token = login_response.json()["refresh_token"]

    # Refresh
    refresh_response = await client.post(
        f"/api/v1/auth/refresh?refresh_token={refresh_token}"
    )
    assert refresh_response.status_code == 200
    data = refresh_response.json()
    assert "access_token" in data
    assert "refresh_token" in data
