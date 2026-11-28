import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  MonitorUp,
  PhoneOff,
  Users,
  MessageSquare,
  Clock,
  Settings,
  Sparkles,
  Flame,
  Award,
  Copy,
  Check,
  ArrowLeft,
  Send,
  Smile,
  ShieldCheck,
  AlertCircle,
  Play,
  Pause,
  RotateCcw,
  Coffee,
  Brain,
  Volume2,
  Maximize,
  Minimize,
  Grid,
  ChevronRight,
  MoreVertical,
  Sliders,
  X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

// Standard Google & STUN configuration for WebRTC
const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:stun3.l.google.com:19302' },
    { urls: 'stun:stun4.l.google.com:19302' }
  ]
};

export default function StudentLiveStudyRoom() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  // Room metadata & Auth
  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [passcodePrompt, setPasscodePrompt] = useState(false);
  const [passcodeInput, setPasscodeInput] = useState('');

  // Meeting Lobby / Pre-join State
  const [inLobby, setInLobby] = useState(true);
  const [lobbyAudioEnabled, setLobbyAudioEnabled] = useState(true);
  const [lobbyVideoEnabled, setLobbyVideoEnabled] = useState(true);
  const [permissionError, setPermissionError] = useState('');

  // In-Call Media States
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);

  // Active side panel: null | 'chat' | 'participants' | 'timer' | 'settings'
  const [activePanel, setActivePanel] = useState(null);

  // Active speaker detection
  const [speakingUsers, setSpeakingUsers] = useState({});

  // Remote Streams map: { [student_id]: MediaStream }
  const [remoteStreams, setRemoteStreams] = useState({});

  // Remote Media States: { [student_id]: { audio: bool, video: bool, screen: bool } }
  const [peerMediaStates, setPeerMediaStates] = useState({});

  // Room presence & chat
  const [participants, setParticipants] = useState([]);
  const [messages, setMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [reactionBanner, setReactionBanner] = useState(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [meetingDurationSec, setMeetingDurationSec] = useState(0);

  // Authoritative Pomodoro Timer
  const [timer, setTimer] = useState({
    mode: 'focus',
    status: 'paused',
    duration_minutes: 25,
    seconds_remaining: 1500
  });
  const [completedSessions, setCompletedSessions] = useState(0);
  const [leaderboard, setLeaderboard] = useState([]);

  // Study Topic
  const [myTopic, setMyTopic] = useState('DSA Recursion & Trees');

  // Audio / Video device choices
  const [audioDevices, setAudioDevices] = useState([]);
  const [videoDevices, setVideoDevices] = useState([]);
  const [selectedAudioDevice, setSelectedAudioDevice] = useState('');
  const [selectedVideoDevice, setSelectedVideoDevice] = useState('');

  // References
  const localVideoRef = useRef(null);
  const lobbyVideoRef = useRef(null);
  const localStreamRef = useRef(null);
  const screenStreamRef = useRef(null);
  const peerConnectionsRef = useRef({}); // { [student_id]: RTCPeerConnection }
  const socketRef = useRef(null);
  const chatScrollRef = useRef(null);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const speechIntervalRef = useRef(null);
  const meetingStartTimeRef = useRef(Date.now());

  // ──────────────────────────────────────────────────────────────────────────
  // 1. Fetch Room Metadata & Passcode check
  // ──────────────────────────────────────────────────────────────────────────
  const fetchRoomDetails = async (code = '') => {
    setLoading(true);
    setError('');
    const token = localStorage.getItem('learnai_token');
    try {
      const url = `/api/v1/study-rooms/${encodeURIComponent(roomId)}${code ? `?passcode=${encodeURIComponent(code)}` : ''}`;
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.status === 403) {
        setPasscodePrompt(true);
        setLoading(false);
        return;
      }
      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.detail || 'Could not access study room.');
      }
      const data = await res.json();
      setRoom(data);
      if (data.timer) setTimer(data.timer);
      setCompletedSessions(data.completed_pomodoros || 0);
      setPasscodePrompt(false);
    } catch (err) {
      setError(err.message || 'Failed to load study room.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRoomDetails();
  }, [roomId]);

  // ──────────────────────────────────────────────────────────────────────────
  // 2. Fetch Devices & Initialize Lobby Preview
  // ──────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    let previewStream = null;

    const initDevicesAndPreview = async () => {
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const audios = devices.filter((d) => d.kind === 'audioinput');
        const videos = devices.filter((d) => d.kind === 'videoinput');
        setAudioDevices(audios);
        setVideoDevices(videos);
        if (audios.length > 0) setSelectedAudioDevice(audios[0].deviceId);
        if (videos.length > 0) setSelectedVideoDevice(videos[0].deviceId);

        // Request initial preview stream
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: { width: { ideal: 1280 }, height: { ideal: 720 } }
        });
        previewStream = stream;
        localStreamRef.current = stream;

        if (lobbyVideoRef.current) {
          lobbyVideoRef.current.srcObject = stream;
        }
      } catch (err) {
        console.warn('Lobby camera/mic error:', err);
        setPermissionError(
          'Camera or microphone access denied or unavailable. You can still join with audio/video off.'
        );
        setLobbyAudioEnabled(false);
        setLobbyVideoEnabled(false);
        setIsAudioMuted(true);
        setIsVideoOff(true);
      }
    };

    if (inLobby) {
      initDevicesAndPreview();
    }

    return () => {
      if (previewStream && inLobby) {
        previewStream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [inLobby]);

  // Handle toggles inside the lobby
  const toggleLobbyAudio = () => {
    const next = !lobbyAudioEnabled;
    setLobbyAudioEnabled(next);
    setIsAudioMuted(!next);
    if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach((t) => {
        t.enabled = next;
      });
    }
  };

  const toggleLobbyVideo = () => {
    const next = !lobbyVideoEnabled;
    setLobbyVideoEnabled(next);
    setIsVideoOff(!next);
    if (localStreamRef.current) {
      localStreamRef.current.getVideoTracks().forEach((t) => {
        t.enabled = next;
      });
    }
  };

  // ──────────────────────────────────────────────────────────────────────────
  // 3. Enter Meeting & Connect WebRTC Signaling via WebSocket
  // ──────────────────────────────────────────────────────────────────────────
  const joinMeeting = async () => {
    setInLobby(false);
    meetingStartTimeRef.current = Date.now();

    // If local stream does not exist or was stopped, attempt to get it
    if (!localStreamRef.current || localStreamRef.current.getTracks().every((t) => t.readyState === 'ended')) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: lobbyAudioEnabled,
          video: lobbyVideoEnabled ? { width: { ideal: 1280 }, height: { ideal: 720 } } : false
        });
        localStreamRef.current = stream;
      } catch (err) {
        console.warn('Media init on join error:', err);
      }
    } else {
      // Ensure tracks match initial lobby states
      localStreamRef.current.getAudioTracks().forEach((t) => (t.enabled = lobbyAudioEnabled));
      localStreamRef.current.getVideoTracks().forEach((t) => (t.enabled = lobbyVideoEnabled));
    }

    if (localVideoRef.current && localStreamRef.current) {
      localVideoRef.current.srcObject = localStreamRef.current;
    }

    // Initialize local voice activity detection (active speaker)
    setupAudioActivityDetection();

    // Connect WebSocket
    connectRoomWebSocket();
  };

  // Setup Web Audio API to detect speaking level
  const setupAudioActivityDetection = () => {
    if (!localStreamRef.current) return;
    const audioTrack = localStreamRef.current.getAudioTracks()[0];
    if (!audioTrack) return;

    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      const audioCtx = new AudioContext();
      audioContextRef.current = audioCtx;
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      analyserRef.current = analyser;

      const source = audioCtx.createMediaStreamSource(localStreamRef.current);
      source.connect(analyser);

      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      let wasSpeaking = false;
      speechIntervalRef.current = setInterval(() => {
        if (!analyserRef.current || isAudioMuted) {
          if (wasSpeaking) {
            wasSpeaking = false;
            sendWsMessage({ type: 'ACTIVE_SPEAKER', is_speaking: false });
          }
          return;
        }
        analyserRef.current.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < bufferLength; i++) {
          sum += dataArray[i];
        }
        const average = sum / bufferLength;
        const isSpeakingNow = average > 28;

        if (isSpeakingNow !== wasSpeaking) {
          wasSpeaking = isSpeakingNow;
          sendWsMessage({ type: 'ACTIVE_SPEAKER', is_speaking: isSpeakingNow });
          setSpeakingUsers((prev) => ({ ...prev, [user?.identifier]: isSpeakingNow }));
        }
      }, 350);
    } catch (e) {
      console.warn('Audio activity detection not supported:', e);
    }
  };

  // ──────────────────────────────────────────────────────────────────────────
  // 4. WebSocket Signaling & Room Synchronization
  // ──────────────────────────────────────────────────────────────────────────
  const connectRoomWebSocket = () => {
    const token = localStorage.getItem('learnai_token');
    if (!token) return;

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/api/v1/study-rooms/ws/${roomId}?token=${encodeURIComponent(token)}`;

    const ws = new WebSocket(wsUrl);
    socketRef.current = ws;

    ws.onopen = () => {
      console.log('[Meet WS] Connected to room:', roomId);
      // Broadcast initial media states
      sendWsMessage({
        type: 'MEDIA_STATE_CHANGE',
        audio: !isAudioMuted,
        video: !isVideoOff,
        screen: isScreenSharing
      });
    };

    ws.onmessage = async (event) => {
      try {
        const data = JSON.parse(event.data);

        // Room state initialization
        if (data.type === 'ROOM_INIT') {
          if (data.timer) setTimer(data.timer);
          if (data.participants) {
            setParticipants(data.participants);
            // Initiate WebRTC peer connection to every existing participant
            data.participants.forEach((p) => {
              if (p.student_id !== user?.identifier) {
                initiatePeerConnection(p.student_id, true);
              }
            });
          }
          if (data.messages) setMessages(data.messages);
        }

        // New Member Joined
        else if (data.type === 'MEMBER_JOINED') {
          const newMember = data.member;
          setParticipants((prev) => {
            const exists = prev.some((p) => p.student_id === newMember.student_id);
            return exists ? prev : [...prev, newMember];
          });
          // The new member will receive ROOM_INIT and will call us (polite peer pattern)
        }

        // Member Left
        else if (data.type === 'MEMBER_LEFT') {
          const leftId = data.student_id;
          setParticipants((prev) => prev.filter((p) => p.student_id !== leftId));
          closePeerConnection(leftId);
        }

        // Chat Message
        else if (data.type === 'NEW_MESSAGE') {
          setMessages((prev) => [...prev, data.message]);
        }

        // Timer Update
        else if (data.type === 'TIMER_UPDATE') {
          setTimer(data.timer);
        }

        // Peer Encouragement Reaction
        else if (data.type === 'PEER_REACTION') {
          triggerReactionAnimation(data.sender_name, data.reaction);
        }

        // Media State Update from peers (audio/video/screen)
        else if (data.type === 'MEDIA_STATE_UPDATE') {
          setPeerMediaStates((prev) => ({
            ...prev,
            [data.student_id]: {
              audio: data.audio_enabled,
              video: data.video_enabled,
              screen: data.screen_sharing
            }
          }));
        }

        // Active Speaker Update
        else if (data.type === 'ACTIVE_SPEAKER') {
          setSpeakingUsers((prev) => ({
            ...prev,
            [data.student_id]: data.is_speaking
          }));
        }

        // WebRTC Signaling: Offer received
        else if (data.type === 'WEBRTC_OFFER') {
          await handleReceiveOffer(data.sender_id, data.sdp);
        }

        // WebRTC Signaling: Answer received
        else if (data.type === 'WEBRTC_ANSWER') {
          await handleReceiveAnswer(data.sender_id, data.sdp);
        }

        // WebRTC Signaling: ICE Candidate received
        else if (data.type === 'WEBRTC_ICE_CANDIDATE') {
          await handleReceiveCandidate(data.sender_id, data.candidate);
        }
      } catch (err) {
        console.error('[Meet WS] Message parsing error:', err);
      }
    };

    ws.onerror = (err) => {
      console.warn('[Meet WS] WebSocket error:', err);
    };

    ws.onclose = () => {
      console.log('[Meet WS] Disconnected.');
    };
  };

  const sendWsMessage = (msg) => {
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify(msg));
    }
  };

  // ──────────────────────────────────────────────────────────────────────────
  // 5. Full WebRTC Peer Connection Implementation (Mesh Architecture)
  // ──────────────────────────────────────────────────────────────────────────
  const createPeerConnection = (targetStudentId) => {
    if (peerConnectionsRef.current[targetStudentId]) {
      return peerConnectionsRef.current[targetStudentId];
    }

    const pc = new RTCPeerConnection(ICE_SERVERS);
    peerConnectionsRef.current[targetStudentId] = pc;

    // Attach local media tracks (Camera/Mic or Screen)
    const streamToAttach = isScreenSharing && screenStreamRef.current
      ? screenStreamRef.current
      : localStreamRef.current;

    if (streamToAttach) {
      streamToAttach.getTracks().forEach((track) => {
        pc.addTrack(track, streamToAttach);
      });
    }

    // ICE Candidate generation -> send to peer via signaling
    pc.onicecandidate = (event) => {
      if (event.candidate) {
        sendWsMessage({
          type: 'WEBRTC_ICE_CANDIDATE',
          target_id: targetStudentId,
          candidate: event.candidate
        });
      }
    };

    // Receive remote media tracks -> update remoteStreams state
    pc.ontrack = (event) => {
      const [remoteStream] = event.streams;
      if (remoteStream) {
        setRemoteStreams((prev) => ({
          ...prev,
          [targetStudentId]: remoteStream
        }));
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'disconnected' || pc.connectionState === 'failed' || pc.connectionState === 'closed') {
        closePeerConnection(targetStudentId);
      }
    };

    return pc;
  };

  // Caller: initiate offer
  const initiatePeerConnection = async (targetStudentId, isInitiator) => {
    const pc = createPeerConnection(targetStudentId);
    if (!isInitiator) return;

    try {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      sendWsMessage({
        type: 'WEBRTC_OFFER',
        target_id: targetStudentId,
        sdp: offer
      });
    } catch (err) {
      console.error(`Error creating WebRTC offer to ${targetStudentId}:`, err);
    }
  };

  // Callee: handle incoming offer
  const handleReceiveOffer = async (senderId, sdp) => {
    const pc = createPeerConnection(senderId);
    try {
      await pc.setRemoteDescription(new RTCSessionDescription(sdp));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      sendWsMessage({
        type: 'WEBRTC_ANSWER',
        target_id: senderId,
        sdp: answer
      });
    } catch (err) {
      console.error(`Error handling WebRTC offer from ${senderId}:`, err);
    }
  };

  // Caller: handle incoming answer
  const handleReceiveAnswer = async (senderId, sdp) => {
    const pc = peerConnectionsRef.current[senderId];
    if (pc) {
      try {
        await pc.setRemoteDescription(new RTCSessionDescription(sdp));
      } catch (err) {
        console.error(`Error setting remote description from ${senderId}:`, err);
      }
    }
  };

  // Handle incoming ICE candidates
  const handleReceiveCandidate = async (senderId, candidate) => {
    const pc = peerConnectionsRef.current[senderId];
    if (pc && candidate) {
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (err) {
        console.error(`Error adding ICE candidate from ${senderId}:`, err);
      }
    }
  };

  const closePeerConnection = (studentId) => {
    if (peerConnectionsRef.current[studentId]) {
      peerConnectionsRef.current[studentId].close();
      delete peerConnectionsRef.current[studentId];
    }
    setRemoteStreams((prev) => {
      const updated = { ...prev };
      delete updated[studentId];
      return updated;
    });
    setPeerMediaStates((prev) => {
      const updated = { ...prev };
      delete updated[studentId];
      return updated;
    });
    setSpeakingUsers((prev) => {
      const updated = { ...prev };
      delete updated[studentId];
      return updated;
    });
  };

  // ──────────────────────────────────────────────────────────────────────────
  // 6. In-Call Toolbar Actions (Mic, Cam, Screen Share, Leave)
  // ──────────────────────────────────────────────────────────────────────────
  const toggleAudio = () => {
    const newMuted = !isAudioMuted;
    setIsAudioMuted(newMuted);

    if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach((track) => {
        track.enabled = !newMuted;
      });
    }

    sendWsMessage({
      type: 'MEDIA_STATE_CHANGE',
      audio: !newMuted,
      video: !isVideoOff,
      screen: isScreenSharing
    });
  };

  const toggleVideo = () => {
    const newVideoOff = !isVideoOff;
    setIsVideoOff(newVideoOff);

    if (localStreamRef.current) {
      localStreamRef.current.getVideoTracks().forEach((track) => {
        track.enabled = !newVideoOff;
      });
    }

    sendWsMessage({
      type: 'MEDIA_STATE_CHANGE',
      audio: !isAudioMuted,
      video: !newVideoOff,
      screen: isScreenSharing
    });
  };

  const toggleScreenShare = async () => {
    if (isScreenSharing) {
      // Stop screen sharing -> revert to camera video
      stopScreenSharing();
    } else {
      try {
        const screenStream = await navigator.mediaDevices.getDisplayMedia({
          video: { cursor: 'always' },
          audio: false
        });
        screenStreamRef.current = screenStream;
        setIsScreenSharing(true);

        const screenVideoTrack = screenStream.getVideoTracks()[0];

        // Replace track on all existing peer connections
        Object.values(peerConnectionsRef.current).forEach((pc) => {
          const senders = pc.getSenders();
          const videoSender = senders.find((s) => s.track && s.track.kind === 'video');
          if (videoSender) {
            videoSender.replaceTrack(screenVideoTrack);
          }
        });

        if (localVideoRef.current) {
          localVideoRef.current.srcObject = screenStream;
        }

        // When user clicks native browser "Stop sharing" button
        screenVideoTrack.onended = () => {
          stopScreenSharing();
        };

        sendWsMessage({
          type: 'MEDIA_STATE_CHANGE',
          audio: !isAudioMuted,
          video: !isVideoOff,
          screen: true
        });
      } catch (err) {
        console.warn('Screen sharing cancelled or failed:', err);
      }
    }
  };

  const stopScreenSharing = () => {
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
    }
    setIsScreenSharing(false);

    // Revert video track to local camera track
    if (localStreamRef.current) {
      const cameraVideoTrack = localStreamRef.current.getVideoTracks()[0];
      if (cameraVideoTrack) {
        Object.values(peerConnectionsRef.current).forEach((pc) => {
          const senders = pc.getSenders();
          const videoSender = senders.find((s) => s.track && s.track.kind === 'video');
          if (videoSender) {
            videoSender.replaceTrack(cameraVideoTrack);
          }
        });
      }
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = localStreamRef.current;
      }
    }

    sendWsMessage({
      type: 'MEDIA_STATE_CHANGE',
      audio: !isAudioMuted,
      video: !isVideoOff,
      screen: false
    });
  };

  const leaveMeeting = () => {
    // 1. Stop local media tracks
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
    }
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((t) => t.stop());
    }
    // 2. Close peer connections
    Object.keys(peerConnectionsRef.current).forEach((sid) => {
      closePeerConnection(sid);
    });
    // 3. Stop audio analyser
    if (speechIntervalRef.current) clearInterval(speechIntervalRef.current);
    if (audioContextRef.current) audioContextRef.current.close().catch(() => {});
    // 4. Close WebSocket
    if (socketRef.current) {
      socketRef.current.close();
    }
    navigate('/student/study-rooms');
  };

  // Clean up on component unmount
  useEffect(() => {
    return () => {
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (screenStreamRef.current) {
        screenStreamRef.current.getTracks().forEach((t) => t.stop());
      }
      Object.keys(peerConnectionsRef.current).forEach((sid) => {
        closePeerConnection(sid);
      });
      if (speechIntervalRef.current) clearInterval(speechIntervalRef.current);
      if (audioContextRef.current) audioContextRef.current.close().catch(() => {});
      if (socketRef.current) socketRef.current.close();
    };
  }, []);

  // Meeting duration timer (increments every second)
  useEffect(() => {
    if (inLobby) return;
    const interval = setInterval(() => {
      const elapsed = Math.floor((Date.now() - meetingStartTimeRef.current) / 1000);
      setMeetingDurationSec(elapsed);
    }, 1000);
    return () => clearInterval(interval);
  }, [inLobby]);

  const formatMeetingDuration = (sec) => {
    const mins = Math.floor(sec / 60);
    const secs = sec % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // ──────────────────────────────────────────────────────────────────────────
  // 7. Pomodoro Timer & Leaderboard
  // ──────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    const fetchLeaderboard = async () => {
      const token = localStorage.getItem('learnai_token');
      try {
        const res = await fetch(`/api/v1/study-rooms/${encodeURIComponent(roomId)}/leaderboard`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setLeaderboard(data);
        }
      } catch (err) {
        console.warn('Leaderboard error:', err);
      }
    };

    if (!loading && room && !inLobby) {
      fetchLeaderboard();
      const interval = setInterval(fetchLeaderboard, 15000);
      return () => clearInterval(interval);
    }
  }, [loading, room, inLobby, roomId]);

  // Handle Pomodoro timer actions
  const handleTimerAction = (action, mode = null) => {
    sendWsMessage({
      type: 'TIMER_CONTROL',
      action,
      mode
    });
  };

  const formatTimerSeconds = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // ──────────────────────────────────────────────────────────────────────────
  // 8. Chat & Reactions
  // ──────────────────────────────────────────────────────────────────────────
  const handleSendChat = (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    sendWsMessage({
      type: 'CHAT_MESSAGE',
      message: chatInput.trim()
    });
    setChatInput('');
  };

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [messages, activePanel]);

  const sendReaction = (emoji) => {
    sendWsMessage({
      type: 'SEND_REACTION',
      reaction: emoji
    });
    triggerReactionAnimation('You', emoji);
  };

  const triggerReactionAnimation = (sender, emoji) => {
    setReactionBanner({ sender, emoji });
    setTimeout(() => {
      setReactionBanner(null);
    }, 3200);
  };

  const copyRoomLink = () => {
    const url = window.location.href;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  // Compute all participants including local user for the grid
  const allMeetingTiles = useMemo(() => {
    const tiles = [
      {
        id: user?.identifier || 'local',
        name: user?.name || user?.identifier || 'You',
        isLocal: true,
        stream: isScreenSharing ? screenStreamRef.current : localStreamRef.current,
        isAudioMuted: isAudioMuted,
        isVideoOff: isVideoOff,
        isScreenSharing: isScreenSharing,
        isSpeaking: speakingUsers[user?.identifier] || false
      }
    ];

    participants.forEach((p) => {
      if (p.student_id !== user?.identifier) {
        const stream = remoteStreams[p.student_id];
        const mediaState = peerMediaStates[p.student_id] || {
          audio: p.audio_enabled ?? true,
          video: p.video_enabled ?? true,
          screen: p.screen_sharing ?? false
        };

        tiles.push({
          id: p.student_id,
          name: p.student_name || p.student_id,
          isLocal: false,
          stream: stream,
          isAudioMuted: !mediaState.audio,
          isVideoOff: !mediaState.video,
          isScreenSharing: mediaState.screen,
          isSpeaking: speakingUsers[p.student_id] || false
        });
      }
    });

    return tiles;
  }, [user, participants, remoteStreams, peerMediaStates, isAudioMuted, isVideoOff, isScreenSharing, speakingUsers]);

  // Compute dynamic grid layout classes
  const getGridClass = (count) => {
    if (count === 1) return 'grid-cols-1 max-w-4xl mx-auto';
    if (count === 2) return 'grid-cols-1 md:grid-cols-2 max-w-5xl mx-auto';
    if (count <= 4) return 'grid-cols-2 max-w-5xl mx-auto';
    if (count <= 6) return 'grid-cols-2 md:grid-cols-3 max-w-6xl mx-auto';
    if (count <= 9) return 'grid-cols-3 max-w-7xl mx-auto';
    return 'grid-cols-3 md:grid-cols-4 max-w-7xl mx-auto';
  };

  // ──────────────────────────────────────────────────────────────────────────
  // RENDER: Passcode Prompt for Private Rooms
  // ──────────────────────────────────────────────────────────────────────────
  if (passcodePrompt) {
    return (
      <div className="min-h-screen bg-[#202124] text-white flex items-center justify-center p-4">
        <div className="bg-[#2D2E30] rounded-2xl p-8 max-w-md w-full shadow-2xl border border-gray-700 space-y-6">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 rounded-full bg-red-600/20 text-red-400 flex items-center justify-center mx-auto">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <h2 className="text-xl font-bold">Private Study Room</h2>
            <p className="text-sm text-gray-400">
              This room requires a passcode to enter. Please provide it below.
            </p>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              fetchRoomDetails(passcodeInput);
            }}
            className="space-y-4"
          >
            <input
              type="password"
              placeholder="Enter Room Passcode"
              value={passcodeInput}
              onChange={(e) => setPasscodeInput(e.target.value)}
              className="w-full bg-[#202124] border border-gray-600 rounded-lg px-4 py-3 text-sm text-white focus:outline-none focus:border-red-500"
              autoFocus
            />
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => navigate('/student/study-rooms')}
                className="flex-1 px-4 py-2.5 rounded-lg bg-gray-700 hover:bg-gray-600 text-sm font-medium transition cursor-pointer"
              >
                Back to Hub
              </button>
              <button
                type="submit"
                className="flex-1 px-4 py-2.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition cursor-pointer"
              >
                Unlock & Join
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // ──────────────────────────────────────────────────────────────────────────
  // RENDER: Pre-Join Meeting Lobby (Google Meet Style)
  // ──────────────────────────────────────────────────────────────────────────
  if (inLobby) {
    return (
      <div className="min-h-screen bg-[#202124] text-white flex flex-col justify-between p-6 md:p-12">
        {/* Top brand & nav */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              to="/student/study-rooms"
              className="p-2 rounded-full hover:bg-white/10 text-gray-300 transition"
              title="Return to Study Rooms"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="font-bold text-lg text-white flex items-center gap-2">
                <span>{room?.name || 'Virtual Study Room'}</span>
                <span className="text-xs px-2 py-0.5 rounded bg-gray-700 font-mono text-gray-300">
                  {roomId}
                </span>
              </h1>
              <p className="text-xs text-gray-400">Subject: {room?.subject || 'DAA'}</p>
            </div>
          </div>
        </div>

        {/* Central Preview Card */}
        <div className="max-w-4xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center py-6">
          {/* Video Preview Box */}
          <div className="lg:col-span-7 flex flex-col items-center">
            <div className="relative w-full aspect-video bg-[#303134] rounded-2xl overflow-hidden shadow-2xl border border-gray-700 flex items-center justify-center">
              {lobbyVideoEnabled ? (
                <video
                  ref={lobbyVideoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover transform -scale-x-100"
                />
              ) : (
                <div className="flex flex-col items-center gap-3">
                  <div className="w-20 h-20 rounded-full bg-red-600 flex items-center justify-center text-white text-3xl font-bold uppercase shadow-lg">
                    {user?.name?.[0] || user?.identifier?.[0] || 'U'}
                  </div>
                  <p className="text-sm text-gray-400 font-medium">Camera is off</p>
                </div>
              )}

              {/* Floating Mic & Cam Quick Controls */}
              <div className="absolute bottom-4 flex items-center gap-4">
                <button
                  type="button"
                  onClick={toggleLobbyAudio}
                  className={`w-12 h-12 rounded-full flex items-center justify-center transition-all shadow-md cursor-pointer ${
                    lobbyAudioEnabled
                      ? 'bg-white/20 hover:bg-white/30 text-white'
                      : 'bg-red-600 hover:bg-red-700 text-white'
                  }`}
                  title={lobbyAudioEnabled ? 'Mute Microphone' : 'Unmute Microphone'}
                >
                  {lobbyAudioEnabled ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
                </button>

                <button
                  type="button"
                  onClick={toggleLobbyVideo}
                  className={`w-12 h-12 rounded-full flex items-center justify-center transition-all shadow-md cursor-pointer ${
                    lobbyVideoEnabled
                      ? 'bg-white/20 hover:bg-white/30 text-white'
                      : 'bg-red-600 hover:bg-red-700 text-white'
                  }`}
                  title={lobbyVideoEnabled ? 'Turn Off Camera' : 'Turn On Camera'}
                >
                  {lobbyVideoEnabled ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {permissionError && (
              <p className="text-xs text-amber-400 mt-3 text-center flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{permissionError}</span>
              </p>
            )}
          </div>

          {/* Right Lobby Actions & Info */}
          <div className="lg:col-span-5 space-y-6 text-center lg:text-left">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">Ready to join?</h2>
              <p className="text-sm text-gray-400 mt-1">
                Collaborative Google Meet-style study room with synchronized Pomodoro and live video.
              </p>
            </div>

            <div className="bg-[#2D2E30] rounded-xl p-4 border border-gray-700 space-y-3">
              <div className="flex items-center justify-between text-xs text-gray-300">
                <span className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-emerald-400" />
                  <span>Participants present</span>
                </span>
                <span className="font-semibold text-white">
                  {room?.active_participants_count || 1} online
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-gray-300">
                <span className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-rose-400" />
                  <span>Pomodoro Mode</span>
                </span>
                <span className="font-semibold text-white uppercase">
                  {room?.timer?.mode || 'Focus (25m)'}
                </span>
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <button
                type="button"
                onClick={joinMeeting}
                className="w-full py-3.5 px-6 rounded-full bg-red-600 hover:bg-red-700 text-white font-semibold text-base shadow-lg hover:shadow-red-500/25 transition-all transform hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
              >
                Join Now
              </button>

              <button
                type="button"
                onClick={copyRoomLink}
                className="w-full py-2.5 px-4 rounded-full bg-white/10 hover:bg-white/15 text-gray-300 font-medium text-xs flex items-center justify-center gap-2 transition cursor-pointer"
              >
                {copiedLink ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                <span>{copiedLink ? 'Link Copied!' : 'Copy Meeting Link'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Footer info */}
        <div className="text-center text-xs text-gray-500">
          Peer-to-peer WebRTC encrypted stream • Powered by LearnAI collaborative framework
        </div>
      </div>
    );
  }

  // ──────────────────────────────────────────────────────────────────────────
  // RENDER: Full Google Meet Interface (Video Grid + Floating Controls + Side Panels)
  // ──────────────────────────────────────────────────────────────────────────
  return (
    <div className="h-screen w-screen bg-[#202124] text-white flex flex-col overflow-hidden select-none font-sans">
      {/* ── Top Bar ──────────────────────────────────────────────────────── */}
      <header className="h-14 px-6 flex items-center justify-between bg-[#202124] border-b border-gray-800/80 shrink-0">
        <div className="flex items-center gap-4">
          <Link
            to="/student/study-rooms"
            onClick={leaveMeeting}
            className="p-1.5 rounded-full hover:bg-white/10 text-gray-300 transition"
            title="Leave Meeting"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div className="flex items-center gap-2.5">
            <span className="font-semibold text-sm text-gray-200">{room?.name || 'Study Room'}</span>
            <span className="text-xs px-2 py-0.5 rounded bg-white/10 text-gray-300 font-mono">
              {roomId}
            </span>
            <span className="text-xs text-gray-500">•</span>
            <span className="text-xs text-emerald-400 font-mono flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              {formatMeetingDuration(meetingDurationSec)}
            </span>
          </div>
        </div>

        {/* Top-Right Quick Stats */}
        <div className="flex items-center gap-3">
          {/* Synchronized Pomodoro Pill in Top Bar */}
          <div
            onClick={() => setActivePanel((prev) => (prev === 'timer' ? null : 'timer'))}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition ${
              timer.status === 'running'
                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                : 'bg-white/10 text-gray-300 hover:bg-white/15'
            }`}
            title="Click to toggle Pomodoro Timer panel"
          >
            <Clock className="w-3.5 h-3.5 text-rose-400" />
            <span className="uppercase text-[11px]">{timer.mode}:</span>
            <span className="font-mono text-white">{formatTimerSeconds(timer.seconds_remaining)}</span>
          </div>

          <button
            onClick={copyRoomLink}
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/15 text-xs text-gray-300 transition cursor-pointer"
            title="Copy Meeting Invite"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedLink ? 'Copied' : 'Invite'}</span>
          </button>
        </div>
      </header>

      {/* ── Main View Area (Video Grid + Side Panel) ──────────────────────── */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Central Video Grid */}
        <main className="flex-1 p-4 md:p-6 overflow-y-auto flex items-center justify-center">
          <div className={`w-full grid gap-4 ${getGridClass(allMeetingTiles.length)} transition-all duration-300`}>
            {allMeetingTiles.map((tile) => (
              <VideoTile
                key={tile.id}
                tile={tile}
                localVideoRef={tile.isLocal ? localVideoRef : null}
              />
            ))}
          </div>
        </main>

        {/* Floating Peer Reaction Notification Banner */}
        {reactionBanner && (
          <div className="absolute top-6 left-1/2 transform -translate-x-1/2 z-50 animate-bounce bg-white/10 backdrop-blur-md border border-white/20 px-5 py-2 rounded-full shadow-2xl flex items-center gap-2.5 text-sm font-semibold">
            <span className="text-2xl">{reactionBanner.emoji}</span>
            <span>{reactionBanner.sender} encouraged everyone!</span>
          </div>
        )}

        {/* ── Expandable Right Side Panel ─────────────────────────────────── */}
        {activePanel && (
          <aside className="w-80 md:w-96 bg-[#28292B] border-l border-gray-800 flex flex-col h-full z-40 transition-all duration-300 shadow-2xl">
            {/* Panel Header */}
            <div className="h-14 px-5 border-b border-gray-800 flex items-center justify-between shrink-0">
              <h3 className="font-semibold text-sm text-gray-100 flex items-center gap-2 capitalize">
                {activePanel === 'chat' && <MessageSquare className="w-4 h-4 text-red-500" />}
                {activePanel === 'participants' && <Users className="w-4 h-4 text-emerald-400" />}
                {activePanel === 'timer' && <Clock className="w-4 h-4 text-rose-400" />}
                {activePanel === 'settings' && <Settings className="w-4 h-4 text-blue-400" />}
                <span>
                  {activePanel === 'chat' && 'In-Call Messages'}
                  {activePanel === 'participants' && `People (${allMeetingTiles.length})`}
                  {activePanel === 'timer' && 'Shared Pomodoro Timer'}
                  {activePanel === 'settings' && 'Meeting Settings'}
                </span>
              </h3>
              <button
                onClick={() => setActivePanel(null)}
                className="p-1 rounded-full hover:bg-white/10 text-gray-400 hover:text-white transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Panel Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {/* 1. CHAT PANEL */}
              {activePanel === 'chat' && (
                <div className="flex flex-col h-full">
                  <div ref={chatScrollRef} className="flex-1 overflow-y-auto space-y-3 pr-1 text-xs">
                    {messages.length === 0 ? (
                      <div className="text-center py-12 text-gray-500 space-y-2">
                        <MessageSquare className="w-8 h-8 mx-auto text-gray-600" />
                        <p>Messages can only be seen by people in the call.</p>
                      </div>
                    ) : (
                      messages.map((m, idx) => (
                        <div
                          key={idx}
                          className={`flex flex-col ${
                            m.sender_id === user?.identifier ? 'items-end' : 'items-start'
                          }`}
                        >
                          <div className="flex items-baseline gap-2 mb-0.5">
                            <span className="font-semibold text-gray-300 text-[11px]">
                              {m.sender_id === user?.identifier ? 'You' : m.sender_name}
                            </span>
                            <span className="text-[10px] text-gray-500">
                              {new Date(m.timestamp || Date.now()).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </span>
                          </div>
                          <div
                            className={`px-3 py-2 rounded-2xl max-w-[85%] text-xs break-words ${
                              m.sender_id === user?.identifier
                                ? 'bg-red-600 text-white rounded-br-xs'
                                : 'bg-[#3C4043] text-gray-100 rounded-bl-xs'
                            }`}
                          >
                            {m.message}
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Chat Input */}
                  <form onSubmit={handleSendChat} className="pt-3 border-t border-gray-800 flex gap-2">
                    <input
                      type="text"
                      placeholder="Send a message to everyone..."
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      className="flex-1 bg-[#202124] border border-gray-700 rounded-full px-4 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-red-500"
                    />
                    <button
                      type="submit"
                      disabled={!chatInput.trim()}
                      className="p-2 rounded-full bg-red-600 hover:bg-red-700 disabled:opacity-40 text-white transition cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </form>
                </div>
              )}

              {/* 2. PARTICIPANTS PANEL */}
              {activePanel === 'participants' && (
                <div className="space-y-4 text-xs">
                  <div className="text-gray-400 font-medium uppercase tracking-wider text-[11px]">
                    In This Study Call
                  </div>
                  <div className="space-y-2">
                    {allMeetingTiles.map((tile) => (
                      <div
                        key={tile.id}
                        className="flex items-center justify-between p-2.5 rounded-xl bg-[#202124] border border-gray-800"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-red-600 flex items-center justify-center font-bold text-white text-xs uppercase">
                            {tile.name[0]}
                          </div>
                          <div>
                            <div className="font-semibold text-gray-200 flex items-center gap-1.5">
                              <span>{tile.name}</span>
                              {tile.isLocal && (
                                <span className="text-[10px] text-gray-400">(You)</span>
                              )}
                            </div>
                            <div className="text-[10px] text-gray-500 flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                              <span>Connected</span>
                            </div>
                          </div>
                        </div>

                        {/* Media indicators */}
                        <div className="flex items-center gap-2 text-gray-400">
                          {tile.isAudioMuted ? (
                            <MicOff className="w-3.5 h-3.5 text-red-400" />
                          ) : (
                            <Mic className="w-3.5 h-3.5 text-emerald-400" />
                          )}
                          {tile.isVideoOff ? (
                            <VideoOff className="w-3.5 h-3.5 text-red-400" />
                          ) : (
                            <Video className="w-3.5 h-3.5 text-emerald-400" />
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Encouragement Reactions Quick Bar */}
                  <div className="pt-4 border-t border-gray-800 space-y-2">
                    <div className="text-gray-400 font-medium uppercase tracking-wider text-[11px]">
                      Send Peer Reaction
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                      {[
                        { emoji: '🔥', label: 'Fire' },
                        { emoji: '👏', label: 'Clap' },
                        { emoji: '💡', label: 'Idea' },
                        { emoji: '☕', label: 'Break' }
                      ].map((r) => (
                        <button
                          key={r.emoji}
                          onClick={() => sendReaction(r.emoji)}
                          className="p-2.5 rounded-xl bg-[#202124] hover:bg-white/10 text-xl flex flex-col items-center gap-1 transition cursor-pointer"
                        >
                          <span>{r.emoji}</span>
                          <span className="text-[10px] text-gray-400 font-medium">{r.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* 3. POMODORO TIMER & LEADERBOARD PANEL */}
              {activePanel === 'timer' && (
                <div className="space-y-6 text-xs">
                  {/* Timer Display Card */}
                  <div className="bg-[#202124] p-5 rounded-2xl border border-gray-800 text-center space-y-4">
                    <span className="px-3 py-1 rounded-full bg-white/10 text-xs font-semibold uppercase tracking-wider text-gray-300">
                      {timer.mode === 'focus' ? '🎯 Focus Session' : '☕ Break Time'}
                    </span>

                    <div className="text-5xl font-mono font-bold tracking-tight text-white py-2">
                      {formatTimerSeconds(timer.seconds_remaining)}
                    </div>

                    {/* Timer Controls */}
                    <div className="flex items-center justify-center gap-3 pt-1">
                      {timer.status === 'running' ? (
                        <button
                          onClick={() => handleTimerAction('pause')}
                          className="px-4 py-2 rounded-full bg-amber-600 hover:bg-amber-700 text-white font-semibold flex items-center gap-1.5 transition cursor-pointer"
                        >
                          <Pause className="w-4 h-4" />
                          <span>Pause</span>
                        </button>
                      ) : (
                        <button
                          onClick={() => handleTimerAction('start')}
                          className="px-5 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold flex items-center gap-1.5 transition cursor-pointer"
                        >
                          <Play className="w-4 h-4 fill-current" />
                          <span>Start Focus</span>
                        </button>
                      )}

                      <button
                        onClick={() => handleTimerAction('reset')}
                        className="p-2 rounded-full bg-white/10 hover:bg-white/15 text-gray-300 transition cursor-pointer"
                        title="Reset Timer"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Mode Switching Tabs */}
                    <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-gray-800/80">
                      <button
                        onClick={() => handleTimerAction('switch_mode', 'focus')}
                        className={`py-1.5 rounded-lg font-medium transition cursor-pointer ${
                          timer.mode === 'focus'
                            ? 'bg-red-600 text-white'
                            : 'bg-white/5 text-gray-400 hover:bg-white/10'
                        }`}
                      >
                        Focus (25m)
                      </button>
                      <button
                        onClick={() => handleTimerAction('switch_mode', 'short_break')}
                        className={`py-1.5 rounded-lg font-medium transition cursor-pointer ${
                          timer.mode === 'short_break'
                            ? 'bg-amber-600 text-white'
                            : 'bg-white/5 text-gray-400 hover:bg-white/10'
                        }`}
                      >
                        Short (5m)
                      </button>
                      <button
                        onClick={() => handleTimerAction('switch_mode', 'long_break')}
                        className={`py-1.5 rounded-lg font-medium transition cursor-pointer ${
                          timer.mode === 'long_break'
                            ? 'bg-blue-600 text-white'
                            : 'bg-white/5 text-gray-400 hover:bg-white/10'
                        }`}
                      >
                        Long (15m)
                      </button>
                    </div>
                  </div>

                  {/* Leaderboard */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-[11px] font-medium text-gray-400 uppercase tracking-wider">
                      <span className="flex items-center gap-1.5">
                        <Award className="w-4 h-4 text-amber-400" />
                        <span>Room Leaderboard</span>
                      </span>
                    </div>

                    <div className="space-y-2">
                      {leaderboard.length === 0 ? (
                        <p className="text-gray-500 text-center py-4">No completed study sessions yet.</p>
                      ) : (
                        leaderboard.map((item, idx) => (
                          <div
                            key={item.student_id}
                            className="flex items-center justify-between p-2.5 rounded-xl bg-[#202124] border border-gray-800"
                          >
                            <div className="flex items-center gap-2.5">
                              <span
                                className={`w-5 h-5 rounded-full flex items-center justify-center font-bold text-[10px] ${
                                  idx === 0
                                    ? 'bg-amber-400 text-black'
                                    : idx === 1
                                    ? 'bg-gray-300 text-black'
                                    : idx === 2
                                    ? 'bg-amber-700 text-white'
                                    : 'bg-white/10 text-gray-400'
                                }`}
                              >
                                {idx + 1}
                              </span>
                              <div>
                                <span className="font-semibold text-gray-200">
                                  {item.student_name}
                                </span>
                                <p className="text-[10px] text-gray-500 truncate max-w-[120px]">
                                  {item.current_topic || 'General study'}
                                </p>
                              </div>
                            </div>
                            <div className="text-right">
                              <span className="font-mono text-emerald-400 font-semibold">
                                {item.total_study_minutes}m
                              </span>
                              <p className="text-[10px] text-gray-500">
                                {item.completed_sessions} cycles
                              </p>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* 4. SETTINGS PANEL */}
              {activePanel === 'settings' && (
                <div className="space-y-5 text-xs">
                  <div className="space-y-2">
                    <label className="text-gray-400 font-medium">Microphone Device</label>
                    <select
                      value={selectedAudioDevice}
                      onChange={(e) => setSelectedAudioDevice(e.target.value)}
                      className="w-full bg-[#202124] border border-gray-700 rounded-lg p-2.5 text-white focus:outline-none focus:border-red-500"
                    >
                      {audioDevices.map((d) => (
                        <option key={d.deviceId} value={d.deviceId}>
                          {d.label || `Microphone (${d.deviceId.slice(0, 5)})`}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-gray-400 font-medium">Camera Device</label>
                    <select
                      value={selectedVideoDevice}
                      onChange={(e) => setSelectedVideoDevice(e.target.value)}
                      className="w-full bg-[#202124] border border-gray-700 rounded-lg p-2.5 text-white focus:outline-none focus:border-red-500"
                    >
                      {videoDevices.map((d) => (
                        <option key={d.deviceId} value={d.deviceId}>
                          {d.label || `Camera (${d.deviceId.slice(0, 5)})`}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="pt-4 border-t border-gray-800 space-y-2">
                    <p className="text-gray-400 font-medium">Room Security</p>
                    <div className="p-3 rounded-lg bg-[#202124] border border-gray-800 text-gray-300">
                      <p>
                        Type: <span className="font-semibold text-white">{room?.is_private ? 'Private' : 'Public'}</span>
                      </p>
                      <p className="mt-1">
                        Max Capacity: <span className="font-semibold text-white">{room?.max_participants || 10}</span>
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </aside>
        )}
      </div>

      {/* ── Floating Meeting Control Toolbar (Google Meet Style) ──────────── */}
      <footer className="h-20 bg-[#202124] border-t border-gray-800/80 px-6 flex items-center justify-between shrink-0">
        {/* Left: Room ID & Duration */}
        <div className="hidden sm:flex items-center gap-3 w-1/4">
          <div className="text-xs text-gray-400">
            <span className="font-mono text-white font-medium">{roomId}</span>
            <span className="mx-2">•</span>
            <span>{room?.name}</span>
          </div>
        </div>

        {/* Center: Main Media Controls */}
        <div className="flex items-center gap-3 mx-auto">
          {/* Microphone Button */}
          <button
            onClick={toggleAudio}
            className={`w-12 h-12 rounded-full flex items-center justify-center transition-all shadow-md cursor-pointer ${
              isAudioMuted
                ? 'bg-red-600 hover:bg-red-700 text-white'
                : 'bg-[#3C4043] hover:bg-[#474a4e] text-white'
            }`}
            title={isAudioMuted ? 'Turn on microphone (Ctrl + D)' : 'Turn off microphone (Ctrl + D)'}
          >
            {isAudioMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>

          {/* Camera Button */}
          <button
            onClick={toggleVideo}
            className={`w-12 h-12 rounded-full flex items-center justify-center transition-all shadow-md cursor-pointer ${
              isVideoOff
                ? 'bg-red-600 hover:bg-red-700 text-white'
                : 'bg-[#3C4043] hover:bg-[#474a4e] text-white'
            }`}
            title={isVideoOff ? 'Turn on camera (Ctrl + E)' : 'Turn off camera (Ctrl + E)'}
          >
            {isVideoOff ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
          </button>

          {/* Screen Share Button */}
          <button
            onClick={toggleScreenShare}
            className={`w-12 h-12 rounded-full flex items-center justify-center transition-all shadow-md cursor-pointer ${
              isScreenSharing
                ? 'bg-blue-600 hover:bg-blue-700 text-white'
                : 'bg-[#3C4043] hover:bg-[#474a4e] text-white'
            }`}
            title={isScreenSharing ? 'Stop presenting' : 'Present now'}
          >
            <MonitorUp className="w-5 h-5" />
          </button>

          {/* Leave Call Button */}
          <button
            onClick={leaveMeeting}
            className="w-16 h-12 rounded-full bg-red-600 hover:bg-red-700 text-white flex items-center justify-center transition-all shadow-lg hover:shadow-red-500/30 cursor-pointer"
            title="Leave call"
          >
            <PhoneOff className="w-5 h-5" />
          </button>
        </div>

        {/* Right: Side Panel Toggle Buttons */}
        <div className="flex items-center justify-end gap-2.5 w-1/4">
          {/* Pomodoro Timer Toggle */}
          <button
            onClick={() => setActivePanel((prev) => (prev === 'timer' ? null : 'timer'))}
            className={`p-3 rounded-full transition cursor-pointer ${
              activePanel === 'timer'
                ? 'bg-red-600 text-white'
                : 'text-gray-300 hover:bg-white/10'
            }`}
            title="Pomodoro Study Timer"
          >
            <Clock className="w-5 h-5" />
          </button>

          {/* Participants Toggle */}
          <button
            onClick={() => setActivePanel((prev) => (prev === 'participants' ? null : 'participants'))}
            className={`p-3 rounded-full transition cursor-pointer relative ${
              activePanel === 'participants'
                ? 'bg-red-600 text-white'
                : 'text-gray-300 hover:bg-white/10'
            }`}
            title="People"
          >
            <Users className="w-5 h-5" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-500"></span>
          </button>

          {/* In-Call Chat Toggle */}
          <button
            onClick={() => setActivePanel((prev) => (prev === 'chat' ? null : 'chat'))}
            className={`p-3 rounded-full transition cursor-pointer relative ${
              activePanel === 'chat'
                ? 'bg-red-600 text-white'
                : 'text-gray-300 hover:bg-white/10'
            }`}
            title="In-call messages"
          >
            <MessageSquare className="w-5 h-5" />
          </button>

          {/* Settings Toggle */}
          <button
            onClick={() => setActivePanel((prev) => (prev === 'settings' ? null : 'settings'))}
            className={`p-3 rounded-full transition cursor-pointer ${
              activePanel === 'settings'
                ? 'bg-red-600 text-white'
                : 'text-gray-300 hover:bg-white/10'
            }`}
            title="Meeting settings"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </footer>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Subcomponent: Individual Participant Video Tile
// ────────────────────────────────────────────────────────────────────────────
function VideoTile({ tile, localVideoRef }) {
  const remoteVideoRef = useRef(null);

  useEffect(() => {
    if (!tile.isLocal && remoteVideoRef.current && tile.stream) {
      remoteVideoRef.current.srcObject = tile.stream;
    }
  }, [tile.isLocal, tile.stream]);

  return (
    <div
      className={`relative aspect-video bg-[#3C4043] rounded-2xl overflow-hidden shadow-xl flex items-center justify-center border-2 transition-all duration-200 ${
        tile.isSpeaking ? 'border-emerald-500 ring-2 ring-emerald-500/50' : 'border-transparent'
      }`}
    >
      {/* Active Video Stream */}
      {!tile.isVideoOff && (tile.stream || tile.isLocal) ? (
        <video
          ref={tile.isLocal ? localVideoRef : remoteVideoRef}
          autoPlay
          playsInline
          muted={tile.isLocal} // Always mute local video playback to avoid feedback
          className={`w-full h-full object-cover ${
            tile.isLocal && !tile.isScreenSharing ? 'transform -scale-x-100' : ''
          }`}
        />
      ) : (
        /* Disabled Camera Avatar Tile */
        <div className="flex flex-col items-center gap-2">
          <div className="w-20 h-20 md:w-24 md:h-24 rounded-full bg-gradient-to-tr from-red-600 to-rose-500 flex items-center justify-center text-white text-3xl font-bold uppercase shadow-2xl">
            {tile.name[0]}
          </div>
        </div>
      )}

      {/* Screen Sharing Badge Overlay */}
      {tile.isScreenSharing && (
        <div className="absolute top-3 left-3 bg-blue-600/90 backdrop-blur-xs text-white text-[11px] font-medium px-2.5 py-1 rounded-md flex items-center gap-1.5 shadow-md">
          <MonitorUp className="w-3.5 h-3.5" />
          <span>Presenting</span>
        </div>
      )}

      {/* Speaking Indicator Pulse Halo */}
      {tile.isSpeaking && (
        <div className="absolute top-3 right-3 bg-emerald-500 text-white text-[10px] font-semibold px-2 py-0.5 rounded-full flex items-center gap-1 shadow-md animate-pulse">
          <Volume2 className="w-3 h-3" />
          <span>Speaking</span>
        </div>
      )}

      {/* Bottom Name & Mic Status Bar */}
      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs font-medium text-white drop-shadow-md">
        <span className="bg-black/60 backdrop-blur-xs px-2.5 py-1 rounded-md flex items-center gap-1.5 max-w-[80%] truncate">
          <span>{tile.name}</span>
          {tile.isLocal && <span className="text-gray-400 text-[10px]">(You)</span>}
        </span>

        {/* Mic status icon */}
        <div
          className={`w-7 h-7 rounded-full flex items-center justify-center backdrop-blur-xs shadow-md ${
            tile.isAudioMuted ? 'bg-red-600/90 text-white' : 'bg-black/60 text-white'
          }`}
        >
          {tile.isAudioMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
        </div>
      </div>
    </div>
  );
}
