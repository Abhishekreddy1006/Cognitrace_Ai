# CogniTrace System Architecture

CogniTrace is an intelligent learning analytics and closed-loop adaptive assessment platform. It captures granular educational-video telemetry, maps events to curricular concepts, derives reliability-weighted and temporally-decayed evidence scores, maintains authoritative concept-level student states, and delivers dynamically adaptive assessments with multi-dimensional question validation.

---

## 1. High-Level Multi-Tier System Architecture

```mermaid
flowchart TB
    %% ======================= CLIENT LAYER =======================
    subgraph ClientLayer ["1. Presentation Layer (React 18 + Vite + Tailwind CSS)"]
        direction TB
        subgraph StudentUI ["Student Learning Portal"]
            SP1["Video Lecture Player<br/>(Clickstream Telemetry Dispatcher)"]
            SP2["Edge Attention Monitor<br/>(MediaPipe Gaze & Pose Estimation - 0 Video Uploaded)"]
            SP3["Closed-Loop Adaptive Quiz Interface<br/>(Dynamic Question Delivery & Instant Feedback)"]
            SP4["Student Progress & Mastery Dashboard"]
        end

        subgraph TeacherUI ["Teacher & Researcher Console"]
            TP1["Course & Video Management Portal"]
            TP2["Interactive Transcript Inspector<br/>(Word Timestamps & Correction)"]
            TP3["Concept Boundary Extractor & Editor"]
            TP4["Research Analytics & Ablation Console<br/>(Experiments A/B/C & Ablations A-D)"]
        end
    end

    %% ======================= API GATEWAY LAYER =======================
    subgraph GatewayLayer ["2. API Gateway & Middleware Layer (FastAPI + Python 3.10+)"]
        direction TB
        GW_SEC["Security & Auth Handler<br/>(JWT Bearer Token, Bcrypt Hashing, RBAC)"]
        GW_VAL["Schema Validation Pipeline<br/>(Pydantic V2 Models & Type Coercion)"]
        GW_ROUT["Modular REST API Routers<br/>(/auth, /courses, /student, /teacher, /quiz, /attention, /research)"]
        GW_STATIC["Static Asset Server<br/>(/lecture UI & Calibration Assets)"]
    end

    %% ======================= BACKGROUND WORKERS =======================
    subgraph WorkerLayer ["3. Asynchronous Task Worker Layer (AsyncIO Background Tasks)"]
        direction LR
        W_TX["Transcript Worker<br/>(yt-dlp Audio Extraction + Faster-Whisper ASR)"]
        W_CP["Concept Worker<br/>(NLP Semantic Boundary Extraction & Keyword Extraction)"]
    end

    %% ======================= CORE INTELLIGENCE LAYER =======================
    subgraph IntelligenceLayer ["4. Core Analytics & Evidence-Aware Intelligence Engine"]
        direction TB
        subgraph TelemetryPipeline ["Telemetry & Attention Processing Engine"]
            TEL_ING["Clickstream Telemetry Ingestor<br/>(/student/events)"]
            ATT_ING["Privacy-Preserving Attention Ingestor<br/>(/attention/events)"]
            MAP_SVC["Concept Mapping Engine<br/>(Timestamp Boundary Alignment)"]
            CONF_EVAL["Mapping Confidence Evaluator<br/>(Geometric Depth & Transcript Bonus: c ∈ [0.0, 1.0])"]
        end

        subgraph EvidenceEngine ["Evidence-Aware Student Modeling Engine"]
            REL_ENG["Interaction Reliability Weighting<br/>(Study Pause: 1.0, Replay: 0.9, Seek Back: 0.8, etc.)"]
            DEC_ENG["Temporal Memory Decay Engine<br/>(exp(-λ · Δt) Prioritization)"]
            EVI_AGG["Concept Evidence Aggregator<br/>(Granular Audit Logging)"]
            STATE_MGR["Authoritative Student Concept State Manager<br/>(State: N, C, Mastery, KnowledgeGap, Priority)"]
        end

        subgraph AdaptiveEngine ["Closed-Loop Adaptive Assessment & Generation Subsystem"]
            POL_ENG["Combined Priority & Difficulty Engine<br/>(Targeted Remediation & Challenge)"]
            BANK_ADAPT["Question Bank Adapter<br/>(Unseen Question Lookup)"]
            GEN_PIPE["Generative AI MCQ Pipeline<br/>(Claude 3.5 Sonnet / Gemini API)"]
            VAL_LAYER["Multi-Dimensional Question Validation<br/>(1. Structural, 2. Semantic, 3. Quality & Bloom's)"]
            QUIZ_ORCH["Adaptive Quiz Orchestrator & State Machine<br/>(Session Tracking, Timeout, Submission)"]
            EXP_SVC["AI Explanation & Timestamp Revision Service<br/>(Deep Diagnostics & Video Jump Links)"]
        end

        subgraph ResearchEngine ["Experimental Benchmarking & Ablation Engine"]
            RES_ANAL["Ablation Presets & Metrics Evaluator<br/>(Accuracy, F1, Knowledge Gain, Learning Gap)"]
        end
    end

    %% ======================= DATA PERSISTENCE LAYER =======================
    subgraph DataLayer ["5. Persistence Tier (MongoDB Document Store + Indexes)"]
        direction TB
        DB_USERS[("users<br/>(Auth, Roles: Student/Teacher)")]
        DB_COURSES[("courses<br/>(Metadata, Videos, Curricula)")]
        DB_TRANSCRIPTS[("transcripts<br/>(Whisper Segments, Timestamps)")]
        DB_CONCEPTS[("concepts<br/>(Extracted Boundaries, Keywords)")]
        DB_EVENTS[("interaction_events<br/>(Raw Telemetry Clickstream)")]
        DB_ATTENTION[("attention_events<br/>(Focus, Gaze, Blink, Distraction)")]
        DB_EVIDENCE[("concept_evidence<br/>(Intermediate Audit Log: c, w_i, decay)")]
        DB_STATES[("student_concept_state<br/>(Authoritative Mastery & Knowledge Gap)")]
        DB_QUESTIONS[("questions<br/>(Validated Multi-Tier MCQs)")]
        DB_Q_VAL[("question_validation<br/>(Quality Audit Log & Rejection Reasons)")]
        DB_SESSIONS[("quiz_sessions<br/>(Active State Machines & History)")]
    end

    %% ======================= EXTERNAL SERVICES =======================
    subgraph ExternalLayer ["6. External AI & Cloud Services"]
        EXT_ANTHROPIC["Anthropic Claude API<br/>(Claude 3.5 Sonnet MCQ Generator)"]
        EXT_GEMINI["Google Gemini API<br/>(Alternative Foundation Model)"]
        EXT_YT["YouTube / CDN Stream<br/>(Lecture Video Source)"]
    end

    %% ======================= CONNECTIONS =======================
    %% Presentation to Gateway
    StudentUI -->|HTTP / REST + Bearer Token| GatewayLayer
    TeacherUI -->|HTTP / REST + Bearer Token| GatewayLayer

    %% Gateway to Internal Services
    GW_ROUT --> TEL_ING
    GW_ROUT --> ATT_ING
    GW_ROUT --> QUIZ_ORCH
    GW_ROUT --> RES_ANAL
    GW_ROUT --> W_TX
    GW_ROUT --> W_CP

    %% Worker Execution
    W_TX -.->|yt-dlp fetch| EXT_YT
    W_TX -->|Persist Subtitles| DB_TRANSCRIPTS
    W_CP -->|Read Subtitles| DB_TRANSCRIPTS
    W_CP -->|Persist Concepts| DB_CONCEPTS

    %% Telemetry Flow
    TEL_ING -->|Raw Clickstream| DB_EVENTS
    ATT_ING -->|Privacy-Preserving Telemetry| DB_ATTENTION
    DB_EVENTS --> MAP_SVC
    DB_CONCEPTS --> MAP_SVC
    MAP_SVC --> CONF_EVAL
    CONF_EVAL --> REL_ENG
    REL_ENG --> DEC_ENG
    DEC_ENG --> EVI_AGG
    EVI_AGG -->|Write Audit Trail| DB_EVIDENCE
    EVI_AGG --> STATE_MGR
    STATE_MGR <-->|Read / Write Concept State| DB_STATES

    %% Adaptive Assessment Flow
    STATE_MGR --> POL_ENG
    POL_ENG --> BANK_ADAPT
    BANK_ADAPT -->|Look up Existing MCQs| DB_QUESTIONS
    BANK_ADAPT -->|Need On-Demand MCQs| GEN_PIPE
    GEN_PIPE <-->|Generate Prompts / Responses| EXT_ANTHROPIC
    GEN_PIPE <-->|Fallback Generation| EXT_GEMINI
    GEN_PIPE --> VAL_LAYER
    VAL_LAYER -->|Validation Audit Log| DB_Q_VAL
    VAL_LAYER -->|Approved MCQs Saved| DB_QUESTIONS
    DB_QUESTIONS --> QUIZ_ORCH
    QUIZ_ORCH <-->|Session State Persistence| DB_SESSIONS
    QUIZ_ORCH -->|Deliver Safe Questions| SP3

    %% Closed-Loop Feedback Flow
    SP3 -->|Student Answer Submission| QUIZ_ORCH
    QUIZ_ORCH -->|Recalculate Mastery & Knowledge Gap| STATE_MGR
    QUIZ_ORCH --> EXP_SVC
    EXP_SVC -->|Actionable Diagnostic & Video Revision Link| SP3

    %% Research Flow
    RES_ANAL <--> DB_EVIDENCE
    RES_ANAL <--> DB_STATES
    RES_ANAL <--> DB_SESSIONS
    RES_ANAL --> TP4

    %% Persistence Links
    GW_SEC <--> DB_USERS
    GW_ROUT <--> DB_COURSES
```

---

## 2. Closed-Loop Telemetry & Adaptive Learning Cycle

The following diagram illustrates CogniTrace's closed-loop mechanism: real-time telemetry updates concept-level evidence, drives dynamically calibrated assessment questions, and recalculates learner mastery immediately upon answer submission.

```mermaid
stateDiagram-v2
    direction TB

    [*] --> VideoInteraction: Student Watches Video Lecture
    
    state VideoInteraction {
        [*] --> StreamingEvents
        StreamingEvents --> StudyPause: Pause duration > threshold & active
        StreamingEvents --> ReplaySegment: Rewatch previous interval
        StreamingEvents --> SeekAction: Backward seek (struggle) / Forward seek
        StreamingEvents --> AttentionTracking: Edge gaze & head pose telemetry
    }

    VideoInteraction --> EvidenceProcessing: Telemetry Batch Dispatched

    state EvidenceProcessing {
        [*] --> MapConcept: Find overlapping concept [C_start, C_end]
        MapConcept --> CalcConfidence: Compute mapping confidence c ∈ [0.0, 1.0]
        CalcConfidence --> ApplyReliability: Assign weight w_i (study_pause=1.0, replay=0.9, etc.)
        ApplyReliability --> ApplyTemporalDecay: Discount by exp(-λ · Δt)
        ApplyTemporalDecay --> AggregateEvidence: Accumulate evidence score E_c
        AggregateEvidence --> PersistAudit: Write granular record to concept_evidence
    }

    EvidenceProcessing --> StudentStateUpdate: Update Concept Mastery

    state StudentStateUpdate {
        [*] --> ComputeMastery: Mastery = f(Behavioral Evidence, Quiz Successes)
        ComputeMastery --> IdentifyKnowledgeGaps: Gap = 1.0 - Mastery
        IdentifyKnowledgeGaps --> RankConceptPriority: Priority = Gap × Importance
        RankConceptPriority --> PersistState: Update student_concept_state
    }

    StudentStateUpdate --> AdaptiveAssessment: Quiz Initiated or In-Progress

    state AdaptiveAssessment {
        [*] --> SelectTargetConcept: Pick highest-priority concept
        SelectTargetConcept --> SelectTargetDifficulty: Pick Difficulty (Easy/Medium/Hard)
        SelectTargetDifficulty --> CheckQuestionBank: Unseen question available?
        
        state BankDecision <<choice>>
        CheckQuestionBank --> BankDecision
        BankDecision --> ServeBankQuestion: Yes
        BankDecision --> GenerateLLMQuestion: No (Exhausted / New)
        
        GenerateLLMQuestion --> QuestionValidation: Multi-Dimensional Checks
        QuestionValidation --> ServeGeneratedQuestion: Passed
        QuestionValidation --> GenerateLLMQuestion: Failed (Regenerate)
        
        ServeBankQuestion --> DeliverQuestion: Render safe MCQ
        ServeGeneratedQuestion --> DeliverQuestion: Render safe MCQ
    }

    AdaptiveAssessment --> ClosedLoopFeedback: Student Submits Answer

    state ClosedLoopFeedback {
        [*] --> EvaluateAnswer: Check correctness
        EvaluateAnswer --> UpdateMasteryScore: Re-weight mastery score
        UpdateMasteryScore --> CheckAssessmentGoal: Quiz Complete?
        
        state CompleteDecision <<choice>>
        CheckAssessmentGoal --> CompleteDecision
        CompleteDecision --> AdaptiveAssessment: No (Next question dynamically chosen)
        CompleteDecision --> ProvideRemediation: Yes
        
        ProvideRemediation --> GenerateAIExplanation: Diagnosis of weak concepts
        GenerateAIExplanation --> GenerateTimestampLinks: Video jump links for re-watching
    }

    ClosedLoopFeedback --> VideoInteraction: Student Clicks Revision Timestamp Link
    ProvideRemediation --> [*]: Assessment Session Finalized
```

---

## 3. Multi-Dimensional Question Generation & Validation Pipeline

Before any question generated by Claude 3.5 Sonnet or Gemini is served to a student, it must strictly pass all stages of the multi-dimensional validation layer:

```mermaid
flowchart LR
    subgraph InputStage ["1. Generation Request"]
        C_IN["Concept Metadata<br/>- Concept Name<br/>- Keywords<br/>- Transcript Excerpt<br/>- Target Difficulty"]
        PROMPT["Structured Prompt Pipeline<br/>(claude_service.py)"]
        LLM["Foundation LLM<br/>(Claude 3.5 Sonnet / Gemini)"]
    end

    subgraph ValidationStage ["2. Multi-Dimensional Validation Pipeline (question_validation_service.py)"]
        direction TB
        
        subgraph Stage1 ["Stage 1: Structural Validation"]
            V1["• Valid JSON structure<br/>• Exactly 4 distinct options<br/>• Valid correct_answer key<br/>• Non-empty explanation string<br/>• Question text length >= 15 chars"]
        end

        subgraph Stage2 ["Stage 2: Semantic Validation"]
            V2["• Concept keyword alignment<br/>• Distractor plausibility & orthogonality<br/>• No self-referential 'all of the above'<br/>• Question relevance to transcript chunk"]
        end

        subgraph Stage3 ["Stage 3: Pedagogical Quality Validation"]
            V3["• Difficulty appropriateness (Bloom's Taxonomy)<br/>• Grade-level readability (Flesch-Kincaid)<br/>• Non-negative framing (avoid 'NOT' traps)<br/>• Unambiguous answer verification"]
        end
    end

    subgraph OutputStage ["3. Resolution & Persistence"]
        APPROVED["Approved MCQ<br/>(Persist to questions collection)"]
        REJECTED["Rejected Generation<br/>(Audit to question_validation with failure reasons)"]
        RETRY["Feedback Regeneration Loop<br/>(Max 3 attempts with corrective prompt)"]
    end

    C_IN --> PROMPT
    PROMPT --> LLM
    LLM --> Stage1
    Stage1 -->|Pass| Stage2
    Stage1 -->|Fail| REJECTED
    Stage2 -->|Pass| Stage3
    Stage2 -->|Fail| REJECTED
    Stage3 -->|Pass| APPROVED
    Stage3 -->|Fail| REJECTED
    REJECTED -.-> RETRY
    RETRY -.-> PROMPT
```

---

## 4. Database Schema & Entity Relationships

```mermaid
erDiagram
    users ||--o{ interaction_events : generates
    users ||--o{ attention_events : generates
    users ||--o{ student_concept_state : maintains
    users ||--o{ quiz_sessions : undertakes

    courses ||--o{ transcripts : contains
    courses ||--o{ concepts : decomposes_into
    courses ||--o{ questions : banks
    courses ||--o{ interaction_events : scoped_to
    courses ||--o{ student_concept_state : scoped_to
    courses ||--o{ quiz_sessions : contextualizes

    concepts ||--o{ concept_evidence : evidenced_by
    concepts ||--o{ student_concept_state : tracked_in
    concepts ||--o{ questions : referenced_by

    questions ||--o{ question_validation : validated_by
    quiz_sessions ||--o{ questions : serves

    users {
        string _id PK
        string identifier UK "Email or Student Roll"
        string hashed_password
        string role "student | teacher | admin"
        string year "Academic Year (e.g. 3rd Year)"
        datetime created_at
    }

    courses {
        string _id PK
        string course_name
        string subject
        string video_url
        string year
        string created_by FK
        datetime created_at
    }

    transcripts {
        string _id PK
        string course_id FK
        string status "pending | completed | failed"
        list segments "Start, End, Text, Word Timestamps"
        datetime created_at
    }

    concepts {
        string _id PK
        string course_id FK
        string concept_name
        float start_time "Timestamp in seconds"
        float end_time "Timestamp in seconds"
        list keywords
        string description
    }

    interaction_events {
        string _id PK
        string StudentID FK
        string CourseID FK
        string EventType "play | pause | study_pause | replay | seek"
        float VideoTimestamp
        float PlaybackRate
        datetime EventTimestamp
    }

    attention_events {
        string _id PK
        string student_id FK
        string course_id FK
        string state "focused | distracted | drowsy | away"
        float focus_score "0.0 to 1.0"
        float head_pose_pitch
        float head_pose_yaw
        float head_pose_roll
        float eye_aspect_ratio
        datetime event_time
    }

    concept_evidence {
        string _id PK
        string student_id FK
        string course_id FK
        string concept_id FK
        float mapping_confidence "c ∈ [0.0, 1.0]"
        float reliability_weight "w_i ∈ [0.1, 1.0]"
        float temporal_decay "exp(-lambda * dt)"
        float final_evidence_value
        datetime event_time
    }

    student_concept_state {
        string _id PK
        string student_id FK
        string course_id FK
        string concept_id FK
        int interaction_count "N"
        float cumulative_evidence "C"
        float mastery_score "0.0 to 1.0"
        float knowledge_gap "1.0 - Mastery"
        int quiz_attempts
        int quiz_successes
        string priority_level "HIGH | MEDIUM | LOW"
        datetime last_updated
    }

    questions {
        string _id PK
        string course_id FK
        string concept_ref FK
        string question_hash UK
        string question_text
        list options "4 distinct choices"
        int correct_index
        string difficulty "EASY | MEDIUM | HARD"
        string explanation
        string generation_source "claude | gemini | human"
    }

    question_validation {
        string _id PK
        string question_hash FK
        string course_id FK
        string concept_id FK
        string status "APPROVED | REJECTED"
        list failed_checks
        float quality_score
        datetime validated_at
    }

    quiz_sessions {
        string _id PK
        string quiz_session_id UK
        string student_id FK
        string course_id FK
        string status "ACTIVE | COMPLETED | TIMED_OUT"
        list question_history "Served Qs, Responses, Score Changes"
        float overall_score
        datetime started_at
        datetime completed_at
    }
```

---

## 5. Directory & Service Inventory

```text
backend/app/
├── api/
│   ├── deps.py                       # JWT token decoding, role enforcement (student/teacher)
│   └── v1/
│       ├── auth.py                   # /auth: User registration, login, JWT token issuance
│       ├── courses.py                # /courses: Course creation, listing, details
│       ├── students.py               # /students: Student directory & teacher view
│       ├── student_courses.py        # /student: Student enrolled courses & access checks
│       ├── telemetry.py              # /student/events: High-throughput clickstream ingestion
│       ├── attention.py              # /attention: Privacy-preserving edge attention telemetry
│       ├── transcripts.py            # /teacher/transcripts: Speech-to-text generation trigger
│       ├── concepts.py               # /teacher/concepts: Automatic & manual concept segmentation
│       ├── teacher_datasets.py       # /teacher: Dataset creation, annotation, export
│       ├── dataset_viewer.py         # /teacher/datasets: Inspection of raw & mapped telemetry
│       ├── questions.py              # /questions: Question bank CRUD & generation test
│       ├── quiz.py                   # /quiz: Adaptive assessment lifecycle endpoints
│       ├── research.py               # /research: Ablation benchmarks, concept state metrics
│       └── health.py                 # /health: DB connectivity & health check probe
├── core/
│   ├── config.py                     # Pydantic Settings (ENV, MongoDB URI, LLM Keys)
│   ├── quiz_config.py                # Adaptive quiz hyper-parameters (thresholds, lengths)
│   ├── research_config.py            # Evidence weights, decay lambda, ablation presets
│   └── security.py                   # Cryptographic routines (Bcrypt, JWT encode/decode)
├── db/
│   └── mongodb.py                    # Async Motor MongoDB connection, pool, and index init
├── repositories/
│   └── quiz_session_repository.py    # Atomicity & persistence for quiz session state
├── schemas/
│   ├── attention.py                  # Pydantic models for edge gaze/pose telemetry
│   ├── evidence.py                   # Granular evidence audit models
│   ├── student_state.py              # Student concept state & mastery models
│   ├── validation.py                 # Question validation rule schemas
│   ├── research.py                   # Research ablation & evaluation models
│   └── quiz.py                       # Quiz request/response & answer submission schemas
├── services/
│   ├── attention_service.py          # Edge attention ingest, privacy validation, summary
│   ├── evidence_engine.py            # Reliability weights, spatial confidence, temporal decay
│   ├── student_state_service.py      # Mastery scoring, knowledge gap, priority ranking
│   ├── difficulty_service.py         # Dynamic difficulty policy (Easy/Medium/Hard)
│   ├── adaptive_quiz_service.py      # Closed-loop quiz orchestrator & session state machine
│   ├── question_service.py           # Question bank retrieval & validation dispatch
│   ├── question_validation_service.py # Structural, semantic, and pedagogical quality gates
│   ├── claude_service.py             # Prompt engineering pipeline for Claude 3.5 & Gemini
│   ├── mapping_service.py            # Video clickstream to concept interval alignment
│   ├── explanation_service.py        # Post-submission AI diagnostics
│   ├── revision_link_service.py      # Jump-to-video-timestamp remediation links
│   ├── research_analytics_service.py # Ablation experiments & learning gain evaluation
│   └── transcript_service.py         # Whisper segment extraction & formatting
└── workers/
    ├── transcript_worker.py          # Background polling loop: yt-dlp + faster-whisper
    └── concept_worker.py             # Background polling loop: Concept boundary discovery
```
