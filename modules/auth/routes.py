from uuid import UUID

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database.init_db import get_db
from .codes import check_code, request_code
from .schemas import CodeLoginBody, CodeRequestBody, LanguageBody, LoginBody, SignupBody, StaffResponse
from .services import AuthService

router = APIRouter(prefix="/auth", tags=["Auth"])


@router.post("/login", response_model=StaffResponse)
def login(body: LoginBody, db: Session = Depends(get_db)):
    """Checks a staff member's password. The web app keeps the session, not this API."""
    return AuthService(db).login(body.phone, body.password)


@router.post("/code/request", status_code=202)
def code_request(body: CodeRequestBody, db: Session = Depends(get_db)):
    """Sends a one-time sign-in code on WhatsApp. The answer is the same for every number."""
    request_code(db, body.phone)
    return {"sent": True}


@router.post("/code/login", response_model=StaffResponse)
def code_login(body: CodeLoginBody, db: Session = Depends(get_db)):
    """Signs a member in with the code from WhatsApp. The web app keeps the session."""
    return AuthService(db)._response(check_code(db, body.phone, body.code))


@router.post("/signup", response_model=StaffResponse, status_code=201)
def signup(body: SignupBody, db: Session = Depends(get_db)):
    """A new business signs up: creates its store and makes this person the owner."""
    return AuthService(db).signup(body)


@router.get("/members/{user_id}", response_model=StaffResponse)
def current_member(user_id: UUID, db: Session = Depends(get_db)):
    """404 when the member was removed, so their old session stops working."""
    return AuthService(db).current(user_id)


@router.put("/members/{user_id}/language", response_model=StaffResponse)
def set_language(user_id: UUID, body: LanguageBody, db: Session = Depends(get_db)):
    """The member's own dashboard language. The web app only sends the signed-in member's id."""
    service = AuthService(db)
    service.current(user_id)  # 404 for removed members
    from database.schema import User

    user = db.get(User, user_id)
    user.ui_language = body.language
    db.commit()
    return service.current(user_id)
