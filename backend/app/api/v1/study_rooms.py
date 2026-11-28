import json
from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, WebSocket, WebSocketDisconnect, status
from app.api.deps import require_role, get_current_user
from app.core.security import decode_access_token
from app.db.mongodb import get_database
from app.schemas.study_room import (
    StudyRoomCreate,
    StudyRoomResponse,
    StudyRoomMessageItem,
    LeaderboardItem
)
from app.services.study_room_service import StudyRoomService

router = APIRouter()


@router.post("", response_model=StudyRoomResponse, status_code=status.HTTP_201_CREATED)
async def create_study_room(
    req: StudyRoomCreate,
    current_student: dict = Depends(require_role(["student"]))
):
    """
    Create a new collaborative Virtual Study Room with synchronized Pomodoro timer.
    """
    creator_id = current_student["identifier"]
    creator_name = current_student.get("name") or creator_id
    
    room_doc = await StudyRoomService.create_room(
        data=req.model_dump(),
        creator_id=creator_id,
        creator_name=creator_name
    )

    timer_state = StudyRoomService.get_authoritative_timer(room_doc["room_id"])
    return StudyRoomResponse(
        room_id=room_doc["room_id"],
        name=room_doc["name"],
        subject=room_doc["subject"],
        description=room_doc.get("description", ""),
        is_private=room_doc["is_private"],
        max_participants=room_doc["max_participants"],
        created_by=room_doc["created_by"],
        created_by_name=room_doc["created_by_name"],
        created_at=room_doc["created_at"].isoformat() if isinstance(room_doc["created_at"], datetime) else str(room_doc["created_at"]),
        active_participants_count=0,
        timer=timer_state,
        completed_pomodoros=0
    )


@router.get("", response_model=List[StudyRoomResponse])
async def list_study_rooms(
    search: str = Query("", description="Search by room name, subject or room ID"),
    current_user: dict = Depends(require_role(["student", "teacher", "admin"]))
):
    """
    Browse and search available public Virtual Study Rooms.
    """
    rooms = await StudyRoomService.list_public_rooms(search=search)
    response = []
    for r in rooms:
        response.append(StudyRoomResponse(
            room_id=r["room_id"],
            name=r["name"],
            subject=r["subject"],
            description=r.get("description", ""),
            is_private=r.get("is_private", False),
            max_participants=r.get("max_participants", 10),
            created_by=r.get("created_by", ""),
            created_by_name=r.get("created_by_name", ""),
            created_at=r["created_at"].isoformat() if isinstance(r.get("created_at"), datetime) else str(r.get("created_at")),
            active_participants_count=r.get("active_participants_count", 0),
            timer=r.get("timer"),
            completed_pomodoros=r.get("completed_pomodoros", 0)
        ))
    return response


@router.get("/{room_id}", response_model=StudyRoomResponse)
async def get_study_room_details(
    room_id: str,
    passcode: Optional[str] = Query(None),
    current_user: dict = Depends(require_role(["student", "teacher", "admin"]))
):
    """
    Retrieve live details for a specific Virtual Study Room.
    Enforces passcode for private rooms.
    """
    room = await StudyRoomService.get_room(room_id.upper())
    if not room:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Study Room not found. Please verify the Room ID."
        )

    if room.get("is_private") and room.get("passcode"):
        if passcode != room["passcode"] and current_user.get("identifier") != room["created_by"]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Invalid room passcode. Access denied."
            )

    return StudyRoomResponse(
        room_id=room["room_id"],
        name=room["name"],
        subject=room["subject"],
        description=room.get("description", ""),
        is_private=room.get("is_private", False),
        max_participants=room.get("max_participants", 10),
        created_by=room.get("created_by", ""),
        created_by_name=room.get("created_by_name", ""),
        created_at=room["created_at"].isoformat() if isinstance(room.get("created_at"), datetime) else str(room.get("created_at")),
        active_participants_count=room.get("active_participants_count", 0),
        timer=room.get("timer"),
        completed_pomodoros=room.get("completed_pomodoros", 0)
    )


@router.get("/{room_id}/messages", response_model=List[StudyRoomMessageItem])
async def get_study_room_messages(
    room_id: str,
    limit: int = Query(50, ge=1, le=100),
    current_user: dict = Depends(require_role(["student", "teacher", "admin"]))
):
    """
    Retrieve recent message and chat history for a study room.
    """
    database = await get_database()
    cursor = database.study_room_messages.find({"room_id": room_id.upper()}).sort("timestamp", -1).limit(limit)
    docs = await cursor.to_list(limit)

    return [
        StudyRoomMessageItem(
            id=str(d["_id"]),
            room_id=d["room_id"],
            sender_id=d["sender_id"],
            sender_name=d["sender_name"],
            message=d["message"],
            type=d.get("type", "chat"),
            timestamp=d["timestamp"].isoformat() if isinstance(d["timestamp"], datetime) else str(d["timestamp"])
        )
        for d in reversed(docs)
    ]


@router.get("/{room_id}/leaderboard", response_model=List[LeaderboardItem])
async def get_room_leaderboard(
    room_id: str,
    current_user: dict = Depends(require_role(["student", "teacher", "admin"]))
):
    """
    Retrieve live study room leaderboard based on focused study time and completed sessions.
    """
    leaderboard = await StudyRoomService.get_leaderboard(room_id.upper())
    return [LeaderboardItem(**item) for item in leaderboard]


# ── WebSocket Real-Time Synchronization ──────────────────────────────────────

@router.websocket("/ws/{room_id}")
async def study_room_websocket(websocket: WebSocket, room_id: str):
    """
    Real-time WebSocket endpoint for Virtual Study Room.
    Synchronizes:
    - Participants presence & currently studying topic
    - Authoritative Pomodoro countdown
    - Group live chat & peer encouragement reactions
    """
    # 1. Authenticate via token query param
    token = websocket.query_params.get("token")
    if not token:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return

    try:
        payload = decode_access_token(token)
        identifier = payload.get("identifier")
        role = payload.get("role")
        if not identifier or role != "student":
            await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
            return
    except Exception:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return

    database = await get_database()
    room = await database.study_rooms.find_one({"room_id": room_id.upper()})
    if not room:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return

    # Check participant limit
    active_count = len(StudyRoomService._connections.get(room_id.upper(), []))
    if active_count >= room.get("max_participants", 10):
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return

    # Get student name
    student_profile = await database.students.find_one({"roll_number": identifier})
    student_name = student_profile.get("name") if student_profile else identifier
    student_info = {
        "identifier": identifier,
        "name": student_name,
        "role": role
    }

    normalized_room_id = room_id.upper()
    await StudyRoomService.connect(websocket, normalized_room_id, student_info)

    try:
        while True:
            raw_data = await websocket.receive_text()
            try:
                data = json.loads(raw_data)
            except Exception:
                continue

            event_type = data.get("type")

            # 1. Chat message
            if event_type == "CHAT_MESSAGE":
                msg_text = data.get("message", "").strip()
                if msg_text:
                    await StudyRoomService.add_chat_message(
                        room_id=normalized_room_id,
                        sender_id=identifier,
                        sender_name=student_name,
                        message_text=msg_text,
                        msg_type="chat"
                    )

            # 2. Timer Control (Start / Pause / Reset / Switch Mode)
            elif event_type == "TIMER_CONTROL":
                action = data.get("action")
                mode = data.get("mode")
                await StudyRoomService.handle_timer_action(
                    room_id=normalized_room_id,
                    action=action,
                    mode=mode
                )

            # 3. Status / Topic Update (Study Together Mode)
            elif event_type == "STATUS_UPDATE":
                topic = data.get("current_topic", "General Study")
                studying_status = data.get("status", "studying")
                await StudyRoomService.update_member_status(
                    room_id=normalized_room_id,
                    student_id=identifier,
                    topic=topic,
                    status=studying_status
                )

            # 4. Peer Reaction (Encouragement)
            elif event_type == "SEND_REACTION":
                reaction = data.get("reaction", "🔥")
                await StudyRoomService.broadcast_to_room(normalized_room_id, {
                    "type": "PEER_REACTION",
                    "sender_id": identifier,
                    "sender_name": student_name,
                    "reaction": reaction
                })

            # 5. WebRTC Signaling: Offer
            elif event_type == "WEBRTC_OFFER":
                target_id = data.get("target_id")
                sdp = data.get("sdp")
                if target_id and sdp:
                    await StudyRoomService.send_to_student(normalized_room_id, target_id, {
                        "type": "WEBRTC_OFFER",
                        "sender_id": identifier,
                        "sender_name": student_name,
                        "sdp": sdp
                    })

            # 6. WebRTC Signaling: Answer
            elif event_type == "WEBRTC_ANSWER":
                target_id = data.get("target_id")
                sdp = data.get("sdp")
                if target_id and sdp:
                    await StudyRoomService.send_to_student(normalized_room_id, target_id, {
                        "type": "WEBRTC_ANSWER",
                        "sender_id": identifier,
                        "sender_name": student_name,
                        "sdp": sdp
                    })

            # 7. WebRTC Signaling: ICE Candidate
            elif event_type == "WEBRTC_ICE_CANDIDATE":
                target_id = data.get("target_id")
                candidate = data.get("candidate")
                if target_id and candidate:
                    await StudyRoomService.send_to_student(normalized_room_id, target_id, {
                        "type": "WEBRTC_ICE_CANDIDATE",
                        "sender_id": identifier,
                        "candidate": candidate
                    })

            # 8. Media state change (Mute/Unmute Mic, Video On/Off, Screen Sharing)
            elif event_type == "MEDIA_STATE_CHANGE":
                audio = data.get("audio")
                video = data.get("video")
                screen = data.get("screen")
                await StudyRoomService.update_media_state(
                    room_id=normalized_room_id,
                    student_id=identifier,
                    audio=audio,
                    video=video,
                    screen=screen
                )

            # 9. Active speaker indicator
            elif event_type == "ACTIVE_SPEAKER":
                is_speaking = data.get("is_speaking", False)
                await StudyRoomService.broadcast_to_room(normalized_room_id, {
                    "type": "ACTIVE_SPEAKER",
                    "student_id": identifier,
                    "is_speaking": is_speaking
                }, exclude=websocket)

    except WebSocketDisconnect:
        await StudyRoomService.disconnect(websocket, normalized_room_id, identifier)
    except Exception as e:
        await StudyRoomService.disconnect(websocket, normalized_room_id, identifier)
