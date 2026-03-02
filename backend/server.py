from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File, Form, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.staticfiles import StaticFiles
from fastapi.responses import StreamingResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional, Union
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt
import base64
import shutil
import re
import unicodedata
from io import BytesIO

# PDF generation imports
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.units import cm, mm
from reportlab.lib.colors import HexColor
from reportlab.pdfgen import canvas
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

def generate_slug(title: str) -> str:
    """Generate URL-friendly slug from title"""
    # Normalize unicode characters
    slug = unicodedata.normalize('NFKD', title)
    # Remove accents
    slug = slug.encode('ascii', 'ignore').decode('ascii')
    # Convert to lowercase
    slug = slug.lower()
    # Replace spaces and special chars with hyphens
    slug = re.sub(r'[^a-z0-9]+', '-', slug)
    # Remove leading/trailing hyphens
    slug = slug.strip('-')
    return slug

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Config
JWT_SECRET = os.environ.get('JWT_SECRET', 'bible-study-secret-key-2024')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24 * 7  # 7 days

app = FastAPI()
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

# Serve uploaded files - use frontend public directory for static files
UPLOAD_BASE = Path("/app/frontend/public/uploads")
UPLOAD_DIR = UPLOAD_BASE / "audio"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
COVERS_DIR = UPLOAD_BASE / "covers"
COVERS_DIR.mkdir(parents=True, exist_ok=True)
PIX_DIR = UPLOAD_BASE / "pix"
PIX_DIR.mkdir(parents=True, exist_ok=True)
AUDIO_DIR = UPLOAD_BASE / "audio"
AUDIO_DIR.mkdir(parents=True, exist_ok=True)
BANNER_DIR = UPLOAD_BASE / "banners"
BANNER_DIR.mkdir(parents=True, exist_ok=True)

# Admin credentials from ENV
ADMIN_EMAIL = os.environ.get('ADMIN_EMAIL', 'admin@estudobiblico.com')
ADMIN_PASSWORD = os.environ.get('ADMIN_PASSWORD', 'admin123')
ADMIN_NAME = os.environ.get('ADMIN_NAME', 'Administrador')

# ========== MODELS ==========

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str
    whatsapp: Optional[str] = None
    referrer_id: Optional[str] = None  # ID of user who referred this new user

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: str
    email: str
    name: str
    whatsapp: Optional[str] = None
    is_admin: bool = False
    purchased_studies: List[str] = []
    created_at: str

class StudyCreate(BaseModel):
    title: str
    subtitle: Optional[str] = None
    description: str
    preview_text: Optional[str] = None
    content: str
    price: float = 0.0
    is_free: bool = False
    is_published: bool = True
    featured_home: bool = False
    audio_url: Optional[str] = None
    audio_enabled: bool = False
    quiz_enabled: bool = False
    quiz_questions: Optional[Union[str, List[str]]] = None
    quiz_answers: Optional[Union[str, List[str]]] = None
    cover_image: Optional[str] = None
    order: int = 0

class StudyUpdate(BaseModel):
    title: Optional[str] = None
    subtitle: Optional[str] = None
    description: Optional[str] = None
    preview_text: Optional[str] = None
    content: Optional[str] = None
    price: Optional[float] = None
    is_free: Optional[bool] = None
    is_published: Optional[bool] = None
    featured_home: Optional[bool] = None
    audio_url: Optional[str] = None
    audio_enabled: Optional[bool] = None
    quiz_enabled: Optional[bool] = None
    quiz_questions: Optional[Union[str, List[str]]] = None
    quiz_answers: Optional[Union[str, List[str]]] = None
    cover_image: Optional[str] = None
    order: Optional[int] = None

class StudyResponse(BaseModel):
    id: str
    slug: str
    title: str
    subtitle: Optional[str] = None
    description: str
    preview_text: Optional[str] = None
    content: str
    price: float
    is_free: bool
    is_published: bool = True
    featured_home: bool = False
    audio_url: Optional[str] = None
    audio_enabled: bool = False
    quiz_enabled: bool = False
    quiz_questions: Optional[Union[str, List[str]]] = None
    quiz_answers: Optional[Union[str, List[str]]] = None
    cover_image: Optional[str] = None
    order: int
    created_at: str
    updated_at: Optional[str] = None

class NoteCreate(BaseModel):
    study_id: str
    content: str
    position: Optional[int] = None

class NoteUpdate(BaseModel):
    content: str

class NoteResponse(BaseModel):
    id: str
    user_id: str
    study_id: str
    content: str
    position: Optional[int] = None
    created_at: str
    updated_at: str

class PaymentCreate(BaseModel):
    study_id: str
    coupon_id: Optional[str] = None

class PaymentResponse(BaseModel):
    id: str
    user_id: str
    study_id: str
    study_title: str
    amount: float
    original_amount: Optional[float] = None
    discount_amount: Optional[float] = None
    coupon_code: Optional[str] = None
    status: str  # PENDENTE | AGUARDANDO_LIBERACAO | LIBERADO | REJEITADO
    receipt_image: Optional[str] = None
    pix_code: str
    created_at: str
    updated_at: str
    approved_at: Optional[str] = None

# ========== AUTH HELPERS ==========

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str, is_admin: bool = False) -> str:
    payload = {
        "user_id": user_id,
        "is_admin": is_admin,
        "exp": datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("user_id")
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="Usuário não encontrado")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expirado")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Token inválido")

async def get_admin_user(user: dict = Depends(get_current_user)):
    if not user.get("is_admin", False):
        raise HTTPException(status_code=403, detail="Acesso negado. Apenas administradores.")
    return user

# ========== AUTH ROUTES ==========

@api_router.post("/auth/register", response_model=dict)
async def register(user_data: UserCreate):
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email já cadastrado")
    
    user_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    user_doc = {
        "id": user_id,
        "email": user_data.email,
        "password": hash_password(user_data.password),
        "name": user_data.name,
        "whatsapp": user_data.whatsapp,
        "is_admin": False,
        "purchased_studies": [],
        "referral_discounts": [],  # List of available discount credits
        "referred_by": user_data.referrer_id,  # Who referred this user
        "created_at": now
    }
    
    await db.users.insert_one(user_doc)
    
    # If this user was referred, give the referrer a 10% discount credit
    if user_data.referrer_id:
        referrer = await db.users.find_one({"id": user_data.referrer_id})
        if referrer:
            discount_credit = {
                "id": str(uuid.uuid4()),
                "discount_percent": 10,
                "referred_user_id": user_id,
                "referred_user_name": user_data.name,
                "created_at": now,
                "used": False,
                "used_at": None,
                "used_on_study": None
            }
            await db.users.update_one(
                {"id": user_data.referrer_id},
                {"$push": {"referral_discounts": discount_credit}}
            )
    
    token = create_token(user_id, False)
    
    return {
        "token": token,
        "user": {
            "id": user_id,
            "email": user_data.email,
            "name": user_data.name,
            "whatsapp": user_data.whatsapp,
            "is_admin": False,
            "purchased_studies": [],
            "referral_discounts": [],
            "created_at": now
        }
    }

@api_router.post("/auth/login", response_model=dict)
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user or not verify_password(credentials.password, user["password"]):
        raise HTTPException(status_code=401, detail="Email ou senha incorretos")
    
    token = create_token(user["id"], user.get("is_admin", False))
    
    user_response = {k: v for k, v in user.items() if k != "password"}
    return {"token": token, "user": user_response}

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(user: dict = Depends(get_current_user)):
    return {k: v for k, v in user.items() if k != "password"}

# ========== REFERRAL DISCOUNT ROUTES ==========

@api_router.get("/referral/discounts")
async def get_referral_discounts(user: dict = Depends(get_current_user)):
    """Get user's available referral discounts"""
    # Fetch fresh user data to get latest discounts
    fresh_user = await db.users.find_one({"id": user["id"]}, {"_id": 0})
    discounts = fresh_user.get("referral_discounts", [])
    
    # Filter to only unused discounts
    available_discounts = [d for d in discounts if not d.get("used", False)]
    used_discounts = [d for d in discounts if d.get("used", False)]
    
    return {
        "available": available_discounts,
        "used": used_discounts,
        "total_available": len(available_discounts),
        "total_used": len(used_discounts)
    }

class UseDiscountRequest(BaseModel):
    discount_id: str
    study_id: str

@api_router.post("/referral/use-discount")
async def use_referral_discount(
    request: UseDiscountRequest,
    user: dict = Depends(get_current_user)
):
    """Mark a referral discount as used when purchasing a study"""
    now = datetime.now(timezone.utc).isoformat()
    
    # Find the discount in user's list
    result = await db.users.update_one(
        {
            "id": user["id"],
            "referral_discounts.id": request.discount_id,
            "referral_discounts.used": False
        },
        {
            "$set": {
                "referral_discounts.$.used": True,
                "referral_discounts.$.used_at": now,
                "referral_discounts.$.used_on_study": request.study_id
            }
        }
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=400, detail="Desconto não encontrado ou já utilizado")
    
    return {"success": True, "message": "Desconto aplicado com sucesso!"}

class ProfileUpdate(BaseModel):
    name: str

@api_router.put("/auth/profile")
async def update_profile(profile_data: ProfileUpdate, user: dict = Depends(get_current_user)):
    if not profile_data.name.strip():
        raise HTTPException(status_code=400, detail="O nome não pode estar vazio")
    
    await db.users.update_one(
        {"id": user["id"]},
        {"$set": {"name": profile_data.name.strip()}}
    )
    
    updated_user = await db.users.find_one({"id": user["id"]}, {"_id": 0, "password": 0})
    return updated_user

# ========== STUDIES ROUTES ==========

@api_router.get("/studies", response_model=List[StudyResponse])
async def get_studies(include_unpublished: bool = False):
    query = {} if include_unpublished else {"$or": [{"is_published": True}, {"is_published": {"$exists": False}}]}
    studies = await db.studies.find(query, {"_id": 0}).sort("order", 1).to_list(1000)
    # Add default values for new fields
    for study in studies:
        if "slug" not in study:
            study["slug"] = generate_slug(study.get("title", ""))
        if "is_published" not in study:
            study["is_published"] = True
        if "subtitle" not in study:
            study["subtitle"] = None
        if "preview_text" not in study:
            study["preview_text"] = None
        if "updated_at" not in study:
            study["updated_at"] = study.get("created_at")
        if "featured_home" not in study:
            study["featured_home"] = False
    return studies

@api_router.get("/featured-studies")
async def get_featured_studies():
    """Get studies to display on homepage - featured ones or last 3 created"""
    # First try to get manually featured studies
    featured = await db.studies.find(
        {"featured_home": True, "$or": [{"is_published": True}, {"is_published": {"$exists": False}}]},
        {"_id": 0, "id": 1, "slug": 1, "title": 1, "subtitle": 1, "cover_image": 1, "is_free": 1, "price": 1}
    ).to_list(10)
    
    # If no manually featured, get last 3 created
    if len(featured) == 0:
        featured = await db.studies.find(
            {"$or": [{"is_published": True}, {"is_published": {"$exists": False}}]},
            {"_id": 0, "id": 1, "slug": 1, "title": 1, "subtitle": 1, "cover_image": 1, "is_free": 1, "price": 1}
        ).sort("created_at", -1).limit(3).to_list(3)
    
    # Add default values
    for study in featured:
        if "slug" not in study:
            study["slug"] = generate_slug(study.get("title", ""))
        if "subtitle" not in study:
            study["subtitle"] = None
    
    return featured

@api_router.get("/studies/by-slug/{slug}")
async def get_study_by_slug(slug: str):
    """Get study by slug - for invite page"""
    study = await db.studies.find_one({"slug": slug}, {"_id": 0})
    if not study:
        raise HTTPException(status_code=404, detail="Estudo não encontrado")
    # Add default values
    if "slug" not in study:
        study["slug"] = generate_slug(study.get("title", ""))
    if "is_published" not in study:
        study["is_published"] = True
    if "subtitle" not in study:
        study["subtitle"] = None
    if "preview_text" not in study:
        study["preview_text"] = None
    return study

@api_router.get("/studies/{study_id}")
async def get_study(study_id: str):
    # Try to find by ID or slug
    study = await db.studies.find_one(
        {"$or": [{"id": study_id}, {"slug": study_id}]}, 
        {"_id": 0}
    )
    if not study:
        raise HTTPException(status_code=404, detail="Estudo não encontrado")
    # Add default values
    if "slug" not in study:
        study["slug"] = generate_slug(study.get("title", ""))
    if "is_published" not in study:
        study["is_published"] = True
    if "subtitle" not in study:
        study["subtitle"] = None
    if "preview_text" not in study:
        study["preview_text"] = None
    if "updated_at" not in study:
        study["updated_at"] = study.get("created_at")
    return study

@api_router.get("/studies/{study_id}/access")
async def check_study_access(study_id: str, user: dict = Depends(get_current_user)):
    # Try to find by ID or slug
    study = await db.studies.find_one(
        {"$or": [{"id": study_id}, {"slug": study_id}]}, 
        {"_id": 0}
    )
    if not study:
        raise HTTPException(status_code=404, detail="Estudo não encontrado")
    
    actual_study_id = study.get("id")
    is_free = study.get("is_free", False)
    is_purchased = actual_study_id in user.get("purchased_studies", [])
    is_admin = user.get("is_admin", False)
    
    # Check if user has active subscription
    now = datetime.now(timezone.utc).isoformat()
    has_subscription = False
    subscription = await db.subscriptions.find_one({
        "user_id": user["id"],
        "status": "active",
        "end_date": {"$gt": now}
    })
    if subscription:
        has_subscription = True
    
    # Admin tem acesso a TODOS os estudos
    # Usuário comum: acesso se for gratuito OU se comprou OU se tem assinatura ativa
    has_access = is_admin or is_free or is_purchased or has_subscription
    
    return {
        "has_access": has_access,
        "is_free": is_free,
        "is_purchased": is_purchased,
        "has_subscription": has_subscription,
        "is_admin": user.get("is_admin", False)
    }

# ========== ADMIN STUDIES ROUTES ==========

@api_router.post("/admin/studies", response_model=StudyResponse)
async def create_study(study_data: StudyCreate, user: dict = Depends(get_admin_user)):
    study_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    # Generate unique slug
    base_slug = generate_slug(study_data.title)
    slug = base_slug
    counter = 1
    while await db.studies.find_one({"slug": slug}):
        slug = f"{base_slug}-{counter}"
        counter += 1
    
    study_doc = {
        "id": study_id,
        "slug": slug,
        **study_data.model_dump(),
        "created_at": now,
        "updated_at": now
    }
    
    await db.studies.insert_one(study_doc)
    return {k: v for k, v in study_doc.items() if k != "_id"}

@api_router.put("/admin/studies/{study_id}", response_model=StudyResponse)
async def update_study(study_id: str, study_data: StudyUpdate, user: dict = Depends(get_admin_user)):
    update_fields = {k: v for k, v in study_data.model_dump().items() if v is not None}
    
    if not update_fields:
        raise HTTPException(status_code=400, detail="Nenhum campo para atualizar")
    
    # Update slug if title changed
    if "title" in update_fields:
        base_slug = generate_slug(update_fields["title"])
        slug = base_slug
        counter = 1
        while True:
            existing = await db.studies.find_one({"slug": slug, "id": {"$ne": study_id}})
            if not existing:
                break
            slug = f"{base_slug}-{counter}"
            counter += 1
        update_fields["slug"] = slug
    
    update_fields["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    result = await db.studies.update_one(
        {"id": study_id},
        {"$set": update_fields}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Estudo não encontrado")
    
    study = await db.studies.find_one({"id": study_id}, {"_id": 0})
    # Add defaults
    if "slug" not in study:
        study["slug"] = generate_slug(study.get("title", ""))
    if "is_published" not in study:
        study["is_published"] = True
    return study

@api_router.delete("/admin/studies/{study_id}")
async def delete_study(study_id: str, user: dict = Depends(get_admin_user)):
    result = await db.studies.delete_one({"id": study_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Estudo não encontrado")
    return {"message": "Estudo deletado com sucesso"}

# ========== AUDIO UPLOAD ==========

@api_router.post("/admin/studies/{study_id}/upload-audio")
async def upload_audio(
    study_id: str,
    audio: UploadFile = File(...),
    user: dict = Depends(get_admin_user)
):
    study = await db.studies.find_one({"id": study_id}, {"_id": 0})
    if not study:
        raise HTTPException(status_code=404, detail="Estudo não encontrado")
    
    # Validate file type
    allowed_types = ["audio/mpeg", "audio/mp3", "audio/wav", "audio/ogg", "audio/m4a", "audio/x-m4a"]
    if audio.content_type not in allowed_types:
        raise HTTPException(status_code=400, detail="Formato de áudio não suportado. Use MP3, WAV, OGG ou M4A.")
    
    # Generate unique filename
    ext = audio.filename.split('.')[-1] if '.' in audio.filename else 'mp3'
    filename = f"{study_id}_{uuid.uuid4().hex[:8]}.{ext}"
    filepath = UPLOAD_DIR / filename
    
    # Save file
    with open(filepath, "wb") as buffer:
        shutil.copyfileobj(audio.file, buffer)
    
    # Update study with audio URL
    audio_url = f"/uploads/audio/{filename}"
    await db.studies.update_one(
        {"id": study_id},
        {"$set": {"audio_url": audio_url}}
    )
    
    return {"message": "Áudio enviado com sucesso", "audio_url": audio_url}

@api_router.delete("/admin/studies/{study_id}/audio")
async def delete_audio(study_id: str, user: dict = Depends(get_admin_user)):
    study = await db.studies.find_one({"id": study_id}, {"_id": 0})
    if not study:
        raise HTTPException(status_code=404, detail="Estudo não encontrado")
    
    # Delete file if exists
    if study.get("audio_url") and study["audio_url"].startswith("/uploads/"):
        filename = study["audio_url"].split("/")[-1]
        filepath = UPLOAD_DIR / filename
        if filepath.exists():
            filepath.unlink()
    
    # Remove audio URL from study
    await db.studies.update_one(
        {"id": study_id},
        {"$set": {"audio_url": None}}
    )
    
    return {"message": "Áudio removido com sucesso"}

# ========== COVER IMAGE UPLOAD ==========

@api_router.post("/admin/studies/{study_id}/upload-cover")
async def upload_cover(
    study_id: str,
    cover: UploadFile = File(...),
    user: dict = Depends(get_admin_user)
):
    study = await db.studies.find_one({"id": study_id}, {"_id": 0})
    if not study:
        raise HTTPException(status_code=404, detail="Estudo não encontrado")
    
    # Validate file type
    allowed_types = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"]
    if cover.content_type not in allowed_types:
        raise HTTPException(status_code=400, detail="Formato de imagem não suportado. Use JPG, PNG, WebP ou GIF.")
    
    # Delete old cover if it was uploaded
    if study.get("cover_image") and study["cover_image"].startswith("/uploads/"):
        old_filename = study["cover_image"].split("/")[-1]
        old_filepath = COVERS_DIR / old_filename
        if old_filepath.exists():
            old_filepath.unlink()
    
    # Generate unique filename
    ext = cover.filename.split('.')[-1] if '.' in cover.filename else 'jpg'
    filename = f"{study_id}_{uuid.uuid4().hex[:8]}.{ext}"
    filepath = COVERS_DIR / filename
    
    # Save file
    with open(filepath, "wb") as buffer:
        shutil.copyfileobj(cover.file, buffer)
    
    # Update study with cover URL
    cover_url = f"/uploads/covers/{filename}"
    await db.studies.update_one(
        {"id": study_id},
        {"$set": {"cover_image": cover_url}}
    )
    
    return {"message": "Capa enviada com sucesso", "cover_url": cover_url}

@api_router.delete("/admin/studies/{study_id}/cover")
async def delete_cover(study_id: str, user: dict = Depends(get_admin_user)):
    study = await db.studies.find_one({"id": study_id}, {"_id": 0})
    if not study:
        raise HTTPException(status_code=404, detail="Estudo não encontrado")
    
    # Delete file if exists and was uploaded
    if study.get("cover_image") and study["cover_image"].startswith("/uploads/"):
        filename = study["cover_image"].split("/")[-1]
        filepath = COVERS_DIR / filename
        if filepath.exists():
            filepath.unlink()
    
    # Remove cover URL from study
    await db.studies.update_one(
        {"id": study_id},
        {"$set": {"cover_image": None}}
    )
    
    return {"message": "Capa removida com sucesso"}

# ========== AUDIO UPLOAD ==========

@api_router.post("/admin/studies/{study_id}/audio")
async def upload_study_audio(
    study_id: str,
    file: UploadFile = File(...),
    user: dict = Depends(get_admin_user)
):
    study = await db.studies.find_one({"id": study_id})
    if not study:
        raise HTTPException(status_code=404, detail="Estudo não encontrado")
    
    # Validate file type
    allowed_types = ['audio/mpeg', 'audio/mp3', 'audio/mp4', 'audio/m4a', 'audio/x-m4a', 'audio/wav', 'audio/x-wav']
    if file.content_type not in allowed_types:
        raise HTTPException(status_code=400, detail="Formato de áudio não suportado. Use MP3, M4A ou WAV.")
    
    # Delete old audio if exists
    for old_file in AUDIO_DIR.glob(f"audio_{study_id}.*"):
        old_file.unlink()
    
    # Determine extension
    ext = '.mp3'
    if 'm4a' in file.content_type or 'mp4' in file.content_type:
        ext = '.m4a'
    elif 'wav' in file.content_type:
        ext = '.wav'
    
    # Save file
    filename = f"audio_{study_id}{ext}"
    file_path = AUDIO_DIR / filename
    
    with open(file_path, "wb") as buffer:
        content = await file.read()
        buffer.write(content)
    
    # Update study
    audio_url = f"/uploads/audio/{filename}"
    await db.studies.update_one(
        {"id": study_id},
        {"$set": {"audio_url": audio_url, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    return {"audio_url": audio_url, "message": "Áudio atualizado com sucesso"}

@api_router.delete("/admin/studies/{study_id}/audio")
async def delete_study_audio(study_id: str, user: dict = Depends(get_admin_user)):
    study = await db.studies.find_one({"id": study_id})
    if not study:
        raise HTTPException(status_code=404, detail="Estudo não encontrado")
    
    # Delete audio files
    for old_file in AUDIO_DIR.glob(f"audio_{study_id}.*"):
        old_file.unlink()
    
    # Update study
    await db.studies.update_one(
        {"id": study_id},
        {"$set": {"audio_url": None, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    return {"message": "Áudio removido com sucesso"}

# ========== PIX SETTINGS ==========

class PixSettingsUpdate(BaseModel):
    pix_key: str
    pix_key_type: str  # email, cpf, cnpj, telefone, aleatoria
    beneficiary_name: str

class WhatsAppSettingsUpdate(BaseModel):
    whatsapp_number: str
    whatsapp_message: Optional[str] = None

# ========== CAMPAIGN BANNER MODELS ==========

class CampaignBannerUpdate(BaseModel):
    is_active: bool = False
    title: Optional[str] = None
    description: Optional[str] = None
    link_url: Optional[str] = None

# ========== DEVOTIONAL MODELS ==========

class DevotionalUpdate(BaseModel):
    is_active: bool = False
    title: Optional[str] = None
    content: Optional[str] = None
    bible_verse: Optional[str] = None
    bible_reference: Optional[str] = None

# ========== SUBSCRIPTION MODELS ==========

class SubscriptionSettingsUpdate(BaseModel):
    is_active: bool = False
    price_quarterly: float = 0
    price_semiannual: float = 0
    price_annual: float = 0
    description: Optional[str] = None

class UserSubscriptionCreate(BaseModel):
    user_id: str
    plan_type: str  # 'quarterly', 'semiannual', 'annual'

# ========== SUGGESTION MODELS ==========

class SuggestionCreate(BaseModel):
    content: str  # Max 500 characters

# ========== COUPON MODELS ==========

class CouponCreate(BaseModel):
    code: str
    discount_type: str  # 'percentage' or 'fixed'
    discount_value: float
    max_uses: Optional[int] = None  # None = unlimited
    max_uses_per_user: Optional[int] = None  # None = unlimited
    valid_until: Optional[str] = None  # ISO date string
    is_active: bool = True
    description: Optional[str] = None

class CouponUpdate(BaseModel):
    code: Optional[str] = None
    discount_type: Optional[str] = None
    discount_value: Optional[float] = None
    max_uses: Optional[int] = None
    max_uses_per_user: Optional[int] = None
    valid_until: Optional[str] = None
    is_active: Optional[bool] = None
    description: Optional[str] = None

class CouponResponse(BaseModel):
    id: str
    code: str
    discount_type: str
    discount_value: float
    max_uses: Optional[int] = None
    max_uses_per_user: Optional[int] = None
    valid_until: Optional[str] = None
    is_active: bool
    description: Optional[str] = None
    times_used: int
    created_at: str

class ApplyCouponRequest(BaseModel):
    code: str
    study_id: str

@api_router.get("/admin/pix-settings")
async def get_pix_settings(user: dict = Depends(get_admin_user)):
    settings = await db.settings.find_one({"type": "pix"}, {"_id": 0})
    if not settings:
        # Return default settings
        return {
            "pix_key": "",
            "pix_key_type": "email",
            "beneficiary_name": "",
            "qr_code_image": None
        }
    return settings

@api_router.put("/admin/pix-settings")
async def update_pix_settings(settings: PixSettingsUpdate, user: dict = Depends(get_admin_user)):
    now = datetime.now(timezone.utc).isoformat()
    
    await db.settings.update_one(
        {"type": "pix"},
        {"$set": {
            "type": "pix",
            "pix_key": settings.pix_key,
            "pix_key_type": settings.pix_key_type,
            "beneficiary_name": settings.beneficiary_name,
            "updated_at": now
        }},
        upsert=True
    )
    
    return {"message": "Configurações PIX atualizadas com sucesso"}

@api_router.post("/admin/pix-settings/upload-qrcode")
async def upload_pix_qrcode(
    qrcode: UploadFile = File(...),
    user: dict = Depends(get_admin_user)
):
    # Validate file type - accept more formats
    allowed_types = [
        "image/jpeg", "image/jpg", "image/png", "image/webp", 
        "image/gif", "image/bmp", "image/heic", "image/heif"
    ]
    
    # Also check by extension as some phones send wrong content-type
    filename_lower = qrcode.filename.lower() if qrcode.filename else ""
    allowed_extensions = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp', '.heic', '.heif']
    has_valid_extension = any(filename_lower.endswith(ext) for ext in allowed_extensions)
    
    if qrcode.content_type not in allowed_types and not has_valid_extension:
        logger.error(f"Invalid file type: {qrcode.content_type}, filename: {qrcode.filename}")
        raise HTTPException(status_code=400, detail=f"Formato de imagem não suportado ({qrcode.content_type}). Use JPG, PNG ou WebP.")
    
    # Delete old QR code if exists
    for old_file in PIX_DIR.glob("qrcode_*"):
        old_file.unlink()
    
    # Generate filename - use original extension or default to png
    ext = 'png'
    if qrcode.filename and '.' in qrcode.filename:
        ext = qrcode.filename.split('.')[-1].lower()
        if ext in ['heic', 'heif']:
            ext = 'jpg'  # Convert HEIC extension to jpg for web compatibility
    
    filename = f"qrcode_{uuid.uuid4().hex[:8]}.{ext}"
    filepath = PIX_DIR / filename
    
    # Save file
    try:
        contents = await qrcode.read()
        with open(filepath, "wb") as buffer:
            buffer.write(contents)
        logger.info(f"QR Code saved: {filepath}")
    except Exception as e:
        logger.error(f"Error saving QR code: {e}")
        raise HTTPException(status_code=500, detail="Erro ao salvar arquivo")
    
    # Update settings
    qr_url = f"/uploads/pix/{filename}"
    now = datetime.now(timezone.utc).isoformat()
    
    await db.settings.update_one(
        {"type": "pix"},
        {"$set": {"qr_code_image": qr_url, "updated_at": now}},
        upsert=True
    )
    
    return {"message": "QR Code enviado com sucesso", "qr_code_image": qr_url}

@api_router.delete("/admin/pix-settings/qrcode")
async def delete_pix_qrcode(user: dict = Depends(get_admin_user)):
    # Delete file
    for old_file in PIX_DIR.glob("qrcode_*"):
        old_file.unlink()
    
    # Update settings
    await db.settings.update_one(
        {"type": "pix"},
        {"$set": {"qr_code_image": None}}
    )
    
    return {"message": "QR Code removido"}

# ========== WHATSAPP SETTINGS ==========

@api_router.get("/admin/whatsapp-settings")
async def get_whatsapp_settings(user: dict = Depends(get_admin_user)):
    settings = await db.settings.find_one({"type": "whatsapp"}, {"_id": 0})
    if not settings:
        return {
            "whatsapp_number": "",
            "whatsapp_message": "Olá! Gostaria de saber mais sobre os estudos bíblicos."
        }
    return settings

@api_router.put("/admin/whatsapp-settings")
async def update_whatsapp_settings(settings: WhatsAppSettingsUpdate, user: dict = Depends(get_admin_user)):
    now = datetime.now(timezone.utc).isoformat()
    
    await db.settings.update_one(
        {"type": "whatsapp"},
        {"$set": {
            "type": "whatsapp",
            "whatsapp_number": settings.whatsapp_number,
            "whatsapp_message": settings.whatsapp_message or "Olá! Gostaria de saber mais sobre os estudos bíblicos.",
            "updated_at": now
        }},
        upsert=True
    )
    
    return {"message": "Configurações WhatsApp atualizadas com sucesso"}

# Public endpoint to get WhatsApp info
@api_router.get("/whatsapp-info")
async def get_whatsapp_info():
    settings = await db.settings.find_one({"type": "whatsapp"}, {"_id": 0})
    if not settings or not settings.get("whatsapp_number"):
        return {
            "configured": False,
            "whatsapp_number": None,
            "whatsapp_message": None
        }
    return {
        "configured": True,
        "whatsapp_number": settings.get("whatsapp_number"),
        "whatsapp_message": settings.get("whatsapp_message", "Olá! Gostaria de saber mais sobre os estudos bíblicos.")
    }

# ========== CAMPAIGN BANNER ROUTES ==========

@api_router.get("/admin/campaign-banner")
async def get_campaign_banner(user: dict = Depends(get_admin_user)):
    banner = await db.settings.find_one({"type": "campaign_banner"}, {"_id": 0})
    if not banner:
        return {
            "is_active": False,
            "title": "",
            "description": "",
            "image_url": None,
            "link_url": ""
        }
    return banner

@api_router.put("/admin/campaign-banner")
async def update_campaign_banner(banner_data: CampaignBannerUpdate, user: dict = Depends(get_admin_user)):
    now = datetime.now(timezone.utc).isoformat()
    
    # Get existing banner to preserve image_url
    existing = await db.settings.find_one({"type": "campaign_banner"})
    image_url = existing.get("image_url") if existing else None
    
    await db.settings.update_one(
        {"type": "campaign_banner"},
        {"$set": {
            "type": "campaign_banner",
            "is_active": banner_data.is_active,
            "title": banner_data.title or "",
            "description": banner_data.description or "",
            "link_url": banner_data.link_url or "",
            "image_url": image_url,
            "updated_at": now
        }},
        upsert=True
    )
    
    return {"message": "Banner de campanha atualizado com sucesso"}

@api_router.post("/admin/campaign-banner/upload-image")
async def upload_campaign_banner_image(
    image: UploadFile = File(...),
    user: dict = Depends(get_admin_user)
):
    # Validate file type
    allowed_types = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif']
    if image.content_type not in allowed_types:
        raise HTTPException(status_code=400, detail="Formato não suportado. Use JPG, PNG ou WebP.")
    
    # Generate unique filename
    ext = image.filename.split('.')[-1] if '.' in image.filename else 'jpg'
    filename = f"campaign_banner_{uuid.uuid4().hex[:8]}.{ext}"
    filepath = BANNER_DIR / filename
    
    # Delete old banner image if exists
    existing = await db.settings.find_one({"type": "campaign_banner"})
    if existing and existing.get("image_url"):
        old_path = Path("/app/frontend/public") / existing["image_url"].lstrip('/')
        if old_path.exists():
            old_path.unlink()
    
    # Save new image
    with open(filepath, "wb") as f:
        content = await image.read()
        f.write(content)
    
    image_url = f"/uploads/banners/{filename}"
    
    # Update database
    now = datetime.now(timezone.utc).isoformat()
    await db.settings.update_one(
        {"type": "campaign_banner"},
        {"$set": {
            "type": "campaign_banner",
            "image_url": image_url,
            "updated_at": now
        }},
        upsert=True
    )
    
    return {"image_url": image_url}

@api_router.delete("/admin/campaign-banner/image")
async def delete_campaign_banner_image(user: dict = Depends(get_admin_user)):
    existing = await db.settings.find_one({"type": "campaign_banner"})
    
    if existing and existing.get("image_url"):
        old_path = Path("/app/frontend/public") / existing["image_url"].lstrip('/')
        if old_path.exists():
            old_path.unlink()
    
    await db.settings.update_one(
        {"type": "campaign_banner"},
        {"$set": {"image_url": None}}
    )
    
    return {"message": "Imagem do banner removida"}

# Public endpoint to get campaign banner
@api_router.get("/campaign-banner")
async def get_public_campaign_banner():
    banner = await db.settings.find_one({"type": "campaign_banner"}, {"_id": 0})
    if not banner or not banner.get("is_active"):
        return {
            "is_active": False
        }
    return banner

# ========== DEVOTIONAL ROUTES ==========

@api_router.get("/admin/devotional")
async def get_devotional_admin(user: dict = Depends(get_admin_user)):
    devotional = await db.settings.find_one({"type": "devotional"}, {"_id": 0})
    if not devotional:
        return {
            "is_active": False,
            "title": "",
            "content": "",
            "bible_verse": "",
            "bible_reference": ""
        }
    return devotional

@api_router.put("/admin/devotional")
async def update_devotional(devotional_data: DevotionalUpdate, user: dict = Depends(get_admin_user)):
    now = datetime.now(timezone.utc).isoformat()
    
    await db.settings.update_one(
        {"type": "devotional"},
        {"$set": {
            "type": "devotional",
            "is_active": devotional_data.is_active,
            "title": devotional_data.title or "",
            "content": devotional_data.content or "",
            "bible_verse": devotional_data.bible_verse or "",
            "bible_reference": devotional_data.bible_reference or "",
            "updated_at": now
        }},
        upsert=True
    )
    
    return {"message": "Devocional atualizado com sucesso"}

# Public endpoint to get devotional
@api_router.get("/devotional")
async def get_public_devotional():
    devotional = await db.settings.find_one({"type": "devotional"}, {"_id": 0})
    if not devotional or not devotional.get("is_active"):
        return {
            "is_active": False
        }
    return devotional

# ========== SUGGESTIONS ROUTES ==========

@api_router.post("/suggestions")
async def create_suggestion(suggestion: SuggestionCreate, user: dict = Depends(get_current_user)):
    # Validate content length
    content = suggestion.content.strip()
    if len(content) < 10:
        raise HTTPException(status_code=400, detail="A sugestão deve ter pelo menos 10 caracteres")
    if len(content) > 500:
        raise HTTPException(status_code=400, detail="A sugestão deve ter no máximo 500 caracteres")
    
    now = datetime.now(timezone.utc).isoformat()
    suggestion_id = str(uuid.uuid4())
    
    suggestion_doc = {
        "id": suggestion_id,
        "user_id": user["id"],
        "user_name": user.get("name", "Usuário"),
        "user_email": user.get("email", ""),
        "content": content,
        "created_at": now,
        "is_read": False
    }
    
    await db.suggestions.insert_one(suggestion_doc)
    
    return {"message": "Sugestão enviada com sucesso!", "id": suggestion_id}

@api_router.get("/admin/suggestions")
async def get_all_suggestions(user: dict = Depends(get_admin_user)):
    suggestions = await db.suggestions.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return suggestions

@api_router.put("/admin/suggestions/{suggestion_id}/read")
async def mark_suggestion_as_read(suggestion_id: str, user: dict = Depends(get_admin_user)):
    result = await db.suggestions.update_one(
        {"id": suggestion_id},
        {"$set": {"is_read": True}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Sugestão não encontrada")
    return {"message": "Sugestão marcada como lida"}

@api_router.delete("/admin/suggestions/{suggestion_id}")
async def delete_suggestion(suggestion_id: str, user: dict = Depends(get_admin_user)):
    result = await db.suggestions.delete_one({"id": suggestion_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Sugestão não encontrada")
    return {"message": "Sugestão removida"}

# ========== SUBSCRIPTION ROUTES ==========

@api_router.get("/admin/subscription-settings")
async def get_subscription_settings(user: dict = Depends(get_admin_user)):
    settings = await db.settings.find_one({"type": "subscription"}, {"_id": 0})
    if not settings:
        return {
            "is_active": False,
            "price_quarterly": 0,
            "price_semiannual": 0,
            "price_annual": 0,
            "description": ""
        }
    return settings

@api_router.put("/admin/subscription-settings")
async def update_subscription_settings(settings_data: SubscriptionSettingsUpdate, user: dict = Depends(get_admin_user)):
    now = datetime.now(timezone.utc).isoformat()
    
    await db.settings.update_one(
        {"type": "subscription"},
        {"$set": {
            "type": "subscription",
            "is_active": settings_data.is_active,
            "price_quarterly": settings_data.price_quarterly,
            "price_semiannual": settings_data.price_semiannual,
            "price_annual": settings_data.price_annual,
            "description": settings_data.description or "",
            "updated_at": now
        }},
        upsert=True
    )
    
    return {"message": "Configurações de assinatura atualizadas"}

@api_router.get("/admin/subscriptions")
async def get_all_subscriptions(user: dict = Depends(get_admin_user)):
    """Get all user subscriptions"""
    subscriptions = await db.subscriptions.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return subscriptions

@api_router.post("/admin/subscriptions")
async def create_user_subscription(sub_data: UserSubscriptionCreate, user: dict = Depends(get_admin_user)):
    """Admin creates/approves a subscription for a user"""
    
    # Get plan duration
    plan_days = {
        "quarterly": 90,
        "semiannual": 180,
        "annual": 365
    }
    
    if sub_data.plan_type not in plan_days:
        raise HTTPException(status_code=400, detail="Tipo de plano inválido")
    
    # Get user info
    target_user = await db.users.find_one({"id": sub_data.user_id}, {"_id": 0})
    if not target_user:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")
    
    now = datetime.now(timezone.utc)
    end_date = now + timedelta(days=plan_days[sub_data.plan_type])
    
    subscription_id = str(uuid.uuid4())
    
    # Deactivate any existing active subscription
    await db.subscriptions.update_many(
        {"user_id": sub_data.user_id, "status": "active"},
        {"$set": {"status": "expired"}}
    )
    
    # Create new subscription
    subscription_doc = {
        "id": subscription_id,
        "user_id": sub_data.user_id,
        "user_name": target_user.get("name", ""),
        "user_email": target_user.get("email", ""),
        "plan_type": sub_data.plan_type,
        "status": "active",
        "start_date": now.isoformat(),
        "end_date": end_date.isoformat(),
        "created_at": now.isoformat()
    }
    
    await db.subscriptions.insert_one(subscription_doc)
    
    return {"message": "Assinatura criada com sucesso", "subscription": subscription_doc}

@api_router.delete("/admin/subscriptions/{subscription_id}")
async def cancel_subscription(subscription_id: str, user: dict = Depends(get_admin_user)):
    """Admin cancels a subscription"""
    result = await db.subscriptions.update_one(
        {"id": subscription_id},
        {"$set": {"status": "cancelled"}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Assinatura não encontrada")
    return {"message": "Assinatura cancelada"}

# Public endpoint to get subscription settings
@api_router.get("/subscription-settings")
async def get_public_subscription_settings():
    settings = await db.settings.find_one({"type": "subscription"}, {"_id": 0})
    if not settings or not settings.get("is_active"):
        return {"is_active": False}
    return settings

# Check if user has active subscription
@api_router.get("/my-subscription")
async def get_my_subscription(user: dict = Depends(get_current_user)):
    now = datetime.now(timezone.utc).isoformat()
    
    subscription = await db.subscriptions.find_one(
        {
            "user_id": user["id"],
            "status": "active",
            "end_date": {"$gt": now}
        },
        {"_id": 0}
    )
    
    if subscription:
        return {"has_subscription": True, "subscription": subscription}
    return {"has_subscription": False}

# ========== REPORTS ROUTES ==========

@api_router.get("/admin/reports")
async def get_admin_reports(user: dict = Depends(get_admin_user)):
    """Get comprehensive reports for admin dashboard"""
    
    now = datetime.now(timezone.utc)
    first_day_of_month = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    
    # Total revenue (all approved payments)
    all_payments = await db.payments.find({"status": "approved"}, {"_id": 0}).to_list(10000)
    total_revenue = sum(p.get("amount", 0) for p in all_payments)
    
    # Monthly revenue
    monthly_payments = [p for p in all_payments if p.get("created_at", "") >= first_day_of_month.isoformat()]
    monthly_revenue = sum(p.get("amount", 0) for p in monthly_payments)
    
    # Total users
    total_users = await db.users.count_documents({})
    
    # Users this month
    users_this_month = await db.users.count_documents({
        "created_at": {"$gte": first_day_of_month.isoformat()}
    })
    
    # Total studies
    total_studies = await db.studies.count_documents({})
    
    # Studies sold ranking (top 10)
    study_sales = {}
    for payment in all_payments:
        study_id = payment.get("study_id")
        if study_id:
            if study_id not in study_sales:
                study_sales[study_id] = {"count": 0, "revenue": 0}
            study_sales[study_id]["count"] += 1
            study_sales[study_id]["revenue"] += payment.get("amount", 0)
    
    # Get study titles
    top_studies = []
    for study_id, data in sorted(study_sales.items(), key=lambda x: x[1]["count"], reverse=True)[:10]:
        study = await db.studies.find_one({"id": study_id}, {"_id": 0, "title": 1})
        if study:
            top_studies.append({
                "study_id": study_id,
                "title": study.get("title", "Estudo removido"),
                "sales_count": data["count"],
                "revenue": data["revenue"]
            })
    
    # Quiz completions (proxy for study completion)
    total_completions = await db.quiz_results.count_documents({})
    
    # Completions by study
    completion_by_study = {}
    quiz_results = await db.quiz_results.find({}, {"_id": 0}).to_list(10000)
    for result in quiz_results:
        study_id = result.get("study_id")
        if study_id:
            if study_id not in completion_by_study:
                completion_by_study[study_id] = 0
            completion_by_study[study_id] += 1
    
    # Get completion ranking
    completion_ranking = []
    for study_id, count in sorted(completion_by_study.items(), key=lambda x: x[1], reverse=True)[:10]:
        study = await db.studies.find_one({"id": study_id}, {"_id": 0, "title": 1})
        if study:
            completion_ranking.append({
                "study_id": study_id,
                "title": study.get("title", "Estudo removido"),
                "completions": count
            })
    
    # Pending payments count
    pending_payments = await db.payments.count_documents({"status": "pending"})
    
    # Certificates issued
    certificates_issued = await db.certificates.count_documents({})
    
    # Suggestions count
    total_suggestions = await db.suggestions.count_documents({})
    unread_suggestions = await db.suggestions.count_documents({"is_read": False})
    
    return {
        "revenue": {
            "total": total_revenue,
            "monthly": monthly_revenue,
            "month_name": now.strftime("%B").replace("January", "Janeiro").replace("February", "Fevereiro").replace("March", "Março").replace("April", "Abril").replace("May", "Maio").replace("June", "Junho").replace("July", "Julho").replace("August", "Agosto").replace("September", "Setembro").replace("October", "Outubro").replace("November", "Novembro").replace("December", "Dezembro")
        },
        "users": {
            "total": total_users,
            "this_month": users_this_month
        },
        "studies": {
            "total": total_studies,
            "top_selling": top_studies
        },
        "completions": {
            "total": total_completions,
            "ranking": completion_ranking
        },
        "payments": {
            "pending": pending_payments
        },
        "certificates": {
            "issued": certificates_issued
        },
        "suggestions": {
            "total": total_suggestions,
            "unread": unread_suggestions
        }
    }

# ========== CERTIFICATES ROUTES ==========

def generate_certificate_pdf(user_name: str, study_title: str, completion_date: str, certificate_code: str) -> BytesIO:
    """Generate a beautiful certificate PDF"""
    buffer = BytesIO()
    
    # Create PDF in landscape A4
    width, height = landscape(A4)
    c = canvas.Canvas(buffer, pagesize=landscape(A4))
    
    # Colors
    gold = HexColor('#B8860B')
    dark_gold = HexColor('#8B6914')
    dark_text = HexColor('#2D2D2D')
    light_bg = HexColor('#FDF8E8')
    border_color = HexColor('#D4AF37')
    
    # Background
    c.setFillColor(light_bg)
    c.rect(0, 0, width, height, fill=True, stroke=False)
    
    # Decorative border
    margin = 25
    c.setStrokeColor(border_color)
    c.setLineWidth(3)
    c.rect(margin, margin, width - 2*margin, height - 2*margin, fill=False, stroke=True)
    
    # Inner border
    c.setLineWidth(1)
    c.rect(margin + 10, margin + 10, width - 2*margin - 20, height - 2*margin - 20, fill=False, stroke=True)
    
    # Corner decorations
    corner_size = 30
    for x, y in [(margin + 5, margin + 5), (width - margin - 5 - corner_size, margin + 5),
                  (margin + 5, height - margin - 5 - corner_size), (width - margin - 5 - corner_size, height - margin - 5 - corner_size)]:
        c.setFillColor(gold)
        c.rect(x, y, corner_size, corner_size, fill=True, stroke=False)
    
    # Title
    c.setFillColor(gold)
    c.setFont("Helvetica-Bold", 42)
    c.drawCentredString(width/2, height - 100, "CERTIFICADO")
    
    # Subtitle
    c.setFillColor(dark_gold)
    c.setFont("Helvetica", 18)
    c.drawCentredString(width/2, height - 135, "DE CONCLUSÃO")
    
    # Decorative line under title
    c.setStrokeColor(gold)
    c.setLineWidth(2)
    c.line(width/2 - 150, height - 150, width/2 + 150, height - 150)
    
    # Main text
    c.setFillColor(dark_text)
    c.setFont("Helvetica", 16)
    c.drawCentredString(width/2, height - 200, "Certificamos que")
    
    # User name - big and bold
    c.setFillColor(dark_gold)
    c.setFont("Helvetica-Bold", 32)
    c.drawCentredString(width/2, height - 245, user_name.upper())
    
    # Decorative line under name
    c.setStrokeColor(gold)
    c.setLineWidth(1)
    c.line(width/2 - 200, height - 260, width/2 + 200, height - 260)
    
    # Completion text
    c.setFillColor(dark_text)
    c.setFont("Helvetica", 16)
    c.drawCentredString(width/2, height - 295, "concluiu com êxito o estudo bíblico")
    
    # Study title
    c.setFillColor(dark_gold)
    c.setFont("Helvetica-Bold", 26)
    # Handle long titles
    if len(study_title) > 40:
        c.setFont("Helvetica-Bold", 20)
    c.drawCentredString(width/2, height - 335, f'"{study_title}"')
    
    # Achievement text
    c.setFillColor(dark_text)
    c.setFont("Helvetica", 16)
    c.drawCentredString(width/2, height - 380, "com belo aproveitamento no teste de aprendizado.")
    
    # Congratulations
    c.setFillColor(gold)
    c.setFont("Helvetica-BoldOblique", 18)
    c.drawCentredString(width/2, height - 420, "Parabéns pela dedicação e empenho!")
    
    # Date
    c.setFillColor(dark_text)
    c.setFont("Helvetica", 12)
    c.drawCentredString(width/2, 100, f"Data de conclusão: {completion_date}")
    
    # Portal name
    c.setFillColor(dark_gold)
    c.setFont("Helvetica-Bold", 14)
    c.drawCentredString(width/2, 75, "Portal de Estudo Bíblico Interativo")
    
    # Certificate code
    c.setFillColor(HexColor('#888888'))
    c.setFont("Helvetica", 9)
    c.drawCentredString(width/2, 50, f"Código de verificação: {certificate_code}")
    
    c.save()
    buffer.seek(0)
    return buffer

@api_router.post("/certificates/generate/{study_id}")
async def generate_certificate(study_id: str, user: dict = Depends(get_current_user)):
    """Generate a certificate for a completed study"""
    
    # Find study by ID or slug
    study = await db.studies.find_one(
        {"$or": [{"id": study_id}, {"slug": study_id}]},
        {"_id": 0}
    )
    
    if not study:
        raise HTTPException(status_code=404, detail="Estudo não encontrado")
    
    # Check if study is paid (free studies don't get certificates)
    if study.get("is_free", False):
        raise HTTPException(status_code=400, detail="Estudos gratuitos não geram certificado")
    
    # Check if study has quiz enabled
    if not study.get("quiz_enabled", False):
        raise HTTPException(status_code=400, detail="Este estudo não possui quiz para gerar certificado")
    
    # Check if user has access to this study
    user_id = user["id"]
    is_admin = user.get("is_admin", False)
    
    if not is_admin:
        payment = await db.payments.find_one({
            "user_id": user_id,
            "study_id": study["id"],
            "status": "approved"
        })
        if not payment:
            raise HTTPException(status_code=403, detail="Você não tem acesso a este estudo")
    
    # Check if user completed the quiz with at least 60%
    quiz_result = await db.quiz_results.find_one({
        "user_id": user_id,
        "study_id": study["id"]
    })
    
    if not quiz_result:
        raise HTTPException(status_code=400, detail="Você precisa completar o quiz primeiro")
    
    if quiz_result.get("score", 0) < 60:
        raise HTTPException(
            status_code=400, 
            detail=f"Você precisa atingir pelo menos 60% no quiz para obter o certificado. Sua nota: {quiz_result.get('score', 0)}%"
        )
    
    # Generate certificate
    now = datetime.now(timezone.utc)
    completion_date = now.strftime("%d de %B de %Y").replace(
        "January", "Janeiro").replace("February", "Fevereiro").replace(
        "March", "Março").replace("April", "Abril").replace(
        "May", "Maio").replace("June", "Junho").replace(
        "July", "Julho").replace("August", "Agosto").replace(
        "September", "Setembro").replace("October", "Outubro").replace(
        "November", "Novembro").replace("December", "Dezembro")
    
    certificate_code = f"CERT-{uuid.uuid4().hex[:8].upper()}"
    
    # Save certificate record
    certificate_doc = {
        "id": certificate_code,
        "user_id": user_id,
        "user_name": user.get("name", "Usuário"),
        "user_email": user.get("email", ""),
        "study_id": study["id"],
        "study_title": study["title"],
        "score": quiz_result.get("score", 0),
        "created_at": now.isoformat()
    }
    
    await db.certificates.update_one(
        {"user_id": user_id, "study_id": study["id"]},
        {"$set": certificate_doc},
        upsert=True
    )
    
    # Generate PDF
    pdf_buffer = generate_certificate_pdf(
        user_name=user.get("name", "Usuário"),
        study_title=study["title"],
        completion_date=completion_date,
        certificate_code=certificate_code
    )
    
    # Return PDF as download
    filename = f"certificado_{study.get('slug', study['id'])}.pdf"
    
    return StreamingResponse(
        pdf_buffer,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"'
        }
    )

@api_router.post("/quiz-results/{study_id}")
async def save_quiz_result(study_id: str, score: int = Form(...), user: dict = Depends(get_current_user)):
    """Save quiz result for a user"""
    
    # Find study
    study = await db.studies.find_one(
        {"$or": [{"id": study_id}, {"slug": study_id}]},
        {"_id": 0}
    )
    
    if not study:
        raise HTTPException(status_code=404, detail="Estudo não encontrado")
    
    now = datetime.now(timezone.utc).isoformat()
    
    # Save or update quiz result
    await db.quiz_results.update_one(
        {"user_id": user["id"], "study_id": study["id"]},
        {"$set": {
            "user_id": user["id"],
            "study_id": study["id"],
            "score": score,
            "updated_at": now
        }},
        upsert=True
    )
    
    return {"message": "Resultado salvo", "score": score}

@api_router.get("/quiz-results/{study_id}")
async def get_quiz_result(study_id: str, user: dict = Depends(get_current_user)):
    """Get quiz result for a user"""
    
    # Find study
    study = await db.studies.find_one(
        {"$or": [{"id": study_id}, {"slug": study_id}]},
        {"_id": 0}
    )
    
    if not study:
        raise HTTPException(status_code=404, detail="Estudo não encontrado")
    
    result = await db.quiz_results.find_one(
        {"user_id": user["id"], "study_id": study["id"]},
        {"_id": 0}
    )
    
    return result or {"score": None}

@api_router.get("/admin/certificates")
async def get_all_certificates(user: dict = Depends(get_admin_user)):
    """Get all issued certificates"""
    certificates = await db.certificates.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return certificates

# ========== COUPONS ROUTES ==========

@api_router.get("/admin/coupons")
async def get_all_coupons(user: dict = Depends(get_admin_user)):
    coupons = await db.coupons.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return coupons

@api_router.post("/admin/coupons")
async def create_coupon(coupon_data: CouponCreate, user: dict = Depends(get_admin_user)):
    # Check if code already exists
    existing = await db.coupons.find_one({"code": coupon_data.code.upper()})
    if existing:
        raise HTTPException(status_code=400, detail="Código de cupom já existe")
    
    coupon_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    coupon_doc = {
        "id": coupon_id,
        "code": coupon_data.code.upper(),
        "discount_type": coupon_data.discount_type,
        "discount_value": coupon_data.discount_value,
        "max_uses": coupon_data.max_uses,
        "max_uses_per_user": coupon_data.max_uses_per_user,
        "valid_until": coupon_data.valid_until,
        "is_active": coupon_data.is_active,
        "description": coupon_data.description,
        "times_used": 0,
        "created_at": now
    }
    
    await db.coupons.insert_one(coupon_doc)
    return {k: v for k, v in coupon_doc.items() if k != "_id"}

@api_router.put("/admin/coupons/{coupon_id}")
async def update_coupon(coupon_id: str, coupon_data: CouponUpdate, user: dict = Depends(get_admin_user)):
    update_fields = {k: v for k, v in coupon_data.model_dump().items() if v is not None}
    
    if not update_fields:
        raise HTTPException(status_code=400, detail="Nenhum campo para atualizar")
    
    # If updating code, check for duplicates
    if "code" in update_fields:
        update_fields["code"] = update_fields["code"].upper()
        existing = await db.coupons.find_one({
            "code": update_fields["code"],
            "id": {"$ne": coupon_id}
        })
        if existing:
            raise HTTPException(status_code=400, detail="Código de cupom já existe")
    
    result = await db.coupons.update_one(
        {"id": coupon_id},
        {"$set": update_fields}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Cupom não encontrado")
    
    coupon = await db.coupons.find_one({"id": coupon_id}, {"_id": 0})
    return coupon

@api_router.delete("/admin/coupons/{coupon_id}")
async def delete_coupon(coupon_id: str, user: dict = Depends(get_admin_user)):
    result = await db.coupons.delete_one({"id": coupon_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Cupom não encontrado")
    return {"message": "Cupom excluído com sucesso"}

# Public endpoint to validate and apply coupon
@api_router.post("/coupons/apply")
async def apply_coupon(request: ApplyCouponRequest, user: dict = Depends(get_current_user)):
    code = request.code.upper()
    
    # Find coupon
    coupon = await db.coupons.find_one({"code": code}, {"_id": 0})
    if not coupon:
        raise HTTPException(status_code=404, detail="Cupom não encontrado")
    
    # Check if active
    if not coupon.get("is_active", True):
        raise HTTPException(status_code=400, detail="Este cupom não está mais ativo")
    
    # Check validity date
    if coupon.get("valid_until"):
        valid_until_str = coupon["valid_until"]
        # Handle both timezone-aware and naive datetime strings
        if "+" in valid_until_str or valid_until_str.endswith("Z"):
            valid_until = datetime.fromisoformat(valid_until_str.replace("Z", "+00:00"))
        else:
            # Assume UTC for naive datetime strings
            valid_until = datetime.fromisoformat(valid_until_str).replace(tzinfo=timezone.utc)
        if datetime.now(timezone.utc) > valid_until:
            raise HTTPException(status_code=400, detail="Este cupom expirou")
    
    # Check max uses
    if coupon.get("max_uses") is not None:
        if coupon.get("times_used", 0) >= coupon["max_uses"]:
            raise HTTPException(status_code=400, detail="Este cupom atingiu o limite de usos")
    
    # Check max uses per user
    if coupon.get("max_uses_per_user") is not None:
        user_uses = await db.coupon_uses.count_documents({
            "coupon_id": coupon["id"],
            "user_id": user["id"]
        })
        if user_uses >= coupon["max_uses_per_user"]:
            raise HTTPException(status_code=400, detail="Você já utilizou este cupom o número máximo de vezes")
    
    # Get study to calculate discount
    study = await db.studies.find_one({"id": request.study_id}, {"_id": 0})
    if not study:
        raise HTTPException(status_code=404, detail="Estudo não encontrado")
    
    if study.get("is_free", False):
        raise HTTPException(status_code=400, detail="Este estudo já é gratuito")
    
    original_price = study.get("price", 0)
    
    # Calculate discount
    if coupon["discount_type"] == "percentage":
        discount_amount = original_price * (coupon["discount_value"] / 100)
    else:  # fixed
        discount_amount = coupon["discount_value"]
    
    # Ensure discount doesn't exceed price
    discount_amount = min(discount_amount, original_price)
    final_price = original_price - discount_amount
    
    return {
        "valid": True,
        "coupon_id": coupon["id"],
        "code": coupon["code"],
        "discount_type": coupon["discount_type"],
        "discount_value": coupon["discount_value"],
        "original_price": original_price,
        "discount_amount": round(discount_amount, 2),
        "final_price": round(final_price, 2)
    }

# Public endpoint to get PIX info for payment
@api_router.get("/pix-info")
async def get_pix_info():
    settings = await db.settings.find_one({"type": "pix"}, {"_id": 0})
    if not settings or not settings.get("pix_key"):
        return {
            "configured": False,
            "pix_key": None,
            "pix_key_type": None,
            "beneficiary_name": None,
            "qr_code_image": None
        }
    return {
        "configured": True,
        "pix_key": settings.get("pix_key"),
        "pix_key_type": settings.get("pix_key_type"),
        "beneficiary_name": settings.get("beneficiary_name"),
        "qr_code_image": settings.get("qr_code_image")
    }

# ========== NOTES ROUTES ==========

@api_router.get("/notes", response_model=List[NoteResponse])
async def get_user_notes(user: dict = Depends(get_current_user)):
    notes = await db.notes.find({"user_id": user["id"]}, {"_id": 0}).to_list(1000)
    return notes

@api_router.get("/notes/study/{study_id}", response_model=List[NoteResponse])
async def get_study_notes(study_id: str, user: dict = Depends(get_current_user)):
    notes = await db.notes.find(
        {"user_id": user["id"], "study_id": study_id}, 
        {"_id": 0}
    ).to_list(1000)
    return notes

@api_router.post("/notes", response_model=NoteResponse)
async def create_note(note_data: NoteCreate, user: dict = Depends(get_current_user)):
    note_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    note_doc = {
        "id": note_id,
        "user_id": user["id"],
        **note_data.model_dump(),
        "created_at": now,
        "updated_at": now
    }
    
    await db.notes.insert_one(note_doc)
    return {k: v for k, v in note_doc.items() if k != "_id"}

@api_router.put("/notes/{note_id}", response_model=NoteResponse)
async def update_note(note_id: str, note_data: NoteUpdate, user: dict = Depends(get_current_user)):
    now = datetime.now(timezone.utc).isoformat()
    
    result = await db.notes.update_one(
        {"id": note_id, "user_id": user["id"]},
        {"$set": {"content": note_data.content, "updated_at": now}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Anotação não encontrada")
    
    note = await db.notes.find_one({"id": note_id}, {"_id": 0})
    return note

@api_router.delete("/notes/{note_id}")
async def delete_note(note_id: str, user: dict = Depends(get_current_user)):
    result = await db.notes.delete_one({"id": note_id, "user_id": user["id"]})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Anotação não encontrada")
    return {"message": "Anotação deletada com sucesso"}

# ========== PAYMENTS ROUTES ==========

PIX_KEY = os.environ.get('PIX_KEY', 'estudobiblico@exemplo.com')
PIX_NAME = os.environ.get('PIX_NAME', 'Estudo Bíblico')

def generate_pix_code(amount: float, study_title: str) -> str:
    # Simplified PIX code generation (EMV format mockup)
    # In production, use a proper PIX library
    return f"00020126580014br.gov.bcb.pix0136{PIX_KEY}5204000053039865404{amount:.2f}5802BR5913{PIX_NAME[:13]}6008BRASILIA62070503***6304"

@api_router.post("/payments", response_model=PaymentResponse)
async def create_payment(payment_data: PaymentCreate, user: dict = Depends(get_current_user)):
    study = await db.studies.find_one({"id": payment_data.study_id}, {"_id": 0})
    if not study:
        raise HTTPException(status_code=404, detail="Estudo não encontrado")
    
    if study.get("is_free", False):
        raise HTTPException(status_code=400, detail="Este estudo é gratuito")
    
    if payment_data.study_id in user.get("purchased_studies", []):
        raise HTTPException(status_code=400, detail="Você já possui este estudo")
    
    # Check for existing pending payment
    existing = await db.payments.find_one({
        "user_id": user["id"],
        "study_id": payment_data.study_id,
        "status": {"$in": ["PENDENTE", "AGUARDANDO_LIBERACAO"]}
    })
    
    if existing:
        # Add default fields if missing
        if "approved_at" not in existing:
            existing["approved_at"] = None
        if "original_amount" not in existing:
            existing["original_amount"] = None
        if "discount_amount" not in existing:
            existing["discount_amount"] = None
        if "coupon_code" not in existing:
            existing["coupon_code"] = None
        return {k: v for k, v in existing.items() if k != "_id"}
    
    payment_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    original_price = study["price"]
    final_price = original_price
    discount_amount = 0
    coupon_code = None
    coupon_id = None
    
    # Apply coupon if provided
    if payment_data.coupon_id:
        coupon = await db.coupons.find_one({"id": payment_data.coupon_id}, {"_id": 0})
        if coupon and coupon.get("is_active", True):
            # Validate coupon again
            valid = True
            
            # Check validity date
            if coupon.get("valid_until"):
                valid_until_str = coupon["valid_until"]
                if "+" in valid_until_str or valid_until_str.endswith("Z"):
                    valid_until = datetime.fromisoformat(valid_until_str.replace("Z", "+00:00"))
                else:
                    valid_until = datetime.fromisoformat(valid_until_str).replace(tzinfo=timezone.utc)
                if datetime.now(timezone.utc) > valid_until:
                    valid = False
            
            # Check max uses
            if valid and coupon.get("max_uses") is not None:
                if coupon.get("times_used", 0) >= coupon["max_uses"]:
                    valid = False
            
            # Check max uses per user
            if valid and coupon.get("max_uses_per_user") is not None:
                user_uses = await db.coupon_uses.count_documents({
                    "coupon_id": coupon["id"],
                    "user_id": user["id"]
                })
                if user_uses >= coupon["max_uses_per_user"]:
                    valid = False
            
            if valid:
                # Calculate discount
                if coupon["discount_type"] == "percentage":
                    discount_amount = original_price * (coupon["discount_value"] / 100)
                else:  # fixed
                    discount_amount = coupon["discount_value"]
                
                discount_amount = min(discount_amount, original_price)
                final_price = original_price - discount_amount
                coupon_code = coupon["code"]
                coupon_id = coupon["id"]
                
                # Register coupon use
                await db.coupon_uses.insert_one({
                    "id": str(uuid.uuid4()),
                    "coupon_id": coupon["id"],
                    "user_id": user["id"],
                    "payment_id": payment_id,
                    "created_at": now
                })
                
                # Increment times_used
                await db.coupons.update_one(
                    {"id": coupon["id"]},
                    {"$inc": {"times_used": 1}}
                )
    
    payment_doc = {
        "id": payment_id,
        "user_id": user["id"],
        "study_id": payment_data.study_id,
        "study_title": study["title"],
        "amount": round(final_price, 2),
        "original_amount": original_price if discount_amount > 0 else None,
        "discount_amount": round(discount_amount, 2) if discount_amount > 0 else None,
        "coupon_code": coupon_code,
        "coupon_id": coupon_id,
        "status": "PENDENTE",  # PENDENTE -> AGUARDANDO_LIBERACAO -> LIBERADO
        "receipt_image": None,
        "pix_code": generate_pix_code(final_price, study["title"]),
        "created_at": now,
        "updated_at": now,
        "approved_at": None
    }
    
    await db.payments.insert_one(payment_doc)
    return {k: v for k, v in payment_doc.items() if k != "_id"}

@api_router.get("/payments", response_model=List[PaymentResponse])
async def get_user_payments(user: dict = Depends(get_current_user)):
    payments = await db.payments.find({"user_id": user["id"]}, {"_id": 0}).to_list(100)
    # Add default fields and normalize status
    for p in payments:
        if "approved_at" not in p:
            p["approved_at"] = None
        if "original_amount" not in p:
            p["original_amount"] = None
        if "discount_amount" not in p:
            p["discount_amount"] = None
        if "coupon_code" not in p:
            p["coupon_code"] = None
        # Normalize old status values
        if p.get("status") == "pending":
            p["status"] = "PENDENTE"
        elif p.get("status") == "approved":
            p["status"] = "LIBERADO"
        elif p.get("status") == "rejected":
            p["status"] = "REJEITADO"
    return payments

@api_router.post("/payments/{payment_id}/upload-receipt")
async def upload_receipt(
    payment_id: str,
    receipt: UploadFile = File(...),
    user: dict = Depends(get_current_user)
):
    payment = await db.payments.find_one(
        {"id": payment_id, "user_id": user["id"]},
        {"_id": 0}
    )
    
    if not payment:
        raise HTTPException(status_code=404, detail="Pagamento não encontrado")
    
    # Normalize status
    status = payment["status"]
    if status == "pending":
        status = "PENDENTE"
    
    if status not in ["PENDENTE", "AGUARDANDO_LIBERACAO"]:
        raise HTTPException(status_code=400, detail="Este pagamento já foi processado")
    
    # Read and encode image to base64
    content = await receipt.read()
    base64_image = base64.b64encode(content).decode('utf-8')
    image_data = f"data:{receipt.content_type};base64,{base64_image}"
    
    now = datetime.now(timezone.utc).isoformat()
    await db.payments.update_one(
        {"id": payment_id},
        {"$set": {
            "receipt_image": image_data, 
            "status": "AGUARDANDO_LIBERACAO",
            "updated_at": now
        }}
    )
    
    return {"message": "Comprovante enviado com sucesso. Aguardando liberação."}

# ========== ADMIN PAYMENTS ROUTES ==========

@api_router.get("/admin/payments", response_model=List[PaymentResponse])
async def get_all_payments(user: dict = Depends(get_admin_user)):
    payments = await db.payments.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    # Add default fields and normalize status
    for p in payments:
        if "approved_at" not in p:
            p["approved_at"] = None
        # Normalize old status values
        if p.get("status") == "pending":
            p["status"] = "PENDENTE"
        elif p.get("status") == "approved":
            p["status"] = "LIBERADO"
        elif p.get("status") == "rejected":
            p["status"] = "REJEITADO"
    return payments

@api_router.post("/admin/payments/{payment_id}/approve")
async def approve_payment(payment_id: str, user: dict = Depends(get_admin_user)):
    payment = await db.payments.find_one({"id": payment_id}, {"_id": 0})
    if not payment:
        raise HTTPException(status_code=404, detail="Pagamento não encontrado")
    
    now = datetime.now(timezone.utc).isoformat()
    
    # Update payment status
    await db.payments.update_one(
        {"id": payment_id},
        {"$set": {"status": "LIBERADO", "updated_at": now, "approved_at": now}}
    )
    
    # Add study to user's purchased list
    await db.users.update_one(
        {"id": payment["user_id"]},
        {"$addToSet": {"purchased_studies": payment["study_id"]}}
    )
    
    return {"message": "Pagamento aprovado e estudo liberado"}

@api_router.post("/admin/payments/{payment_id}/reject")
async def reject_payment(payment_id: str, user: dict = Depends(get_admin_user)):
    payment = await db.payments.find_one({"id": payment_id}, {"_id": 0})
    if not payment:
        raise HTTPException(status_code=404, detail="Pagamento não encontrado")
    
    now = datetime.now(timezone.utc).isoformat()
    
    await db.payments.update_one(
        {"id": payment_id},
        {"$set": {"status": "REJEITADO", "updated_at": now}}
    )
    
    return {"message": "Pagamento rejeitado"}

# ========== ADMIN USERS ROUTES ==========

@api_router.get("/admin/users")
async def get_all_users(user: dict = Depends(get_admin_user)):
    users = await db.users.find({}, {"_id": 0, "password": 0}).to_list(1000)
    return users

@api_router.post("/admin/users/{user_id}/make-admin")
async def make_admin(user_id: str, admin: dict = Depends(get_admin_user)):
    result = await db.users.update_one(
        {"id": user_id},
        {"$set": {"is_admin": True}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")
    return {"message": "Usuário promovido a administrador"}

# ========== INIT ADMIN ==========

@api_router.post("/init-admin")
async def init_admin():
    """Initialize first admin user if no admin exists"""
    existing_admin = await db.users.find_one({"is_admin": True})
    if existing_admin:
        raise HTTPException(status_code=400, detail="Administrador já existe")
    
    admin_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    admin_doc = {
        "id": admin_id,
        "email": "admin@estudobiblico.com",
        "password": hash_password("admin123"),
        "name": "Administrador",
        "is_admin": True,
        "purchased_studies": [],
        "created_at": now
    }
    
    await db.users.insert_one(admin_doc)
    return {"message": "Admin criado", "email": "admin@estudobiblico.com", "password": "admin123"}

# ========== SEED DATA ==========

@api_router.post("/seed-studies")
async def seed_studies(user: dict = Depends(get_admin_user)):
    """Seed initial study data"""
    existing = await db.studies.count_documents({})
    if existing > 0:
        return {"message": f"Já existem {existing} estudos"}
    
    now = datetime.now(timezone.utc).isoformat()
    
    studies = [
        {
            "id": str(uuid.uuid4()),
            "title": "Introdução ao Estudo Bíblico",
            "description": "Um guia completo para começar sua jornada de estudos bíblicos. Aprenda métodos e ferramentas essenciais.",
            "content": """# Introdução ao Estudo Bíblico

## Por que estudar a Bíblia?

A Bíblia é mais do que um livro antigo - é a Palavra viva de Deus que continua a transformar vidas hoje. Através do estudo sistemático das Escrituras, podemos:

- Conhecer mais profundamente o caráter de Deus
- Encontrar orientação para decisões da vida
- Experimentar crescimento espiritual
- Fortalecer nossa fé

## Métodos de Estudo

### 1. Leitura Devocional
A leitura devocional é pessoal e meditativa. Reserve um tempo quieto, leia uma passagem curta e reflita sobre o que Deus está falando ao seu coração.

### 2. Estudo Indutivo
Este método envolve três passos:
- **Observação**: O que o texto diz?
- **Interpretação**: O que o texto significa?
- **Aplicação**: Como isso se aplica à minha vida?

### 3. Estudo Temático
Escolha um tema (como amor, fé, esperança) e explore todas as passagens relacionadas a ele.

## Ferramentas Úteis

- Uma Bíblia de estudo com notas
- Caderno para anotações
- Concordância bíblica
- Dicionário bíblico

## Conclusão

O estudo da Bíblia é uma jornada para toda a vida. Não se apresse - permita que a Palavra de Deus penetre profundamente em seu coração e transforme sua mente.""",
            "price": 0,
            "is_free": True,
            "audio_url": None,
            "cover_image": "https://images.unsplash.com/photo-1504052434569-70ad5836ab65?w=800",
            "order": 1,
            "created_at": now
        },
        {
            "id": str(uuid.uuid4()),
            "title": "Os Salmos: Poesia e Adoração",
            "description": "Explore a beleza e profundidade dos Salmos, aprendendo a usar essas orações antigas em sua vida devocional.",
            "content": """# Os Salmos: Poesia e Adoração

## Introdução aos Salmos

O livro de Salmos é uma coleção de 150 poemas e canções usados na adoração do antigo Israel. Eles expressam toda a gama de emoções humanas diante de Deus.

## Tipos de Salmos

### Salmos de Louvor
Celebram a grandeza e bondade de Deus.
> "Louvem ao Senhor todas as nações; exaltem-no todos os povos!" (Salmo 117:1)

### Salmos de Lamento
Expressam dor, confusão e clamor a Deus.
> "Até quando, Senhor? Para sempre te esquecerás de mim?" (Salmo 13:1)

### Salmos de Ação de Graças
Agradecem a Deus por suas bênçãos e livramentos.

### Salmos de Sabedoria
Ensinam princípios para uma vida piedosa.

## Como Estudar os Salmos

1. Leia o salmo inteiro primeiro
2. Identifique o tipo de salmo
3. Note as emoções expressas
4. Observe as imagens poéticas usadas
5. Aplique à sua própria situação

## Salmos para Diferentes Momentos

- **Em tempos de medo**: Salmo 23, 91
- **Em tempos de alegria**: Salmo 100, 150
- **Em tempos de arrependimento**: Salmo 51
- **Em tempos de dúvida**: Salmo 73

## Conclusão

Os Salmos nos ensinam a ser honestos com Deus sobre nossos sentimentos enquanto mantemos nossa fé nele.""",
            "price": 29.90,
            "is_free": False,
            "audio_url": None,
            "cover_image": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800",
            "order": 2,
            "created_at": now
        },
        {
            "id": str(uuid.uuid4()),
            "title": "O Sermão do Monte",
            "description": "Um estudo profundo sobre os ensinamentos de Jesus em Mateus 5-7, o coração da ética cristã.",
            "content": """# O Sermão do Monte

## Contexto Histórico

O Sermão do Monte, registrado em Mateus 5-7, é o mais longo discurso de Jesus nos Evangelhos. Ele apresenta os valores fundamentais do Reino de Deus.

## As Bem-aventuranças (Mateus 5:1-12)

Jesus começa descrevendo quem é verdadeiramente abençoado:

- Os pobres de espírito
- Os que choram
- Os mansos
- Os que têm fome e sede de justiça
- Os misericordiosos
- Os puros de coração
- Os pacificadores
- Os perseguidos por causa da justiça

## Sal e Luz (Mateus 5:13-16)

Jesus chama seus seguidores a serem influência positiva no mundo:
> "Vocês são a luz do mundo. Uma cidade construída sobre um monte não pode ser escondida."

## A Lei e o Coração

Jesus não veio abolir a Lei, mas cumpri-la. Ele nos chama a uma justiça que vai além das ações externas, alcançando as intenções do coração.

## Oração e Jejum

O Pai Nosso (Mateus 6:9-13) nos ensina os elementos essenciais da oração:
- Adoração a Deus
- Submissão à sua vontade
- Pedidos por necessidades
- Perdão
- Proteção espiritual

## Não Julgar

"Não julguem, para que vocês não sejam julgados." Esta passagem nos convida à humildade e autoanálise.

## Conclusão

O Sermão do Monte é um chamado radical a viver de acordo com os valores do Reino de Deus.""",
            "price": 39.90,
            "is_free": False,
            "audio_url": None,
            "cover_image": "https://images.unsplash.com/photo-1499209974431-9dddcece7f88?w=800",
            "order": 3,
            "created_at": now
        }
    ]
    
    await db.studies.insert_many(studies)
    return {"message": f"{len(studies)} estudos criados com sucesso"}

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()

@app.on_event("startup")
async def startup_create_admin():
    """Create admin user from ENV on startup if not exists"""
    existing_admin = await db.users.find_one({"email": ADMIN_EMAIL})
    if not existing_admin:
        admin_id = str(uuid.uuid4())
        now = datetime.now(timezone.utc).isoformat()
        
        admin_doc = {
            "id": admin_id,
            "email": ADMIN_EMAIL,
            "password": hash_password(ADMIN_PASSWORD),
            "name": ADMIN_NAME,
            "whatsapp": None,
            "is_admin": True,
            "purchased_studies": [],
            "created_at": now
        }
        
        await db.users.insert_one(admin_doc)
        logger.info(f"Admin user created: {ADMIN_EMAIL}")
    else:
        # Update admin password if changed
        if not verify_password(ADMIN_PASSWORD, existing_admin.get("password", "")):
            await db.users.update_one(
                {"email": ADMIN_EMAIL},
                {"$set": {"password": hash_password(ADMIN_PASSWORD)}}
            )
            logger.info(f"Admin password updated for: {ADMIN_EMAIL}")
        
        # Ensure is_admin is True
        if not existing_admin.get("is_admin"):
            await db.users.update_one(
                {"email": ADMIN_EMAIL},
                {"$set": {"is_admin": True}}
            )
            logger.info(f"Admin flag set for: {ADMIN_EMAIL}")
