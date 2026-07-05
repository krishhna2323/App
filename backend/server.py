from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

import os
import math
import asyncio
import logging
import uuid
from datetime import datetime, timezone, timedelta
from typing import List, Optional, Literal

import bcrypt
import jwt
from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, Response
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr, ConfigDict

# --- Setup ---
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger("vayu")

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

JWT_SECRET = os.environ['JWT_SECRET']
JWT_ALGORITHM = "HS256"

app = FastAPI(title="Vayu API")
api = APIRouter(prefix="/api")

# --- Helpers ---
def now_iso():
    return datetime.now(timezone.utc).isoformat()

def hash_password(pwd: str) -> str:
    return bcrypt.hashpw(pwd.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")

def verify_password(plain: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))
    except Exception:
        return False

def create_access_token(user_id: str, email: str, role: str) -> str:
    payload = {
        "sub": user_id, "email": email, "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(days=7),
        "type": "access",
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def haversine_km(lat1, lon1, lat2, lon2):
    R = 6371.0
    p1 = math.radians(lat1); p2 = math.radians(lat2)
    dp = math.radians(lat2 - lat1); dl = math.radians(lon2 - lon1)
    a = math.sin(dp/2)**2 + math.cos(p1)*math.cos(p2)*math.sin(dl/2)**2
    return 2 * R * math.asin(math.sqrt(a))

# --- Models ---
class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=4)
    name: str
    role: Literal["admin", "driver", "attender", "parent"] = "admin"
    student_id: Optional[str] = None  # for parent role

class LoginIn(BaseModel):
    email: EmailStr
    password: str

class ChangePasswordIn(BaseModel):
    current_password: str
    new_password: str = Field(min_length=4)

class StopModel(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    lat: float
    lng: float

class RouteIn(BaseModel):
    name: str
    stops: List[StopModel]

class BusIn(BaseModel):
    bus_number: str
    capacity: int = 40
    route_id: Optional[str] = None
    driver_id: Optional[str] = None
    attender_id: Optional[str] = None

class DriverIn(BaseModel):
    name: str
    driver_code: str
    mobile: str
    license_number: str
    assigned_bus: Optional[str] = None
    emergency_contact: str
    photo_url: Optional[str] = None
    user_id: Optional[str] = None

class AttenderIn(BaseModel):
    name: str
    employee_id: str
    mobile: str
    assigned_bus: Optional[str] = None
    emergency_contact: str
    photo_url: Optional[str] = None
    user_id: Optional[str] = None

class StudentIn(BaseModel):
    name: str
    student_class: str
    section: str
    pickup_stop_id: str
    drop_stop_id: str
    bus_id: str
    attender_id: str
    driver_id: str
    parent_contact: Optional[str] = None
    photo_url: Optional[str] = None

# --- Auth dep ---
async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth = request.headers.get("Authorization", "")
        if auth.startswith("Bearer "):
            token = auth[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user = await db.users.find_one({"id": payload["sub"]})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        user.pop("password_hash", None)
        user.pop("_id", None)
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

def require_role(*roles):
    async def checker(user=Depends(get_current_user)):
        if user.get("role") not in roles:
            raise HTTPException(status_code=403, detail="Forbidden")
        return user
    return checker

# --- Auth Routes ---
@api.post("/auth/register")
async def register(body: RegisterIn, response: Response):
    email = body.email.lower()
    if await db.users.find_one({"email": email}):
        raise HTTPException(status_code=400, detail="Email already registered")
    user = {
        "id": str(uuid.uuid4()),
        "email": email,
        "name": body.name,
        "role": body.role,
        "password_hash": hash_password(body.password),
        "student_id": body.student_id,
        "created_at": now_iso(),
    }
    await db.users.insert_one(user)
    token = create_access_token(user["id"], email, body.role)
    response.set_cookie("access_token", token, httponly=True, samesite="lax", max_age=604800, path="/")
    return {"id": user["id"], "email": email, "name": body.name, "role": body.role, "student_id": body.student_id, "token": token}

@api.post("/auth/login")
async def login(body: LoginIn, response: Response):
    email = body.email.lower()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(body.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = create_access_token(user["id"], email, user["role"])
    response.set_cookie("access_token", token, httponly=True, samesite="lax", max_age=604800, path="/")
    return {"id": user["id"], "email": email, "name": user["name"], "role": user["role"], "token": token}

@api.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie("access_token", path="/")
    return {"ok": True}

@api.get("/auth/me")
async def me(user=Depends(get_current_user)):
    return user

@api.post("/auth/change-password")
async def change_password(body: ChangePasswordIn, user=Depends(get_current_user)):
    record = await db.users.find_one({"id": user["id"]})
    if not record or not verify_password(body.current_password, record["password_hash"]):
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    await db.users.update_one(
        {"id": user["id"]},
        {"$set": {"password_hash": hash_password(body.new_password)}},
    )
    return {"ok": True}

# --- User Management (admin only) ---
class UserCreateIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=4)
    name: str
    role: Literal["admin", "driver", "attender", "parent"]
    student_id: Optional[str] = None

class UserUpdateIn(BaseModel):
    name: Optional[str] = None
    email: Optional[EmailStr] = None
    role: Optional[Literal["admin", "driver", "attender", "parent"]] = None
    student_id: Optional[str] = None

class AdminResetPwdIn(BaseModel):
    new_password: str = Field(min_length=4)

@api.get("/users")
async def list_users(user=Depends(require_role("admin"))):
    users = await db.users.find({}, {"_id": 0, "password_hash": 0}).to_list(1000)
    return users

@api.post("/users")
async def admin_create_user(body: UserCreateIn, user=Depends(require_role("admin"))):
    email = body.email.lower()
    if await db.users.find_one({"email": email}):
        raise HTTPException(400, "Email already registered")
    if body.role == "parent":
        if not body.student_id:
            raise HTTPException(400, "Parent must be linked to a student")
        if not await db.students.find_one({"id": body.student_id}):
            raise HTTPException(400, "Linked student not found")
    doc = {
        "id": str(uuid.uuid4()), "email": email, "name": body.name,
        "role": body.role, "password_hash": hash_password(body.password),
        "student_id": body.student_id if body.role == "parent" else None,
        "created_at": now_iso(),
    }
    await db.users.insert_one(doc)
    doc.pop("password_hash", None)
    doc.pop("_id", None)
    return doc

@api.put("/users/{uid}")
async def admin_update_user(uid: str, body: UserUpdateIn, user=Depends(require_role("admin"))):
    updates = {k: v for k, v in body.model_dump().items() if v is not None}
    if "email" in updates:
        updates["email"] = updates["email"].lower()
        other = await db.users.find_one({"email": updates["email"], "id": {"$ne": uid}})
        if other:
            raise HTTPException(400, "Email already in use")
    if updates.get("role") == "parent":
        sid = updates.get("student_id")
        if not sid:
            current = await db.users.find_one({"id": uid})
            sid = current.get("student_id") if current else None
        if not sid:
            raise HTTPException(400, "Parent must be linked to a student")
        if not await db.students.find_one({"id": sid}):
            raise HTTPException(400, "Linked student not found")
    if updates.get("role") and updates["role"] != "parent":
        updates["student_id"] = None
    if not updates:
        raise HTTPException(400, "No changes provided")
    res = await db.users.update_one({"id": uid}, {"$set": updates})
    if res.matched_count == 0:
        raise HTTPException(404, "User not found")
    return await db.users.find_one({"id": uid}, {"_id": 0, "password_hash": 0})

@api.post("/users/{uid}/reset-password")
async def admin_reset_password(uid: str, body: AdminResetPwdIn, user=Depends(require_role("admin"))):
    res = await db.users.update_one(
        {"id": uid}, {"$set": {"password_hash": hash_password(body.new_password)}}
    )
    if res.matched_count == 0:
        raise HTTPException(404, "User not found")
    return {"ok": True}

@api.delete("/users/{uid}")
async def admin_delete_user(uid: str, user=Depends(require_role("admin"))):
    if uid == user["id"]:
        raise HTTPException(400, "You cannot delete your own account")
    res = await db.users.delete_one({"id": uid})
    if res.deleted_count == 0:
        raise HTTPException(404, "User not found")
    return {"ok": True}

# --- Notifications (stub; wire SendGrid/Twilio via env when keys provided) ---
async def send_notification(channel: str, to: str, subject: str, message: str):
    """Stub notifier. Logs to console; will route to SendGrid/Twilio when keys set."""
    if channel == "email" and os.environ.get("SENDGRID_API_KEY"):
        logger.info(f"[email TODO via SendGrid] to={to} subj={subject}")
    elif channel == "sms" and os.environ.get("TWILIO_ACCOUNT_SID"):
        logger.info(f"[sms TODO via Twilio] to={to} msg={message}")
    else:
        logger.info(f"[notify:{channel}] to={to} :: {subject} :: {message}")
    await db.notifications.insert_one({
        "id": str(uuid.uuid4()), "channel": channel, "to": to,
        "subject": subject, "message": message,
        "sent": False, "created_at": now_iso(),
    })

# --- Generic CRUD helpers ---
async def insert_doc(coll, data: dict):
    data["id"] = str(uuid.uuid4())
    data["created_at"] = now_iso()
    await coll.insert_one(data)
    data.pop("_id", None)
    return data

async def list_docs(coll, query=None):
    cursor = coll.find(query or {}, {"_id": 0})
    return await cursor.to_list(1000)

# --- Routes ---
@api.post("/routes")
async def create_route(body: RouteIn, user=Depends(require_role("admin"))):
    return await insert_doc(db.routes, body.model_dump())

@api.get("/routes")
async def get_routes(user=Depends(get_current_user)):
    return await list_docs(db.routes)

@api.put("/routes/{rid}")
async def update_route(rid: str, body: RouteIn, user=Depends(require_role("admin"))):
    await db.routes.update_one({"id": rid}, {"$set": body.model_dump()})
    return await db.routes.find_one({"id": rid}, {"_id": 0})

@api.delete("/routes/{rid}")
async def delete_route(rid: str, user=Depends(require_role("admin"))):
    await db.routes.delete_one({"id": rid})
    return {"ok": True}

# --- Buses ---
@api.post("/buses")
async def create_bus(body: BusIn, user=Depends(require_role("admin"))):
    data = body.model_dump()
    data.update({
        "current_lat": None, "current_lng": None,
        "current_stop_index": 0, "status": "stopped",
        "speed": 0.0, "direction": 1,  # 1 forward, -1 backward
        "last_update": now_iso(),
    })
    return await insert_doc(db.buses, data)

@api.get("/buses")
async def get_buses(user=Depends(get_current_user)):
    buses = await list_docs(db.buses)
    # Enrich with ETA to next stop
    routes = {r["id"]: r for r in await list_docs(db.routes)}
    for b in buses:
        b["eta_minutes"] = compute_eta_minutes(b, routes.get(b.get("route_id")))
    return buses

def compute_eta_minutes(bus: dict, route: Optional[dict]) -> Optional[float]:
    if not route or not route.get("stops") or bus.get("current_lat") is None:
        return None
    stops = route["stops"]
    idx = bus.get("current_stop_index", 0) or 0
    direction = bus.get("direction", 1) or 1
    next_idx = idx + direction
    if next_idx < 0 or next_idx >= len(stops):
        return None
    nxt = stops[next_idx]
    dist_km = haversine_km(bus["current_lat"], bus["current_lng"], nxt["lat"], nxt["lng"])
    avg_speed = max(bus.get("avg_speed") or bus.get("speed") or 25.0, 10.0)
    return round((dist_km / avg_speed) * 60.0, 1)

# --- Parent role endpoints ---
@api.get("/parent/me")
async def parent_me(user=Depends(require_role("parent"))):
    sid = user.get("student_id")
    if not sid:
        raise HTTPException(404, "No student linked to this parent account")
    student = await db.students.find_one({"id": sid}, {"_id": 0})
    if not student:
        raise HTTPException(404, "Student not found")
    bus = await db.buses.find_one({"id": student["bus_id"]}, {"_id": 0})
    route = await db.routes.find_one({"id": bus["route_id"]}, {"_id": 0}) if bus else None
    if bus and route:
        bus["eta_minutes"] = compute_eta_minutes(bus, route)
    return {"student": student, "bus": bus, "route": route}

@api.put("/buses/{bid}")
async def update_bus(bid: str, body: BusIn, user=Depends(require_role("admin"))):
    await db.buses.update_one({"id": bid}, {"$set": body.model_dump()})
    return await db.buses.find_one({"id": bid}, {"_id": 0})

@api.delete("/buses/{bid}")
async def delete_bus(bid: str, user=Depends(require_role("admin"))):
    await db.buses.delete_one({"id": bid})
    return {"ok": True}

# --- Drivers ---
@api.post("/drivers")
async def create_driver(body: DriverIn, user=Depends(require_role("admin"))):
    return await insert_doc(db.drivers, body.model_dump())

@api.get("/drivers")
async def get_drivers(user=Depends(get_current_user)):
    return await list_docs(db.drivers)

@api.put("/drivers/{did}")
async def update_driver(did: str, body: DriverIn, user=Depends(require_role("admin"))):
    await db.drivers.update_one({"id": did}, {"$set": body.model_dump()})
    return await db.drivers.find_one({"id": did}, {"_id": 0})

@api.delete("/drivers/{did}")
async def delete_driver(did: str, user=Depends(require_role("admin"))):
    await db.drivers.delete_one({"id": did})
    return {"ok": True}

# --- Attenders ---
@api.post("/attenders")
async def create_attender(body: AttenderIn, user=Depends(require_role("admin"))):
    return await insert_doc(db.attenders, body.model_dump())

@api.get("/attenders")
async def get_attenders(user=Depends(get_current_user)):
    return await list_docs(db.attenders)

@api.put("/attenders/{aid}")
async def update_attender(aid: str, body: AttenderIn, user=Depends(require_role("admin"))):
    await db.attenders.update_one({"id": aid}, {"$set": body.model_dump()})
    return await db.attenders.find_one({"id": aid}, {"_id": 0})

@api.delete("/attenders/{aid}")
async def delete_attender(aid: str, user=Depends(require_role("admin"))):
    await db.attenders.delete_one({"id": aid})
    return {"ok": True}

# --- Students ---
@api.post("/students")
async def create_student(body: StudentIn, user=Depends(require_role("admin"))):
    data = body.model_dump()
    data["pickup_status"] = "pending"  # pending/picked/dropped
    return await insert_doc(db.students, data)

@api.get("/students")
async def get_students(
    q: Optional[str] = None,
    student_class: Optional[str] = None,
    section: Optional[str] = None,
    bus_id: Optional[str] = None,
    user=Depends(get_current_user)
):
    query = {}
    if q: query["name"] = {"$regex": q, "$options": "i"}
    if student_class: query["student_class"] = student_class
    if section: query["section"] = section
    if bus_id: query["bus_id"] = bus_id
    return await list_docs(db.students, query)

@api.put("/students/{sid}")
async def update_student(sid: str, body: StudentIn, user=Depends(require_role("admin"))):
    await db.students.update_one({"id": sid}, {"$set": body.model_dump()})
    return await db.students.find_one({"id": sid}, {"_id": 0})

@api.delete("/students/{sid}")
async def delete_student(sid: str, user=Depends(require_role("admin"))):
    await db.students.delete_one({"id": sid})
    return {"ok": True}

@api.post("/students/{sid}/status")
async def update_pickup_status(sid: str, body: dict, user=Depends(get_current_user)):
    new_status = body.get("status")
    if new_status not in ["pending", "picked", "dropped"]:
        raise HTTPException(400, "Invalid status")
    await db.students.update_one({"id": sid}, {"$set": {"pickup_status": new_status}})
    await db.history.insert_one({
        "id": str(uuid.uuid4()),
        "student_id": sid, "status": new_status,
        "actor": user.get("email"), "timestamp": now_iso(),
    })
    return {"ok": True}

# --- Alerts ---
@api.get("/alerts")
async def get_alerts(active: bool = True, user=Depends(get_current_user)):
    query = {"acknowledged": False} if active else {}
    cursor = db.alerts.find(query, {"_id": 0}).sort("created_at", -1).limit(50)
    return await cursor.to_list(50)

@api.post("/alerts/{aid}/ack")
async def ack_alert(aid: str, user=Depends(get_current_user)):
    await db.alerts.update_one({"id": aid}, {"$set": {"acknowledged": True}})
    return {"ok": True}

# --- History ---
@api.get("/history")
async def get_history(student_id: Optional[str] = None, user=Depends(get_current_user)):
    query = {"student_id": student_id} if student_id else {}
    cursor = db.history.find(query, {"_id": 0}).sort("timestamp", -1).limit(500)
    return await cursor.to_list(500)

# --- Dashboard stats ---
@api.get("/stats/dashboard")
async def dashboard_stats(user=Depends(get_current_user)):
    total_buses = await db.buses.count_documents({})
    active_buses = await db.buses.count_documents({"status": {"$in": ["moving", "slowing"]}})
    total_students = await db.students.count_documents({})
    picked = await db.students.count_documents({"pickup_status": "picked"})
    dropped = await db.students.count_documents({"pickup_status": "dropped"})
    pending = await db.students.count_documents({"pickup_status": "pending"})
    total_drivers = await db.drivers.count_documents({})
    total_attenders = await db.attenders.count_documents({})
    return {
        "total_buses": total_buses, "active_buses": active_buses,
        "total_students": total_students, "students_picked": picked,
        "students_dropped": dropped, "students_pending": pending,
        "total_drivers": total_drivers, "total_attenders": total_attenders,
    }

class MessageIn(BaseModel):
    to_user_id: str
    body: str

@api.get("/messages/contacts")
async def message_contacts(user=Depends(get_current_user)):
    users = await db.users.find({"id": {"$ne": user["id"]}}, {"_id": 0, "password_hash": 0}).to_list(500)
    return users

@api.get("/messages/{other_id}")
async def get_thread(other_id: str, user=Depends(get_current_user)):
    q = {"$or": [
        {"from_id": user["id"], "to_id": other_id},
        {"from_id": other_id, "to_id": user["id"]},
    ]}
    msgs = await db.messages.find(q, {"_id": 0}).sort("created_at", 1).to_list(1000)
    await db.messages.update_many(
        {"to_id": user["id"], "from_id": other_id, "read": False},
        {"$set": {"read": True}},
    )
    return msgs

@api.get("/messages")
async def inbox_summary(user=Depends(get_current_user)):
    pipeline = [
        {"$match": {"$or": [{"from_id": user["id"]}, {"to_id": user["id"]}]}},
        {"$sort": {"created_at": -1}},
    ]
    all_msgs = await db.messages.aggregate(pipeline).to_list(2000)
    threads = {}
    for m in all_msgs:
        other = m["to_id"] if m["from_id"] == user["id"] else m["from_id"]
        if other not in threads:
            threads[other] = {"other_id": other, "last": m["body"], "at": m["created_at"], "unread": 0}
        if m["to_id"] == user["id"] and not m.get("read"):
            threads[other]["unread"] += 1
    return list(threads.values())

@api.post("/messages")
async def send_message(body: MessageIn, user=Depends(get_current_user)):
    target = await db.users.find_one({"id": body.to_user_id})
    if not target:
        raise HTTPException(404, "Recipient not found")
    doc = {
        "id": str(uuid.uuid4()),
        "from_id": user["id"], "from_name": user["name"], "from_role": user["role"],
        "to_id": body.to_user_id, "to_name": target["name"], "to_role": target["role"],
        "body": body.body, "read": False, "created_at": now_iso(),
    }
    await db.messages.insert_one(doc); doc.pop("_id", None)
    return doc

# --- School modules: Notices, Events, Attendance, Teachers ---
class NoticeIn(BaseModel):
    title: str
    body: str
    target_role: Literal["all", "admin", "driver", "attender", "parent"] = "all"

class EventIn(BaseModel):
    title: str
    date: str  # ISO date
    description: Optional[str] = ""
    event_type: Literal["holiday", "meeting", "exam", "activity", "other"] = "other"

class AttendanceIn(BaseModel):
    student_id: str
    date: str
    status: Literal["present", "absent", "late"]

class TeacherIn(BaseModel):
    name: str
    employee_id: str
    mobile: str
    subjects: List[str] = []
    classes_assigned: List[str] = []
    email: Optional[str] = None
    photo_url: Optional[str] = None

@api.get("/notices")
async def list_notices(user=Depends(get_current_user)):
    q = {"$or": [{"target_role": "all"}, {"target_role": user["role"]}]}
    cursor = db.notices.find(q, {"_id": 0}).sort("created_at", -1).limit(200)
    return await cursor.to_list(200)

@api.post("/notices")
async def create_notice(body: NoticeIn, user=Depends(require_role("admin"))):
    doc = body.model_dump()
    doc.update({"id": str(uuid.uuid4()), "created_by": user["email"], "created_at": now_iso()})
    await db.notices.insert_one(doc); doc.pop("_id", None); return doc

@api.delete("/notices/{nid}")
async def delete_notice(nid: str, user=Depends(require_role("admin"))):
    await db.notices.delete_one({"id": nid}); return {"ok": True}

@api.get("/events")
async def list_events(user=Depends(get_current_user)):
    cursor = db.events.find({}, {"_id": 0}).sort("date", 1).limit(500)
    return await cursor.to_list(500)

@api.post("/events")
async def create_event(body: EventIn, user=Depends(require_role("admin"))):
    doc = body.model_dump()
    doc.update({"id": str(uuid.uuid4()), "created_at": now_iso()})
    await db.events.insert_one(doc); doc.pop("_id", None); return doc

@api.delete("/events/{eid}")
async def delete_event(eid: str, user=Depends(require_role("admin"))):
    await db.events.delete_one({"id": eid}); return {"ok": True}

@api.get("/attendance")
async def list_attendance(date: Optional[str] = None, student_id: Optional[str] = None, user=Depends(get_current_user)):
    q = {}
    if date: q["date"] = date
    if student_id: q["student_id"] = student_id
    cursor = db.attendance.find(q, {"_id": 0}).limit(2000)
    return await cursor.to_list(2000)

@api.post("/attendance")
async def mark_attendance(body: AttendanceIn, user=Depends(get_current_user)):
    if user["role"] not in ("admin", "attender"):
        raise HTTPException(403, "Forbidden")
    existing = await db.attendance.find_one({"student_id": body.student_id, "date": body.date})
    if existing:
        await db.attendance.update_one(
            {"_id": existing["_id"]},
            {"$set": {"status": body.status, "marked_by": user["email"], "updated_at": now_iso()}},
        )
        return {"ok": True, "updated": True}
    doc = body.model_dump()
    doc.update({"id": str(uuid.uuid4()), "marked_by": user["email"], "created_at": now_iso()})
    await db.attendance.insert_one(doc)
    return {"ok": True, "created": True}

@api.get("/teachers")
async def list_teachers(user=Depends(get_current_user)):
    return await list_docs(db.teachers)

@api.post("/teachers")
async def create_teacher(body: TeacherIn, user=Depends(require_role("admin"))):
    return await insert_doc(db.teachers, body.model_dump())

@api.put("/teachers/{tid}")
async def update_teacher(tid: str, body: TeacherIn, user=Depends(require_role("admin"))):
    await db.teachers.update_one({"id": tid}, {"$set": body.model_dump()})
    return await db.teachers.find_one({"id": tid}, {"_id": 0})

@api.delete("/teachers/{tid}")
async def delete_teacher(tid: str, user=Depends(require_role("admin"))):
    await db.teachers.delete_one({"id": tid}); return {"ok": True}

# --- GPS Simulation Background Task ---
SIM_TICK_SECONDS = 3
SIM_STEP_FRACTION = 0.18  # fraction of distance per tick

async def simulate_buses():
    """Move buses along their route stops; update status; emit alerts."""
    while True:
        try:
            buses = await db.buses.find({}, {"_id": 0}).to_list(200)
            for bus in buses:
                if not bus.get("route_id"):
                    continue
                route = await db.routes.find_one({"id": bus["route_id"]}, {"_id": 0})
                if not route or len(route.get("stops", [])) < 2:
                    continue
                stops = route["stops"]
                idx = bus.get("current_stop_index", 0) or 0
                direction = bus.get("direction", 1) or 1

                # Initialize position
                if bus.get("current_lat") is None:
                    cur_lat, cur_lng = stops[0]["lat"], stops[0]["lng"]
                    idx = 0
                else:
                    cur_lat, cur_lng = bus["current_lat"], bus["current_lng"]

                next_idx = idx + direction
                if next_idx >= len(stops):
                    direction = -1; next_idx = idx - 1
                elif next_idx < 0:
                    direction = 1; next_idx = idx + 1

                target = stops[next_idx]
                # move SIM_STEP_FRACTION of remaining distance
                new_lat = cur_lat + (target["lat"] - cur_lat) * SIM_STEP_FRACTION
                new_lng = cur_lng + (target["lng"] - cur_lng) * SIM_STEP_FRACTION
                dist_remaining = haversine_km(new_lat, new_lng, target["lat"], target["lng"])

                # Determine status
                if dist_remaining < 0.05:
                    # arrived at next stop
                    new_lat, new_lng = target["lat"], target["lng"]
                    idx = next_idx
                    status = "stopped"
                    speed = 0.0
                elif dist_remaining < 0.3:
                    status = "slowing"
                    speed = 15.0
                else:
                    status = "moving"
                    speed = 40.0

                await db.buses.update_one(
                    {"id": bus["id"]},
                    {"$set": {
                        "current_lat": new_lat, "current_lng": new_lng,
                        "current_stop_index": idx, "direction": direction,
                        "status": status, "speed": speed,
                        "avg_speed": round((bus.get("avg_speed", speed) * 0.7 + speed * 0.3), 2),
                        "last_update": now_iso(),
                    }}
                )

                # Alert check: if approaching next stop (status=slowing) and students have this as pickup/drop stop
                if status == "slowing" and next_idx != idx:
                    approaching_stop = stops[next_idx]
                    students = await db.students.find({
                        "bus_id": bus["id"],
                        "$or": [
                            {"pickup_stop_id": approaching_stop["id"]},
                            {"drop_stop_id": approaching_stop["id"]},
                        ],
                    }, {"_id": 0}).to_list(100)
                    for s in students:
                        kind = "pickup" if s["pickup_stop_id"] == approaching_stop["id"] else "drop"
                        # avoid duplicates within last 30s
                        existing = await db.alerts.find_one({
                            "student_id": s["id"], "stop_id": approaching_stop["id"],
                            "kind": kind, "acknowledged": False,
                        })
                        if existing:
                            continue
                        await db.alerts.insert_one({
                            "id": str(uuid.uuid4()),
                            "bus_id": bus["id"], "bus_number": bus.get("bus_number"),
                            "student_id": s["id"], "student_name": s["name"],
                            "stop_id": approaching_stop["id"], "stop_name": approaching_stop["name"],
                            "kind": kind, "acknowledged": False,
                            "message": f"Upcoming Stop Alert: {s['name']} – {kind.capitalize()} Stop: {approaching_stop['name']}",
                            "created_at": now_iso(),
                        })
                        # Fire-and-forget notification
                        if s.get("parent_contact"):
                            await send_notification(
                                "sms", s["parent_contact"],
                                f"Vayu Bus Alert",
                                f"{s['name']}'s bus {bus.get('bus_number')} is approaching {approaching_stop['name']} (next stop).",
                            )
        except Exception as e:
            logger.error(f"sim error: {e}")
        await asyncio.sleep(SIM_TICK_SECONDS)

# --- Startup ---
@app.on_event("startup")
async def startup():
    await db.users.create_index("email", unique=True)
    await seed_demo_data()
    asyncio.create_task(simulate_buses())

async def seed_demo_data():
    # Admin
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@vayu.com")
    admin_pwd = os.environ.get("ADMIN_PASSWORD", "admin123")
    if not await db.users.find_one({"email": admin_email}):
        await db.users.insert_one({
            "id": str(uuid.uuid4()), "email": admin_email,
            "password_hash": hash_password(admin_pwd),
            "name": "School Admin", "role": "admin",
            "created_at": now_iso(),
        })
    # Sample driver/attender users
    for ue, pwd, name, role in [
        ("driver1@vayu.com", "driver123", "Rajesh Kumar", "driver"),
        ("attender1@vayu.com", "attender123", "Priya Singh", "attender"),
    ]:
        if not await db.users.find_one({"email": ue}):
            await db.users.insert_one({
                "id": str(uuid.uuid4()), "email": ue,
                "password_hash": hash_password(pwd),
                "name": name, "role": role, "created_at": now_iso(),
            })

    # Demo data only if no buses exist
    if await db.buses.count_documents({}) > 0:
        return

    # Sample route (Bengaluru area coordinates)
    route_stops = [
        {"id": str(uuid.uuid4()), "name": "School Gate",     "lat": 12.9716, "lng": 77.5946},
        {"id": str(uuid.uuid4()), "name": "Indiranagar",     "lat": 12.9784, "lng": 77.6408},
        {"id": str(uuid.uuid4()), "name": "Koramangala",     "lat": 12.9352, "lng": 77.6245},
        {"id": str(uuid.uuid4()), "name": "HSR Layout",      "lat": 12.9116, "lng": 77.6473},
        {"id": str(uuid.uuid4()), "name": "Electronic City", "lat": 12.8458, "lng": 77.6603},
    ]
    route_a = {
        "id": str(uuid.uuid4()), "name": "Route A - South",
        "stops": route_stops, "created_at": now_iso(),
    }
    await db.routes.insert_one(route_a.copy())

    route_b_stops = [
        {"id": str(uuid.uuid4()), "name": "School Gate",   "lat": 12.9716, "lng": 77.5946},
        {"id": str(uuid.uuid4()), "name": "Malleshwaram",  "lat": 13.0035, "lng": 77.5709},
        {"id": str(uuid.uuid4()), "name": "Hebbal",        "lat": 13.0358, "lng": 77.5970},
        {"id": str(uuid.uuid4()), "name": "Yelahanka",     "lat": 13.1007, "lng": 77.5963},
    ]
    route_b = {
        "id": str(uuid.uuid4()), "name": "Route B - North",
        "stops": route_b_stops, "created_at": now_iso(),
    }
    await db.routes.insert_one(route_b.copy())

    # Drivers
    drv1 = {
        "id": str(uuid.uuid4()), "name": "Rajesh Kumar", "driver_code": "DRV-001",
        "mobile": "+91 98765 43210", "license_number": "KA01-20240001",
        "assigned_bus": "KA-01-AB-1234", "emergency_contact": "+91 98765 11111",
        "photo_url": "https://images.unsplash.com/photo-1631798262744-5c15818c2e92?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjY2NzV8MHwxfHNlYXJjaHwxfHxidXMlMjBkcml2ZXIlMjBwb3J0cmFpdHxlbnwwfHx8fDE3ODI3ODIwOTN8MA&ixlib=rb-4.1.0&q=85",
        "created_at": now_iso(),
    }
    drv2 = {
        "id": str(uuid.uuid4()), "name": "Mohan Lal", "driver_code": "DRV-002",
        "mobile": "+91 98765 43211", "license_number": "KA01-20240002",
        "assigned_bus": "KA-01-CD-5678", "emergency_contact": "+91 98765 22222",
        "photo_url": "https://images.pexels.com/photos/16778616/pexels-photo-16778616.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
        "created_at": now_iso(),
    }
    await db.drivers.insert_many([drv1, drv2])

    att1 = {
        "id": str(uuid.uuid4()), "name": "Priya Singh", "employee_id": "EMP-101",
        "mobile": "+91 98765 33333", "assigned_bus": "KA-01-AB-1234",
        "emergency_contact": "+91 98765 44444",
        "photo_url": "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400",
        "created_at": now_iso(),
    }
    att2 = {
        "id": str(uuid.uuid4()), "name": "Anita Sharma", "employee_id": "EMP-102",
        "mobile": "+91 98765 55555", "assigned_bus": "KA-01-CD-5678",
        "emergency_contact": "+91 98765 66666",
        "photo_url": "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=400",
        "created_at": now_iso(),
    }
    await db.attenders.insert_many([att1, att2])

    bus1 = {
        "id": str(uuid.uuid4()), "bus_number": "KA-01-AB-1234",
        "capacity": 40, "route_id": route_a["id"],
        "driver_id": drv1["id"], "attender_id": att1["id"],
        "current_lat": route_stops[0]["lat"], "current_lng": route_stops[0]["lng"],
        "current_stop_index": 0, "status": "moving", "speed": 30.0,
        "direction": 1, "last_update": now_iso(), "created_at": now_iso(),
    }
    bus2 = {
        "id": str(uuid.uuid4()), "bus_number": "KA-01-CD-5678",
        "capacity": 35, "route_id": route_b["id"],
        "driver_id": drv2["id"], "attender_id": att2["id"],
        "current_lat": route_b_stops[0]["lat"], "current_lng": route_b_stops[0]["lng"],
        "current_stop_index": 0, "status": "moving", "speed": 25.0,
        "direction": 1, "last_update": now_iso(), "created_at": now_iso(),
    }
    await db.buses.insert_many([bus1, bus2])

    # Students
    students = [
        ("Rahul Sharma",   "5", "A", route_stops[2]["id"], route_stops[0]["id"], bus1["id"], att1["id"], drv1["id"]),
        ("Aisha Khan",     "6", "B", route_stops[3]["id"], route_stops[0]["id"], bus1["id"], att1["id"], drv1["id"]),
        ("Karthik Reddy",  "4", "A", route_stops[1]["id"], route_stops[0]["id"], bus1["id"], att1["id"], drv1["id"]),
        ("Sneha Patel",    "7", "C", route_stops[4]["id"], route_stops[0]["id"], bus1["id"], att1["id"], drv1["id"]),
        ("Arjun Nair",     "5", "B", route_b_stops[1]["id"], route_b_stops[0]["id"], bus2["id"], att2["id"], drv2["id"]),
        ("Diya Iyer",      "3", "A", route_b_stops[2]["id"], route_b_stops[0]["id"], bus2["id"], att2["id"], drv2["id"]),
        ("Vikram Joshi",   "8", "A", route_b_stops[3]["id"], route_b_stops[0]["id"], bus2["id"], att2["id"], drv2["id"]),
    ]
    photos = [
        "https://images.unsplash.com/photo-1630864972901-052dfdc7fba4?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzZ8MHwxfHNlYXJjaHwxfHxoYXBweSUyMHNjaG9vbCUyMGtpZHxlbnwwfHx8fDE3ODI3ODIwOTN8MA&ixlib=rb-4.1.0&q=85",
        "https://images.unsplash.com/photo-1567057419865-38d8cff1c2b9?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzZ8MHwxfHNlYXJjaHwyfHxoYXBweSUyMHNjaG9vbCUyMGtpZHxlbnwwfHx8fDE3ODI3ODIwOTN8MA&ixlib=rb-4.1.0&q=85",
    ]
    docs = []
    for i, s in enumerate(students):
        docs.append({
            "id": str(uuid.uuid4()),
            "name": s[0], "student_class": s[1], "section": s[2],
            "pickup_stop_id": s[3], "drop_stop_id": s[4],
            "bus_id": s[5], "attender_id": s[6], "driver_id": s[7],
            "parent_contact": f"+91 90000 0{1000+i}",
            "photo_url": photos[i % len(photos)],
            "pickup_status": "pending", "created_at": now_iso(),
        })
    await db.students.insert_many(docs)
    # Seed a sample parent user linked to first student
    first_student = docs[0]
    if not await db.users.find_one({"email": "parent1@vayu.com"}):
        await db.users.insert_one({
            "id": str(uuid.uuid4()), "email": "parent1@vayu.com",
            "password_hash": hash_password("parent123"),
            "name": f"Parent of {first_student['name']}", "role": "parent",
            "student_id": first_student["id"], "created_at": now_iso(),
        })
    logger.info("Seeded demo data.")

@app.on_event("shutdown")
async def shutdown():
    client.close()

app.include_router(api)
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@api.get("/")
async def root():
    return {"app": "Vayu", "status": "ok"}
