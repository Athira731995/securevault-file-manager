import os
import uuid
from pathlib import Path
from contextlib import asynccontextmanager

from fastapi import FastAPI, Depends, HTTPException, UploadFile, File, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from sqlalchemy import select
from dotenv import load_dotenv

from .database import Base, engine, get_db
from . import models, schemas
from .security import hash_password, verify_password, create_access_token
from .dependencies import get_current_user

load_dotenv()
UPLOAD_DIR = Path(os.getenv("UPLOAD_DIR", "./uploads")).resolve()
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
MAX_FILE_SIZE = 10 * 1024 * 1024
ALLOWED_EXTENSIONS = {".pdf", ".png", ".jpg", ".jpeg", ".txt", ".docx", ".csv"}
ALLOWED_TYPES = {
    ".pdf": {"application/pdf"},
    ".png": {"image/png"},
    ".jpg": {"image/jpeg"},
    ".jpeg": {"image/jpeg"},
    ".txt": {"text/plain"},
    ".docx": {"application/vnd.openxmlformats-officedocument.wordprocessingml.document"},
    ".csv": {"text/csv", "application/vnd.ms-excel", "application/octet-stream"},
}

@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    yield

app = FastAPI(title="SecureVault API", version="1.0.0", lifespan=lifespan)
origins = os.getenv("FRONTEND_ORIGIN", "http://localhost:5173").split(",")
app.add_middleware(
    CORSMiddleware, allow_origins=origins, allow_credentials=True,
    allow_methods=["GET", "POST", "DELETE"], allow_headers=["Authorization", "Content-Type"]
)

@app.get("/api/health")
def health():
    return {"status": "ok", "service": "SecureVault API"}

@app.post("/api/auth/register", response_model=schemas.UserOut, status_code=201)
def register(data: schemas.UserCreate, db: Session = Depends(get_db)):
    if len(data.password) < 10:
        raise HTTPException(400, "Password must contain at least 10 characters")
    if db.scalar(select(models.User).where(models.User.email == data.email.lower())):
        raise HTTPException(409, "An account with this email already exists")
    user = models.User(email=data.email.lower(), hashed_password=hash_password(data.password))
    db.add(user)
    db.commit()
    db.refresh(user)
    return user

@app.post("/api/auth/login", response_model=schemas.Token)
def login(data: schemas.UserCreate, db: Session = Depends(get_db)):
    user = db.scalar(select(models.User).where(models.User.email == data.email.lower()))
    if not user or not verify_password(data.password, user.hashed_password):
        raise HTTPException(401, "Incorrect email or password")
    return {"access_token": create_access_token(str(user.id)), "token_type": "bearer"}

@app.get("/api/auth/me", response_model=schemas.UserOut)
def me(user: models.User = Depends(get_current_user)):
    return user

@app.post("/api/files", response_model=schemas.FileOut, status_code=201)
async def upload_file(file: UploadFile = File(...), db: Session = Depends(get_db),
                      user: models.User = Depends(get_current_user)):
    original_name = Path(file.filename or "upload").name
    extension = Path(original_name).suffix.lower()
    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(415, "File type not allowed")
    if file.content_type not in ALLOWED_TYPES[extension]:
        raise HTTPException(415, "File content type does not match an allowed type")
    content = await file.read(MAX_FILE_SIZE + 1)
    if not content:
        raise HTTPException(400, "Empty files are not allowed")
    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(413, "Maximum file size is 10 MB")
    stored_name = f"{uuid.uuid4().hex}{extension}"
    destination = UPLOAD_DIR / stored_name
    destination.write_bytes(content)
    record = models.StoredFile(
        original_name=original_name[:255], stored_name=stored_name,
        content_type=file.content_type or "application/octet-stream",
        size=len(content), owner_id=user.id
    )
    try:
        db.add(record)
        db.commit()
        db.refresh(record)
    except Exception:
        destination.unlink(missing_ok=True)
        db.rollback()
        raise
    return record

@app.get("/api/files", response_model=list[schemas.FileOut])
def list_files(db: Session = Depends(get_db), user: models.User = Depends(get_current_user)):
    return list(db.scalars(select(models.StoredFile).where(
        models.StoredFile.owner_id == user.id
    ).order_by(models.StoredFile.uploaded_at.desc())))

@app.get("/api/files/{file_id}/download")
def download_file(file_id: int, db: Session = Depends(get_db),
                  user: models.User = Depends(get_current_user)):
    record = db.scalar(select(models.StoredFile).where(
        models.StoredFile.id == file_id, models.StoredFile.owner_id == user.id
    ))
    if not record:
        raise HTTPException(404, "File not found")
    path = UPLOAD_DIR / record.stored_name
    if not path.is_file():
        raise HTTPException(404, "Stored file is missing")
    return FileResponse(path, media_type=record.content_type,
                        filename=record.original_name, content_disposition_type="attachment")

@app.delete("/api/files/{file_id}", status_code=204)
def delete_file(file_id: int, db: Session = Depends(get_db),
                user: models.User = Depends(get_current_user)):
    record = db.scalar(select(models.StoredFile).where(
        models.StoredFile.id == file_id, models.StoredFile.owner_id == user.id
    ))
    if not record:
        raise HTTPException(404, "File not found")
    (UPLOAD_DIR / record.stored_name).unlink(missing_ok=True)
    db.delete(record)
    db.commit()
    return None
