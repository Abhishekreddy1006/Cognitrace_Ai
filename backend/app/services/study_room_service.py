import asyncio
import time
import random
import string
from datetime import datetime, timezone
from typing import Dict, List, Any, Optional
from fastapi import WebSocket
from bson import ObjectId
from app.db.mongodb import get_database


class StudyRoomService:
    # In-memory active WebSocket connections per room_id: { room_id: [WebSocket, ...] }
    _connections: Dict[str, List[WebSocket]] = {}
    
    # In-memory member sessions per room_id: { room_id: { student_id: { ... } } }
    _room_members: Dict[str, Dict[str, Any]] = {}

    # In-memory mapping of WebSocket -> student_id per room_id: { room_id: { student_id: WebSocket } }
    _student_sockets: Dict[str, Dict[str, WebSocket]] = {}

    # In-memory active timer state per room_id:
    # {
    #   "mode": "focus", # focus (25m), short_break (5m), long_break (15m)
    #   "status": "paused", # running, paused
    #   "duration_seconds": 1500,
    #   "seconds_remaining": 1500,
    #   "target_end_timestamp": None,
    #   "last_tick": timestamp
    # }
    _timers: Dict[str, Dict[str, Any]] = {}

    @classmethod
    def generate_room_id(cls, prefix: str = "") -> str:
        clean = "".join(filter(str.isalnum, prefix)).upper()[:4]
        suffix = "".join(random.choices(string.digits, k=4))
        return f"{clean or 'ROOM'}{suffix}"

    @classmethod
    async def create_room(cls, data: dict, creator_id: str, creator_name: str) -> dict:
        database = await get_database()
        
        req_id = data.get("room_id")
        if req_id and req_id.strip():
            room_id = req_id.strip().upper()
            existing = await database.study_rooms.find_one({"room_id": room_id})
            if existing:
                room_id = cls.generate_room_id(room_id)
        else:
            room_id = cls.generate_room_id(data.get("subject", "STUDY"))

        now = datetime.now(timezone.utc)
        room_doc = {
            "room_id": room_id,
            "name": data["name"],
            "subject": data["subject"],
            "description": data.get("description", ""),
            "is_private": bool(data.get("is_private", False)),
            "passcode": data.get("passcode") if data.get("is_private") else None,
            "max_participants": int(data.get("max_participants", 10)),
            "created_by": creator_id,
            "created_by_name": creator_name,
            "created_at": now,
            "completed_pomodoros": 0,
            "total_study_seconds": 0,
            "timer": {
                "duration_minutes": 25,
                "mode": "focus",
                "status": "paused",
                "seconds_remaining": 1500,
                "target_end_timestamp": None
            }
        }
        await database.study_rooms.insert_one(room_doc)

        # Initialize timer state
        cls._timers[room_id] = {
            "mode": "focus",
            "status": "paused",
            "duration_seconds": 1500,
            "seconds_remaining": 1500,
            "target_end_timestamp": None
        }

        # Insert system welcome message
        welcome_msg = {
            "room_id": room_id,
            "sender_id": "SYSTEM",
            "sender_name": "LearnAI Study Bot",
            "message": f"Welcome to {data['name']}! Room created by {creator_name}. Start a Pomodoro focus session or discuss study goals here.",
            "type": "system",
            "timestamp": now
        }
        await database.study_room_messages.insert_one(welcome_msg)

        return room_doc

    @classmethod
    async def get_room(cls, room_id: str) -> Optional[dict]:
        database = await get_database()
        room = await database.study_rooms.find_one({"room_id": room_id.upper()})
        if not room:
            return None
        
        # Inject live timer and active participants
        room_id = room["room_id"]
        timer_state = cls.get_authoritative_timer(room_id)
        room["timer"] = timer_state
        room["active_participants_count"] = len(cls._connections.get(room_id, []))
        return room

    @classmethod
    async def list_public_rooms(cls, search: str = "") -> List[dict]:
        database = await get_database()
        query = {"is_private": False}
        if search and search.strip():
            rgx = {"$regex": search.strip(), "$options": "i"}
            query["$or"] = [{"name": rgx}, {"subject": rgx}, {"room_id": rgx}]

        cursor = database.study_rooms.find(query).sort("created_at", -1).limit(40)
        rooms = await cursor.to_list(40)
        
        result = []
        for r in rooms:
            rid = r["room_id"]
            r["active_participants_count"] = len(cls._connections.get(rid, []))
            r["timer"] = cls.get_authoritative_timer(rid)
            result.append(r)
        return result

    @classmethod
    def get_authoritative_timer(cls, room_id: str) -> dict:
        """
        Calculate authoritative synchronized countdown based on target end timestamp.
        """
        if room_id not in cls._timers:
            cls._timers[room_id] = {
                "mode": "focus",
                "status": "paused",
                "duration_seconds": 1500,
                "seconds_remaining": 1500,
                "target_end_timestamp": None
            }

        timer = cls._timers[room_id]
        if timer["status"] == "running" and timer["target_end_timestamp"]:
            now_ts = time.time()
            rem = max(0, int(timer["target_end_timestamp"] - now_ts))
            timer["seconds_remaining"] = rem
            if rem <= 0:
                # Timer finished!
                timer["status"] = "paused"
                timer["target_end_timestamp"] = None
                # If focus finished, prepare break
                if timer["mode"] == "focus":
                    timer["mode"] = "short_break"
                    timer["duration_seconds"] = 300
                    timer["seconds_remaining"] = 300
                else:
                    timer["mode"] = "focus"
                    timer["duration_seconds"] = 1500
                    timer["seconds_remaining"] = 1500

        return {
            "mode": timer["mode"],
            "status": timer["status"],
            "duration_minutes": timer["duration_seconds"] // 60,
            "seconds_remaining": timer["seconds_remaining"],
            "target_end_timestamp": timer.get("target_end_timestamp")
        }

    @classmethod
    async def handle_timer_action(cls, room_id: str, action: str, mode: Optional[str] = None) -> dict:
        """
        Actions: start, pause, reset, switch_mode
        """
        timer = cls._timers.setdefault(room_id, {
            "mode": "focus",
            "status": "paused",
            "duration_seconds": 1500,
            "seconds_remaining": 1500,
            "target_end_timestamp": None
        })

        if action == "switch_mode" and mode:
            timer["mode"] = mode
            if mode == "focus":
                timer["duration_seconds"] = 1500
            elif mode == "short_break":
                timer["duration_seconds"] = 300
            elif mode == "long_break":
                timer["duration_seconds"] = 900
            timer["seconds_remaining"] = timer["duration_seconds"]
            timer["status"] = "paused"
            timer["target_end_timestamp"] = None

        elif action == "start":
            timer["status"] = "running"
            timer["target_end_timestamp"] = time.time() + timer["seconds_remaining"]

        elif action == "pause":
            cls.get_authoritative_timer(room_id)
            timer["status"] = "paused"
            timer["target_end_timestamp"] = None

        elif action == "reset":
            timer["status"] = "paused"
            timer["target_end_timestamp"] = None
            if timer["mode"] == "focus":
                timer["seconds_remaining"] = 1500
            elif timer["mode"] == "short_break":
                timer["seconds_remaining"] = 300
            else:
                timer["seconds_remaining"] = 900

        # Broadcast updated timer to room
        updated_timer = cls.get_authoritative_timer(room_id)
        await cls.broadcast_to_room(room_id, {
            "type": "TIMER_UPDATE",
            "timer": updated_timer
        })
        return updated_timer

    # ── WebSocket Connection Management ──────────────────────────────────────

    @classmethod
    async def connect(cls, websocket: WebSocket, room_id: str, student_info: dict):
        await websocket.accept()
        cls._connections.setdefault(room_id, []).append(websocket)
        
        sid = student_info["identifier"]
        cls._student_sockets.setdefault(room_id, {})[sid] = websocket
        members = cls._room_members.setdefault(room_id, {})
        members[sid] = {
            "student_id": sid,
            "student_name": student_info.get("name") or sid,
            "status": "studying",
            "current_topic": "General Study",
            "joined_at": time.time(),
            "audio_enabled": True,
            "video_enabled": True,
            "screen_sharing": False,
            "study_seconds": members.get(sid, {}).get("study_seconds", 0),
            "completed_pomodoros": members.get(sid, {}).get("completed_pomodoros", 0)
        }

        # Send initial full state to connecting client
        database = await get_database()
        recent_messages = await database.study_room_messages.find({"room_id": room_id}).sort("timestamp", -1).limit(40).to_list(40)
        formatted_messages = [
            {
                "id": str(m["_id"]),
                "room_id": m["room_id"],
                "sender_id": m["sender_id"],
                "sender_name": m["sender_name"],
                "message": m["message"],
                "type": m.get("type", "chat"),
                "timestamp": m["timestamp"].isoformat() if isinstance(m["timestamp"], datetime) else str(m["timestamp"])
            }
            for m in reversed(recent_messages)
        ]

        # Send ROOM_INIT
        await websocket.send_json({
            "type": "ROOM_INIT",
            "timer": cls.get_authoritative_timer(room_id),
            "participants": list(members.values()),
            "messages": formatted_messages,
            "my_id": sid
        })

        # Broadcast MEMBER_JOINED to other members
        await cls.broadcast_to_room(room_id, {
            "type": "MEMBER_JOINED",
            "member": members[sid],
            "total_online": len(cls._connections[room_id])
        }, exclude=websocket)

    @classmethod
    async def disconnect(cls, websocket: WebSocket, room_id: str, student_id: str):
        if room_id in cls._connections and websocket in cls._connections[room_id]:
            cls._connections[room_id].remove(websocket)

        if room_id in cls._student_sockets and student_id in cls._student_sockets[room_id]:
            if cls._student_sockets[room_id][student_id] == websocket:
                del cls._student_sockets[room_id][student_id]

        if room_id in cls._room_members and student_id in cls._room_members[room_id]:
            member = cls._room_members[room_id][student_id]
            # Accumulate elapsed time
            elapsed = int(time.time() - member["joined_at"])
            member["study_seconds"] += max(0, elapsed)
            
            # Persist analytics in MongoDB
            database = await get_database()
            await database.study_room_analytics.update_one(
                {"room_id": room_id, "student_id": student_id},
                {
                    "$set": {
                        "student_name": member["student_name"],
                        "current_topic": member["current_topic"],
                        "last_active": datetime.now(timezone.utc)
                    },
                    "$inc": {
                        "total_study_seconds": max(0, elapsed)
                    }
                },
                upsert=True
            )

            # If no other sockets for this student, remove
            del cls._room_members[room_id][student_id]

        await cls.broadcast_to_room(room_id, {
            "type": "MEMBER_LEFT",
            "student_id": student_id,
            "total_online": len(cls._connections.get(room_id, []))
        })

    @classmethod
    async def send_to_student(cls, room_id: str, target_student_id: str, payload: dict):
        """
        Send a direct message (e.g. WebRTC offer/answer/ICE candidate) to a specific student in the room.
        """
        sockets = cls._student_sockets.get(room_id, {})
        ws = sockets.get(target_student_id)
        if ws:
            try:
                await ws.send_json(payload)
                return True
            except Exception:
                pass
        return False

    @classmethod
    async def update_media_state(cls, room_id: str, student_id: str, audio: Optional[bool] = None, video: Optional[bool] = None, screen: Optional[bool] = None):
        members = cls._room_members.get(room_id, {})
        if student_id in members:
            if audio is not None:
                members[student_id]["audio_enabled"] = audio
            if video is not None:
                members[student_id]["video_enabled"] = video
            if screen is not None:
                members[student_id]["screen_sharing"] = screen
            
            await cls.broadcast_to_room(room_id, {
                "type": "MEDIA_STATE_UPDATE",
                "student_id": student_id,
                "audio_enabled": members[student_id].get("audio_enabled", True),
                "video_enabled": members[student_id].get("video_enabled", True),
                "screen_sharing": members[student_id].get("screen_sharing", False)
            })

    @classmethod
    async def broadcast_to_room(cls, room_id: str, payload: dict, exclude: Optional[WebSocket] = None):
        connections = cls._connections.get(room_id, [])
        dead_sockets = []
        for ws in connections:
            if ws != exclude:
                try:
                    await ws.send_json(payload)
                except Exception:
                    dead_sockets.append(ws)

        for ds in dead_sockets:
            if ds in connections:
                connections.remove(ds)

    @classmethod
    async def add_chat_message(cls, room_id: str, sender_id: str, sender_name: str, message_text: str, msg_type: str = "chat") -> dict:
        database = await get_database()
        now = datetime.now(timezone.utc)
        doc = {
            "room_id": room_id,
            "sender_id": sender_id,
            "sender_name": sender_name,
            "message": message_text.strip(),
            "type": msg_type,
            "timestamp": now
        }
        res = await database.study_room_messages.insert_one(doc)
        
        msg_payload = {
            "id": str(res.inserted_id),
            "room_id": room_id,
            "sender_id": sender_id,
            "sender_name": sender_name,
            "message": doc["message"],
            "type": msg_type,
            "timestamp": now.isoformat()
        }
        
        await cls.broadcast_to_room(room_id, {
            "type": "NEW_MESSAGE",
            "message": msg_payload
        })
        return msg_payload

    @classmethod
    async def update_member_status(cls, room_id: str, student_id: str, topic: str, status: str):
        members = cls._room_members.get(room_id, {})
        if student_id in members:
            members[student_id]["current_topic"] = topic[:60]
            members[student_id]["status"] = status
            await cls.broadcast_to_room(room_id, {
                "type": "MEMBER_STATUS_UPDATE",
                "student_id": student_id,
                "current_topic": topic[:60],
                "status": status
            })

    @classmethod
    async def get_leaderboard(cls, room_id: str) -> List[dict]:
        database = await get_database()
        # Fetch from analytics and in-memory live state
        cursor = database.study_room_analytics.find({"room_id": room_id}).sort("total_study_seconds", -1).limit(20)
        docs = await cursor.to_list(20)
        
        members = cls._room_members.get(room_id, {})
        result = []
        seen = set()

        for d in docs:
            sid = d["student_id"]
            seen.add(sid)
            active_mem = members.get(sid)
            live_sec = int(time.time() - active_mem["joined_at"]) if active_mem else 0
            tot_sec = d.get("total_study_seconds", 0) + live_sec

            result.append({
                "student_id": sid,
                "student_name": d.get("student_name", sid),
                "total_study_minutes": round(tot_sec / 60),
                "completed_sessions": d.get("completed_pomodoros", 0) or round(tot_sec / 1500),
                "status": active_mem.get("status", "offline") if active_mem else "offline",
                "current_topic": active_mem.get("current_topic", "Completed session") if active_mem else "Offline"
            })

        # Add currently connected members not yet flushed to db
        for sid, mem in members.items():
            if sid not in seen:
                live_sec = int(time.time() - mem["joined_at"])
                result.append({
                    "student_id": sid,
                    "student_name": mem["student_name"],
                    "total_study_minutes": round(live_sec / 60),
                    "completed_sessions": mem.get("completed_pomodoros", 0),
                    "status": mem.get("status", "studying"),
                    "current_topic": mem.get("current_topic", "General Study")
                })

        result.sort(key=lambda x: x["total_study_minutes"], reverse=True)
        return result
