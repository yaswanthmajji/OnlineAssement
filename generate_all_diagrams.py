import matplotlib.pyplot as plt
import matplotlib.patches as patches
import os

os.makedirs('d:/online_assesment/diagrams', exist_ok=True)
plt.rcParams['font.family'] = 'sans-serif'
plt.rcParams['font.sans-serif'] = ['DejaVu Sans', 'Arial', 'Helvetica']

# =========================================================================
# FIG 4.1: USE CASE DIAGRAM
# =========================================================================
def create_use_case():
    fig, ax = plt.subplots(figsize=(10, 7.5), dpi=300)
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 100)
    ax.axis('off')

    # Boundary
    box = patches.FancyBboxPatch((24, 4), 52, 92, boxstyle="round,pad=1,rounding_size=2",
                                 facecolor="#F8FAFC", edgecolor="#1E3A8A", linewidth=2)
    ax.add_patch(box)
    ax.text(50, 93, "AI-Based Online Assessment & Interview System", fontsize=11, fontweight='bold',
            ha='center', va='center', color="#1E3A8A")

    # Actors
    def draw_actor(x, y, label, col="#1E40AF"):
        c = patches.Circle((x, y), 2.2, facecolor="#F1F5F9", edgecolor=col, linewidth=1.8)
        ax.add_patch(c)
        ax.plot([x, x], [y-2.2, y-6.5], color=col, lw=2)
        ax.plot([x-3, x+3], [y-4, y-4], color=col, lw=2)
        ax.plot([x, x-2.5], [y-6.5, y-10.5], color=col, lw=2)
        ax.plot([x, x+2.5], [y-6.5, y-10.5], color=col, lw=2)
        ax.text(x, y-13, label, fontsize=9, fontweight='bold', ha='center', color=col)

    draw_actor(11, 75, "Candidate", "#1E40AF")
    draw_actor(11, 30, "Interviewer", "#0D9488")
    draw_actor(89, 52, "Administrator", "#B91C1C")

    # Use cases: (x, y, title)
    cases = [
        (38, 86, "Login & Authentication"),
        (62, 86, "Manage Users & Roles"),
        (38, 73, "Enter Kiosk Lockdown Mode"),
        (62, 73, "Create & Schedule Exams"),
        (38, 60, "Attempt Online Assessment"),
        (62, 60, "Manage Question Bank"),
        (50, 48, "AI Proctoring (Face/Gaze/YOLO)"),
        (38, 36, "Auto-Save Responses (PostgreSQL)"),
        (62, 36, "Monitor Proctoring Events"),
        (38, 23, "Join Technical Interview"),
        (62, 23, "Conduct Live WebRTC Interview"),
        (38, 10, "View Exam Results & Scorecard"),
        (62, 10, "Submit Interview Evaluation")
    ]

    for (x, y, txt) in cases:
        el = patches.Ellipse((x, y), 21, 6.2, facecolor="#FFFFFF", edgecolor="#2563EB", linewidth=1.4)
        ax.add_patch(el)
        ax.text(x, y, txt, fontsize=7.2, ha='center', va='center', color="#0F172A", fontweight='semibold')

    # Connections
    cand_cases = [(38, 86), (38, 73), (38, 60), (50, 48), (38, 36), (38, 23), (38, 10)]
    for tx, ty in cand_cases:
        ax.plot([14, tx-10.5], [72, ty], color="#1E40AF", linestyle="--", linewidth=1)

    interv_cases = [(38, 86), (38, 23), (62, 23), (62, 10)]
    for tx, ty in interv_cases:
        ax.plot([14, tx-10.5], [28, ty], color="#0D9488", linestyle="--", linewidth=1)

    admin_cases = [(38, 86), (62, 86), (62, 73), (62, 60), (50, 48), (62, 36), (38, 10)]
    for tx, ty in admin_cases:
        ax.plot([86, tx+10.5], [50, ty], color="#B91C1C", linestyle="--", linewidth=1)

    plt.tight_layout()
    plt.savefig('d:/online_assesment/diagrams/fig_4_1_usecase.png', dpi=300, bbox_inches='tight')
    plt.close()
    print("Fig 4.1 generated.")

# =========================================================================
# FIG 5.1: CLASS DIAGRAM
# =========================================================================
def create_class_diagram():
    fig, ax = plt.subplots(figsize=(10, 8.5), dpi=300)
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 100)
    ax.axis('off')

    def draw_class(x, y, w, h, name, attributes, methods, header_bg="#1E3A8A"):
        # Header Box
        header_h = h * 0.28
        h_box = patches.Rectangle((x, y + h - header_h), w, header_h, facecolor=header_bg, edgecolor="#0F172A", linewidth=1.2)
        ax.add_patch(h_box)
        ax.text(x + w/2, y + h - header_h/2, name, color="white", fontsize=8.5, fontweight='bold', ha='center', va='center')

        # Body Box
        b_box = patches.Rectangle((x, y), w, h - header_h, facecolor="#F8FAFC", edgecolor="#0F172A", linewidth=1.2)
        ax.add_patch(b_box)

        # Attributes
        curr_y = y + h - header_h - 1.5
        for attr in attributes:
            ax.text(x + 1, curr_y, attr, fontsize=6.8, color="#1E293B", va='top')
            curr_y -= 1.8

        # Divider line
        div_y = y + (h - header_h) * 0.45
        ax.plot([x, x + w], [div_y, div_y], color="#94A3B8", linewidth=0.8)

        # Methods
        curr_y = div_y - 1.2
        for m in methods:
            ax.text(x + 1, curr_y, m, fontsize=6.8, color="#0F172A", va='top', fontweight='medium')
            curr_y -= 1.8

    # Classes Placement
    # Top Row: User, Exam, ProctoringService
    draw_class(4, 72, 26, 24, "User", 
               ["- id: Integer", "- email: String", "- role: String", "- org_id: Integer"],
               ["+ register(): Boolean", "+ login(): JWTToken", "+ verifyToken(): Boolean"], "#1E3A8A")

    draw_class(37, 72, 26, 24, "Exam", 
               ["- id: Integer", "- title: String", "- duration_mins: Int", "- total_marks: Float"],
               ["+ createExam(): Exam", "+ getExamDetails(): Json", "+ randomizeQuestions()"], "#0D9488")

    draw_class(70, 72, 26, 24, "AIProctoringService", 
               ["- frameRate: Int", "- gazeTolerance: Float", "- yoloWeights: String"],
               ["+ detectFaces(frame): List", "+ trackGaze(landmarks)", "+ detectObjects(frame)"], "#7C3AED")

    # Middle Row: ExamSession, Question, ProctoringEvent
    draw_class(4, 38, 26, 25, "ExamSession", 
               ["- id: Integer", "- candidate_id: Int", "- exam_id: Int", "- security_status: Str"],
               ["+ startSession(): Session", "+ heartbeat(): Status", "+ completeSession()"], "#0284C7")

    draw_class(37, 38, 26, 25, "Question", 
               ["- id: Integer", "- exam_id: Int", "- question_text: Str", "- marks: Float"],
               ["+ addQuestion(): Bool", "+ loadQuestions(): List", "+ validateAnswer(): Bool"], "#0D9488")

    draw_class(70, 38, 26, 25, "ProctoringEvent", 
               ["- id: Integer", "- session_id: Int", "- event_type: String", "- severity: String"],
               ["+ logEvent(): Void", "+ getFlaggedEvents()", "+ triggerWarning()"], "#DC2626")

    # Bottom Row: CandidateAnswer, InterviewSession, LockdownSentinel
    draw_class(4, 4, 26, 24, "CandidateAnswer", 
               ["- id: Integer", "- session_id: Int", "- question_id: Int", "- answer_text: Str"],
               ["+ autoSave(): Boolean", "+ fetchResponses(): List", "+ evaluateAnswers()"], "#0284C7")

    draw_class(37, 4, 26, 24, "InterviewSession", 
               ["- id: Integer", "- candidate_id: Int", "- interviewer_id: Int", "- status: String"],
               ["+ scheduleInterview()", "+ startWebRTC(): Stream", "+ submitScorecard()"], "#059669")

    draw_class(70, 4, 26, 24, "LockdownSentinel", 
               ["- isKioskActive: Boolean", "- prohibitedProcesses", "- keyboardHookHandle"],
               ["+ activateKiosk(): Void", "+ interceptKeys(): Hook", "+ scanProcesses()"], "#B45309")

    # Connecting Arrows
    def draw_arrow(x1, y1, x2, y2, label=""):
        ax.annotate('', xy=(x2, y2), xytext=(x1, y1),
                    arrowprops=dict(arrowstyle="->", color="#334155", lw=1.2))
        if label:
            mx, my = (x1 + x2)/2, (y1 + y2)/2
            ax.text(mx, my + 1, label, fontsize=6.8, ha='center', color="#334155")

    draw_arrow(30, 84, 37, 84, "creates / manages")
    draw_arrow(17, 72, 17, 63, "initiates")
    draw_arrow(50, 72, 50, 63, "1..* contains")
    draw_arrow(17, 38, 17, 28, "submits 1..*")
    draw_arrow(30, 50, 37, 50, "references")
    draw_arrow(30, 45, 70, 45, "records alerts")
    draw_arrow(83, 72, 83, 63, "monitors")
    draw_arrow(17, 72, 45, 28, "participates")
    draw_arrow(83, 38, 83, 28, "enforces locks")

    plt.tight_layout()
    plt.savefig('d:/online_assesment/diagrams/fig_5_1_class.png', dpi=300, bbox_inches='tight')
    plt.close()
    print("Fig 5.1 generated.")

# =========================================================================
# FIG 5.2: SEQUENCE DIAGRAM
# =========================================================================
def create_sequence_diagram():
    fig, ax = plt.subplots(figsize=(10.5, 7.5), dpi=300)
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 100)
    ax.axis('off')

    lifelines = [
        (10, "Candidate"),
        (26, "React Client"),
        (42, "Lockdown\nSentinel"),
        (58, "Node.js API\nBackend"),
        (74, "PostgreSQL\nDatabase"),
        (90, "AI Proctoring\nService")
    ]

    # Draw Lifeline Headers and Dashed Lines
    for (x, name) in lifelines:
        box = patches.FancyBboxPatch((x-6.5, 91), 13, 6.5, boxstyle="round,pad=0.5",
                                     facecolor="#1E3A8A", edgecolor="#0F172A", lw=1)
        ax.add_patch(box)
        ax.text(x, 94.2, name, color="white", fontsize=7.2, fontweight='bold', ha='center', va='center')
        ax.plot([x, x], [12, 91], color="#CBD5E1", linestyle="--", lw=1.2)

    # Sequence Messages
    # (y, from_x, to_x, label, return_arrow=False)
    messages = [
        (87, 10, 26, "1. Enter Login Credentials", False),
        (83, 26, 58, "2. POST /api/auth/login", False),
        (79, 58, 74, "3. Query Candidate & Exam Record", False),
        (75, 74, 58, "4. Return Auth & Session Token", True),
        (71, 58, 26, "5. Return JWT & Exam Manifest", True),
        (67, 26, 42, "6. Launch Kiosk Lockdown & Hooks", False),
        (63, 42, 26, "7. Lockdown Active (Fullscreen Locked)", True),
        (59, 26, 90, "8. Initialize Webcam / Mic Stream", False),
        (55, 90, 58, "9. Continuous Video/Audio Biometric Stream", False),
        (51, 90, 58, "10. Detect Anomaly -> POST /api/lockdown/event", False),
        (47, 58, 74, "11. INSERT into proctoring_events", False),
        (43, 10, 26, "12. Candidate Answers Questions", False),
        (39, 26, 58, "13. Auto-Save Responses (Sub-50ms Delta)", False),
        (35, 58, 74, "14. UPSERT candidate_answers table", False),
        (31, 10, 26, "15. Click Submit Examination", False),
        (27, 26, 58, "16. POST /api/exams/submit", False),
        (23, 58, 74, "17. Evaluate Responses & Compute Scores", False),
        (19, 42, 10, "18. Release Low-Level OS Hooks & Exit Kiosk", True),
        (15, 58, 26, "19. Return Examination Result & Scorecard", True)
    ]

    for (y, x1, x2, txt, is_ret) in messages:
        style = "<--" if is_ret else "-->"
        col = "#0D9488" if is_ret else "#1E40AF"
        ls = ":" if is_ret else "-"
        ax.annotate('', xy=(x2, y), xytext=(x1, y),
                    arrowprops=dict(arrowstyle="->", color=col, lw=1.2, linestyle=ls))
        mx = (x1 + x2) / 2
        ax.text(mx, y + 1.2, txt, fontsize=6.8, ha='center', color="#0F172A", fontweight='medium')

    plt.tight_layout()
    plt.savefig('d:/online_assesment/diagrams/fig_5_2_sequence.png', dpi=300, bbox_inches='tight')
    plt.close()
    print("Fig 5.2 generated.")

# =========================================================================
# FIG 5.3: DEPLOYMENT DIAGRAM
# =========================================================================
def create_deployment_diagram():
    fig, ax = plt.subplots(figsize=(10, 8), dpi=300)
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 100)
    ax.axis('off')

    def draw_node(x, y, w, h, title, components, bg="#EFF6FF", border="#1E3A8A"):
        # 3D Node effect
        d = 2.0
        # Main face
        rect = patches.Rectangle((x, y), w, h, facecolor=bg, edgecolor=border, lw=1.5)
        ax.add_patch(rect)
        # Top slant
        top_poly = patches.Polygon([[x, y+h], [x+d, y+h+d], [x+w+d, y+h+d], [x+w, y+h]],
                                   facecolor="#CBD5E1", edgecolor=border, lw=1)
        ax.add_patch(top_poly)
        # Right slant
        right_poly = patches.Polygon([[x+w, y], [x+w+d, y+d], [x+w+d, y+h+d], [x+w, y+h]],
                                     facecolor="#94A3B8", edgecolor=border, lw=1)
        ax.add_patch(right_poly)

        # Title
        ax.text(x + w/2, y + h - 2.5, f"<<device>>\n{title}", fontsize=8.5, fontweight='bold',
                ha='center', va='top', color=border)

        # Components inside
        curr_y = y + h - 8.5
        for comp in components:
            c_box = patches.Rectangle((x + 2, curr_y - 4.5), w - 4, 4.2,
                                      facecolor="#FFFFFF", edgecolor="#64748B", lw=1)
            ax.add_patch(c_box)
            ax.text(x + w/2, curr_y - 2.4, f"<<component>> {comp}", fontsize=6.8, ha='center', va='center', color="#0F172A")
            curr_y -= 6.0

    # Nodes Placement
    # Top Left: Candidate Station
    draw_node(4, 52, 28, 42, "Candidate Machine (Windows 10/11)",
              ["React Web Assessment Client", "Lockdown Sentinel (.NET Kiosk)", "Webcam & Microphone Stream"],
              "#F0FDF4", "#166534")

    # Bottom Left: Evaluator / Admin Station
    draw_node(4, 4, 28, 40, "Admin & Interviewer Station",
              ["React Management Portal", "Live WebRTC Interview Feed", "Audit & Proctoring Dashboard"],
              "#FEF3C7", "#92400E")

    # Center: Backend Application Server
    draw_node(38, 28, 28, 48, "Application Server (Ubuntu Linux)",
              ["Node.js & Express REST API", "JWT & RBAC Middleware", "Exam Engine & Delta Timer", "Lockdown State Controller"],
              "#EFF6FF", "#1E3A8A")

    # Top Right: AI Proctoring Server
    draw_node(70, 52, 26, 42, "AI Proctoring Engine",
              ["Python CV & MediaPipe Worker", "YOLO Object Detector", "Audio Anomaly Classifier"],
              "#FAF5FF", "#6B21A8")

    # Bottom Right: PostgreSQL Database Server
    draw_node(70, 4, 26, 40, "Database Server",
              ["PostgreSQL Relational DB", "Exam Schemas & Questions", "Auto-Save Response Table", "Proctoring Audit Logs"],
              "#F8FAFC", "#0F172A")

    # Communication Links
    # Candidate -> Backend
    ax.annotate('', xy=(38, 62), xytext=(32, 70),
                arrowprops=dict(arrowstyle="<->", color="#1E3A8A", lw=1.5))
    ax.text(35, 68, "HTTPS / WSS", fontsize=7, color="#1E3A8A", fontweight='bold')

    # Admin -> Backend
    ax.annotate('', xy=(38, 42), xytext=(32, 26),
                arrowprops=dict(arrowstyle="<->", color="#1E3A8A", lw=1.5))
    ax.text(35, 32, "HTTPS REST", fontsize=7, color="#1E3A8A", fontweight='bold')

    # Backend -> AI Proctoring
    ax.annotate('', xy=(70, 70), xytext=(66, 62),
                arrowprops=dict(arrowstyle="<->", color="#6B21A8", lw=1.5))
    ax.text(68, 68, "gRPC / REST", fontsize=7, color="#6B21A8", fontweight='bold')

    # Backend -> Database
    ax.annotate('', xy=(70, 26), xytext=(66, 42),
                arrowprops=dict(arrowstyle="<->", color="#0F172A", lw=1.5))
    ax.text(68, 32, "TCP/IP 5432", fontsize=7, color="#0F172A", fontweight='bold')

    plt.tight_layout()
    plt.savefig('d:/online_assesment/diagrams/fig_5_3_deployment.png', dpi=300, bbox_inches='tight')
    plt.close()
    print("Fig 5.3 generated.")

# =========================================================================
# FIG 5.4: SYSTEM ARCHITECTURE (Multi-Tier)
# =========================================================================
def create_system_architecture():
    fig, ax = plt.subplots(figsize=(10, 8.5), dpi=300)
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 100)
    ax.axis('off')

    layers = [
        (84, "Client Layer (Presentation & Kiosk Sentinel)", 
         ["React.js Candidate Portal", "React Admin & Interviewer Dashboard", "Native Windows Kiosk Lockdown Client (WH_KEYBOARD_LL)"],
         "#EFF6FF", "#1D4ED8"),
        (66, "API Gateway & Security Layer", 
         ["RESTful API Endpoints (Express.js)", "JWT Token Verification & RBAC Guard", "Request Rate Limiter & Helmet Middleware"],
         "#F0FDF4", "#15803D"),
        (48, "Application Business Logic Layer", 
         ["Exam Scheduling & Question Management", "Delta Timer & Offline Auto-Save Sync", "Live WebRTC Technical Interview Controller"],
         "#FEF3C7", "#B45309"),
        (30, "AI Proctoring & Verification Layer", 
         ["Facial Recognition & Multi-Face Detector", "Gaze & Head Pose Tracking (MediaPipe)", "YOLO Prohibited Object Detector & Audio Analysis"],
         "#FAF5FF", "#7E22CE"),
        (12, "Data Persistence Layer", 
         ["PostgreSQL Relational Database", "Encrypted Candidate Credentials", "Timestamped Proctoring Violation Audit Logs"],
         "#F1F5F9", "#0F172A")
    ]

    for (y, title, items, bg, border) in layers:
        # Layer Container
        rect = patches.FancyBboxPatch((6, y), 88, 14, boxstyle="round,pad=0.8,rounding_size=1.5",
                                      facecolor=bg, edgecolor=border, lw=1.5)
        ax.add_patch(rect)
        ax.text(10, y + 11.8, title, fontsize=9.2, fontweight='bold', color=border)

        # Inner Component Boxes
        w_item = 26.5
        for idx, item in enumerate(items):
            ix = 10 + idx * 28.5
            ibox = patches.Rectangle((ix, y + 2.2), w_item, 7.5, facecolor="#FFFFFF",
                                     edgecolor="#94A3B8", lw=1)
            ax.add_patch(ibox)
            ax.text(ix + w_item/2, y + 5.9, item, fontsize=7.2, ha='center', va='center',
                    color="#1E293B", wrap=True, fontweight='medium')

        # Vertical inter-layer arrows
        if y > 12:
            ax.annotate('', xy=(50, y), xytext=(50, y - 4),
                        arrowprops=dict(arrowstyle="<->", color="#475569", lw=1.5))

    plt.tight_layout()
    plt.savefig('d:/online_assesment/diagrams/fig_5_4_architecture.png', dpi=300, bbox_inches='tight')
    plt.close()
    print("Fig 5.4 generated.")

# =========================================================================
# FIG 6.1: SYSTEM INFRASTRUCTURE / ENVIRONMENT (Ubuntu / Node / Postgres)
# =========================================================================
def create_infra_diagram():
    fig, ax = plt.subplots(figsize=(10, 6.5), dpi=300)
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 100)
    ax.axis('off')

    # Main Server Box (Ubuntu Host)
    server_box = patches.FancyBboxPatch((5, 10), 90, 80, boxstyle="round,pad=1,rounding_size=2",
                                        facecolor="#F8FAFC", edgecolor="#EA580C", lw=2)
    ax.add_patch(server_box)
    ax.text(50, 86, "Ubuntu Linux Enterprise Host Environment (Production Deployment)",
            fontsize=11, fontweight='bold', ha='center', color="#C2410C")

    # Sub-containers
    containers = [
        (10, 20, 24, 55, "Node.js & Express API\nContainer", 
         ["- Port 5000 (HTTP/REST)", "- JWT Authentication", "- Question Bank Engine", "- Auto-save Receiver"],
         "#EFF6FF", "#1D4ED8"),
        (38, 20, 24, 55, "PostgreSQL Database\nCluster", 
         ["- Port 5432 (Relational DB)", "- Connection Pooling", "- ACID Transaction Engine", "- Encrypted User Tables"],
         "#F0FDF4", "#15803D"),
        (66, 20, 24, 55, "AI Proctoring Inference\nMicroservice", 
         ["- Python / OpenCV / YOLO", "- MediaPipe Landmark Model", "- Audio Activity Detector", "- WebSocket Alert Dispatcher"],
         "#FAF5FF", "#7E22CE")
    ]

    for (x, y, w, h, title, items, bg, border) in containers:
        c_box = patches.Rectangle((x, y), w, h, facecolor=bg, edgecolor=border, lw=1.5)
        ax.add_patch(c_box)
        ax.text(x + w/2, y + h - 5, title, fontsize=8.5, fontweight='bold', ha='center', color=border)
        ax.plot([x, x+w], [y + h - 11, y + h - 11], color="#CBD5E1", lw=1)

        curr_y = y + h - 16
        for item in items:
            ax.text(x + 2, curr_y, item, fontsize=7.2, color="#1E293B")
            curr_y -= 8

    # Communication Arrows
    ax.annotate('', xy=(38, 48), xytext=(34, 48),
                arrowprops=dict(arrowstyle="<->", color="#1D4ED8", lw=1.5))
    ax.annotate('', xy=(66, 48), xytext=(62, 48),
                arrowprops=dict(arrowstyle="<->", color="#7E22CE", lw=1.5))

    plt.tight_layout()
    plt.savefig('d:/online_assesment/diagrams/fig_6_1_hadoop_architecture.png', dpi=300, bbox_inches='tight')
    plt.close()
    print("Fig 6.1 generated.")

# =========================================================================
# FIG 6.2: PIPELINE / MAPREDUCE ANALOG (Assessment & Proctoring Pipeline)
# =========================================================================
def create_pipeline_diagram():
    fig, ax = plt.subplots(figsize=(10, 6.8), dpi=300)
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 100)
    ax.axis('off')

    # Title
    ax.text(50, 94, "Assessment Evaluation & Multi-Modal Proctoring Pipeline",
            fontsize=11, fontweight='bold', ha='center', color="#1E3A8A")

    # Map Phase Box
    map_box = patches.FancyBboxPatch((5, 48), 42, 40, boxstyle="round,pad=0.8",
                                     facecolor="#EFF6FF", edgecolor="#2563EB", lw=1.5)
    ax.add_patch(map_box)
    ax.text(26, 84, "MAP PHASE (Deconstruct & Analyze)", fontsize=9, fontweight='bold',
            ha='center', color="#1D4ED8")

    map_items = [
        "• Answer Stream: Deconstruct into Item Keys",
        "• Video Frames: Face Detection & Landmark Mesh",
        "• Head/Gaze: Pitch, Yaw, Roll Extraction",
        "• YOLO Stream: Phone & Material Detection",
        "• Audio Stream: Decibel & Whisper Classification"
    ]
    curr_y = 78
    for itm in map_items:
        ax.text(7, curr_y, itm, fontsize=7.5, color="#1E293B")
        curr_y -= 6.5

    # Reduce Phase Box
    red_box = patches.FancyBboxPatch((53, 48), 42, 40, boxstyle="round,pad=0.8",
                                     facecolor="#F0FDF4", edgecolor="#16A34A", lw=1.5)
    ax.add_patch(red_box)
    ax.text(74, 84, "REDUCE PHASE (Aggregate & Score)", fontsize=9, fontweight='bold',
            ha='center', color="#15803D")

    red_items = [
        "• Score Accumulator: (Correct * Marks - Penalty)",
        "• Anomaly Fusion: Temporal Sliding Window Filter",
        "• Trust Vector Calculation: (0 - 100 Integrity)",
        "• Flag Severity Categorization: (LOW, MED, CRITICAL)",
        "• Structured Report & Certificate Generation"
    ]
    curr_y = 78
    for itm in red_items:
        ax.text(55, curr_y, itm, fontsize=7.5, color="#1E293B")
        curr_y -= 6.5

    # Transition Arrow
    ax.annotate('', xy=(53, 68), xytext=(47, 68),
                arrowprops=dict(arrowstyle="->", color="#0F172A", lw=2))
    ax.text(50, 71, "Shuffle & Fuse", fontsize=7.2, fontweight='bold', ha='center', color="#0F172A")

    # Final Output Box
    out_box = patches.FancyBboxPatch((15, 8), 70, 32, boxstyle="round,pad=0.8",
                                     facecolor="#FEF3C7", edgecolor="#D97706", lw=1.5)
    ax.add_patch(out_box)
    ax.text(50, 35, "FINAL COMPREHENSIVE CANDIDATE EVALUATION ARTIFACT", fontsize=9,
            fontweight='bold', ha='center', color="#B45309")

    out_items = [
        "1. Final Exam Score, Section-wise Breakdown & Negative Mark Audit",
        "2. Biometric Verification Status & Continuous Face Match Score",
        "3. Timestamped Security Audit Timeline (Process Violations, Gaze Alerts, Disconnects)",
        "4. Interviewer Scorecard (Technical, Coding, Communication Competencies)"
    ]
    curr_y = 29
    for itm in out_items:
        ax.text(18, curr_y, itm, fontsize=7.5, color="#1E293B")
        curr_y -= 5.5

    # Downward Arrow to Output
    ax.annotate('', xy=(50, 40), xytext=(50, 48),
                arrowprops=dict(arrowstyle="->", color="#D97706", lw=2))

    plt.tight_layout()
    plt.savefig('d:/online_assesment/diagrams/fig_6_2_mapreduce_pipeline.png', dpi=300, bbox_inches='tight')
    plt.close()
    print("Fig 6.2 generated.")

if __name__ == '__main__':
    create_use_case()
    create_class_diagram()
    create_sequence_diagram()
    create_deployment_diagram()
    create_system_architecture()
    create_infra_diagram()
    create_pipeline_diagram()
    print("All diagrams generated successfully.")
