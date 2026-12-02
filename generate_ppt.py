import os
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE

def create_presentation():
    prs = Presentation()
    # 16:9 Widescreen dimensions
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    blank_layout = prs.slide_layouts[6]

    # Theme Colors
    BG_DARK = RGBColor(11, 13, 20)          # #0B0D14
    CARD_BG = RGBColor(18, 21, 36)          # #121524
    CARD_BORDER = RGBColor(46, 51, 77)      # #2E334D
    PURPLE_ACCENT = RGBColor(168, 85, 247)  # #A855F7
    BLUE_ACCENT = RGBColor(56, 189, 248)    # #38BDF8
    EMERALD_ACCENT = RGBColor(52, 211, 153) # #34D399
    AMBER_ACCENT = RGBColor(251, 191, 36)   # #FBBF24
    ROSE_ACCENT = RGBColor(244, 63, 94)     # #F43F5E
    TEXT_WHITE = RGBColor(255, 255, 255)
    TEXT_MUTED = RGBColor(156, 163, 175)
    TEXT_DIM = RGBColor(107, 114, 128)

    def set_slide_background(slide):
        bg = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, prs.slide_width, prs.slide_height)
        bg.fill.solid()
        bg.fill.fore_color.rgb = BG_DARK
        bg.line.fill.background()
        return bg

    def add_card(slide, left, top, width, height, border_color=CARD_BORDER, fill_color=CARD_BG):
        card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, left, top, width, height)
        card.fill.solid()
        card.fill.fore_color.rgb = fill_color
        card.line.color.rgb = border_color
        card.line.width = Pt(1.5)
        return card

    def add_header(slide, tag_text, title_text, category_color=PURPLE_ACCENT):
        # Tag Badge
        tag_box = slide.shapes.add_textbox(Inches(0.8), Inches(0.4), Inches(8), Inches(0.35))
        tf_tag = tag_box.text_frame
        tf_tag.word_wrap = True
        p_tag = tf_tag.paragraphs[0]
        p_tag.text = tag_text.upper()
        p_tag.font.name = "Segoe UI"
        p_tag.font.size = Pt(11)
        p_tag.font.bold = True
        p_tag.font.color.rgb = category_color

        # Main Slide Title
        title_box = slide.shapes.add_textbox(Inches(0.8), Inches(0.72), Inches(11.7), Inches(0.75))
        tf_title = title_box.text_frame
        tf_title.word_wrap = True
        p_title = tf_title.paragraphs[0]
        p_title.text = title_text
        p_title.font.name = "Segoe UI"
        p_title.font.size = Pt(21)
        p_title.font.bold = True
        p_title.font.color.rgb = TEXT_WHITE

    # =========================================================================
    # SLIDE 1: Title Slide with Project Title & Team Roll Numbers
    # =========================================================================
    slide1 = prs.slides.add_slide(blank_layout)
    set_slide_background(slide1)

    # Decorative Accent Bar
    accent_bar = slide1.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8), Inches(0.8), Inches(11.733), Inches(0.08))
    accent_bar.fill.solid()
    accent_bar.fill.fore_color.rgb = PURPLE_ACCENT
    accent_bar.line.fill.background()

    # Main Card
    add_card(slide1, Inches(0.8), Inches(1.1), Inches(11.733), Inches(5.6), border_color=PURPLE_ACCENT)

    # Project Title Box
    t_box = slide1.shapes.add_textbox(Inches(1.2), Inches(1.4), Inches(10.9), Inches(2.2))
    tf1 = t_box.text_frame
    tf1.word_wrap = True

    p_badge = tf1.paragraphs[0]
    p_badge.text = "DEPARTMENT OF COMPUTER SCIENCE AND ENGINEERING • MAJOR PROJECT"
    p_badge.font.name = "Segoe UI"
    p_badge.font.size = Pt(11)
    p_badge.font.bold = True
    p_badge.font.color.rgb = PURPLE_ACCENT

    p_main = tf1.add_paragraph()
    p_main.text = "PROCTORGUARD"
    p_main.font.name = "Segoe UI"
    p_main.font.size = Pt(38)
    p_main.font.bold = True
    p_main.font.color.rgb = TEXT_WHITE

    p_sub = tf1.add_paragraph()
    p_sub.text = "Intelligent Multi-Modal Assessment, Biometric Proctoring & Native Windows OS Lockdown System"
    p_sub.font.name = "Segoe UI"
    p_sub.font.size = Pt(16)
    p_sub.font.color.rgb = BLUE_ACCENT

    # Team Members Box (Requested roll numbers: 24KD1A05L4, 24KD1A05P7, 24KD1A05Q6, 24KD1A05Q4, 24KD1A05P4)
    team_card = add_card(slide1, Inches(1.2), Inches(3.8), Inches(10.9), Inches(1.9), border_color=CARD_BORDER, fill_color=RGBColor(14, 17, 30))
    tm_box = slide1.shapes.add_textbox(Inches(1.4), Inches(3.9), Inches(10.5), Inches(1.7))
    tmtf = tm_box.text_frame
    tmtf.word_wrap = True

    p_tm_title = tmtf.paragraphs[0]
    p_tm_title.text = "PROJECT TEAM MEMBERS (ROLL NUMBERS):"
    p_tm_title.font.name = "Segoe UI"
    p_tm_title.font.size = Pt(12)
    p_tm_title.font.bold = True
    p_tm_title.font.color.rgb = EMERALD_ACCENT

    # 5 Roll number badges
    team_members = [
        "1. 24KD1A05L4",
        "2. 24KD1A05P7",
        "3. 24KD1A05Q6",
        "4. 24KD1A05Q4",
        "5. 24KD1A05P4"
    ]

    p_tm_list = tmtf.add_paragraph()
    p_tm_list.text = "   •   ".join(team_members)
    p_tm_list.font.name = "Segoe UI"
    p_tm_list.font.size = Pt(14)
    p_tm_list.font.bold = True
    p_tm_list.font.color.rgb = TEXT_WHITE

    p_inst = tmtf.add_paragraph()
    p_inst.text = "Lendi Institute of Engineering and Technology (Autonomous), Jonnada, Vizianagaram"
    p_inst.font.name = "Segoe UI"
    p_inst.font.size = Pt(10.5)
    p_inst.font.color.rgb = TEXT_MUTED

    # Footer Info
    foot_box = slide1.shapes.add_textbox(Inches(0.8), Inches(6.85), Inches(11.733), Inches(0.4))
    ftf = foot_box.text_frame
    fp = ftf.paragraphs[0]
    fp.text = "Architecture: React 19 • Vite • Tailwind CSS • Node.js Express • PostgreSQL 16 • C# .NET Windows Lockdown Kiosk"
    fp.font.name = "Segoe UI"
    fp.font.size = Pt(10)
    fp.font.color.rgb = TEXT_DIM

    # =========================================================================
    # SLIDE 2: Abstract of the Project
    # =========================================================================
    slide2 = prs.slides.add_slide(blank_layout)
    set_slide_background(slide2)
    add_header(slide2, "Executive Abstract • Research Motivation", "Abstract: Multi-Modal Integrity Enforcement in Remote Assessments")

    # Abstract Quotation Box (Top)
    add_card(slide2, Inches(0.8), Inches(1.5), Inches(11.733), Inches(1.8), border_color=BLUE_ACCENT)
    q_box = slide2.shapes.add_textbox(Inches(1.1), Inches(1.65), Inches(11.1), Inches(1.5))
    q_tf = q_box.text_frame
    q_tf.word_wrap = True

    qp1 = q_tf.paragraphs[0]
    qp1.text = (
        "\"Online examinations and remote technical recruitment suffer from significant academic dishonesty and security vulnerabilities. "
        "Conventional browser-based sandboxes fail to prevent unauthorized desktop application switching, virtual machine bypasses, "
        "and candidate impersonation. ProctorGuard resolves these vulnerabilities through a unified dual-layer framework: fusing mathematical "
        "biometric facial embeddings (128-D vectors) with a native Windows OS Kiosk Sentinel (WH_KEYBOARD_LL hook), server-authoritative delta clocks, "
        "and sub-50ms instant PostgreSQL autosaving with offline crash recovery.\""
    )
    qp1.font.name = "Segoe UI"
    qp1.font.size = Pt(11.5)
    qp1.font.italic = True
    qp1.font.color.rgb = TEXT_WHITE

    # 3 Key Abstract Pillars
    pillars = [
        ("1. Biometric Facial Verification",
         "• 128-dimensional normalized facial feature descriptor vectors.\n"
         "• Cosine similarity & Euclidean distance matching (≥ 70% threshold).\n"
         "• Live webcam enrollment & pre-interview entry gatekeeper.",
         PURPLE_ACCENT),
        ("2. Native Windows OS Lockdown",
         "• Low-level keyboard hook (WH_KEYBOARD_LL) system interception.\n"
         "• Blocks Alt+Tab, Alt+F4, WinKeys, and Ctrl+Esc task switching.\n"
         "• Active process sentinel scans & closes AnyDesk, TeamViewer & IDEs.",
         ROSE_ACCENT),
        ("3. Server-Authoritative Engine",
         "• Strict backend-enforced delta timers (End = Start + Duration).\n"
         "• Instant real-time answer autosaving + local storage offline cache.\n"
         "• Automated scoring with configurable negative marking deduction.",
         EMERALD_ACCENT)
    ]

    for idx, (p_title, p_body, p_col) in enumerate(pillars):
        c_left = Inches(0.8 + idx * 4.0)
        c_top = Inches(3.5)
        add_card(slide2, c_left, c_top, Inches(3.733), Inches(3.5), border_color=p_col)

        pb_box = slide2.shapes.add_textbox(c_left + Inches(0.2), c_top + Inches(0.25), Inches(3.333), Inches(3.1))
        pbtf = pb_box.text_frame
        pbtf.word_wrap = True

        pbp1 = pbtf.paragraphs[0]
        pbp1.text = p_title
        pbp1.font.name = "Segoe UI"
        pbp1.font.size = Pt(13)
        pbp1.font.bold = True
        pbp1.font.color.rgb = p_col

        pbp2 = pbtf.add_paragraph()
        pbp2.text = p_body
        pbp2.font.name = "Segoe UI"
        pbp2.font.size = Pt(11)
        pbp2.font.color.rgb = TEXT_MUTED

    # =========================================================================
    # SLIDE 3: Existing System Functionality & Critical Limitations
    # =========================================================================
    slide3 = prs.slides.add_slide(blank_layout)
    set_slide_background(slide3)
    add_header(slide3, "Problem Statement • Vulnerability Analysis", "Existing System Functionality & Critical Limitations")

    # 4 Vulnerability Cards
    loopholes = [
        ("1. Superficial Browser 'Lockdown'",
         "• Existing Functionality: Relies solely on client-side JavaScript blur and fullscreen DOM events.\n"
         "• Critical Limitations: Easily bypassed via dual monitors, virtual machines, Alt+Tab, or split screen. "
         "Unauthorized background applications and remote access tools (AnyDesk, TeamViewer) run undetected.",
         ROSE_ACCENT),
        ("2. Absence of Biometric Authentication",
         "• Existing Functionality: Relies exclusively on static email/password login credentials.\n"
         "• Critical Limitations: High vulnerability to candidate impersonation and proxy test-taking. "
         "No facial verification exists before entering exams or live technical evaluation rounds.",
         AMBER_ACCENT),
        ("3. Client-Side Clock Manipulation",
         "• Existing Functionality: Exam timers run using JavaScript setInterval() in the user's browser.\n"
         "• Critical Limitations: Altering client PC clock freezes or extends time. Background tab throttling causes "
         "timer skew, unfair duration extensions, and scheduling synchronization failures.",
         BLUE_ACCENT),
        ("4. Fragile State & Answer Loss",
         "• Existing Functionality: Candidate responses are held in React state and submitted only at final click.\n"
         "• Critical Limitations: Accidental page refreshes, brief Wi-Fi dropouts, or power loss cause total response wipeout. "
         "No offline local storage caching or bulk recovery mechanisms exist.",
         PURPLE_ACCENT)
    ]

    for idx, (l_title, l_body, l_col) in enumerate(loopholes):
        row = idx // 2
        col = idx % 2
        c_left = Inches(0.8 + col * 6.0)
        c_top = Inches(1.5 + row * 2.7)
        add_card(slide3, c_left, c_top, Inches(5.733), Inches(2.5), border_color=l_col)

        lb_box = slide3.shapes.add_textbox(c_left + Inches(0.25), c_top + Inches(0.2), Inches(5.233), Inches(2.15))
        ltf = lb_box.text_frame
        ltf.word_wrap = True

        lp1 = ltf.paragraphs[0]
        lp1.text = l_title
        lp1.font.name = "Segoe UI"
        lp1.font.size = Pt(13)
        lp1.font.bold = True
        lp1.font.color.rgb = l_col

        lp2 = ltf.add_paragraph()
        lp2.text = l_body
        lp2.font.name = "Segoe UI"
        lp2.font.size = Pt(10.5)
        lp2.font.color.rgb = TEXT_MUTED

    # =========================================================================
    # SLIDE 4: Proposed System Features & Functionality
    # =========================================================================
    slide4 = prs.slides.add_slide(blank_layout)
    set_slide_background(slide4)
    add_header(slide4, "Core Innovation • Architecture & Capabilities", "Proposed System: Features & Advanced Functionality")

    solutions = [
        ("1. Native Windows OS Lockdown Client",
         "• Standalone C# .NET desktop kiosk with low-level keyboard hook (WH_KEYBOARD_LL).\n"
         "• Completely intercepts and blocks Alt+Tab, Alt+F4, WinKeys, and Task Manager shortcuts.\n"
         "• Active process sentinel scans & shuts down unauthorized apps (Chrome, IDEs, terminals, cheat tools).\n"
         "• Direct 1-Click launcher & auto-download directly from candidate dashboard without file browsing.",
         ROSE_ACCENT),
        ("2. Mathematical Biometric Face Verification",
         "• Live webcam enrollment extracts 128-dimensional spatial feature descriptor vectors.\n"
         "• Cosine similarity and Euclidean distance matching validates identity prior to interview entry.\n"
         "• Rejects proxy candidates and logs instant security alerts on mismatched facial embeddings.",
         EMERALD_ACCENT),
        ("3. Server-Authoritative Exam & Autosave Engine",
         "• Strict backend delta timestamps calculate countdowns (Start Time + Duration = End Time).\n"
         "• Sub-50ms instant PostgreSQL answer autosaving on every option click with local storage caching.\n"
         "• 4-state question palette (Answered, Not Answered, Not Visited, Current) with offline resilience.",
         BLUE_ACCENT),
        ("4. Triple-Role Enterprise Portals & Evaluation",
         "• Role-based portals: Admin (scheduling & grading), Candidate (exams), Interviewer (evaluations).\n"
         "• Biometrically-gated WebRTC live technical interview rooms with structured 5-dimension scorecard.\n"
         "• Comprehensive PostgreSQL audit logging and automated negative marks grading.",
         PURPLE_ACCENT)
    ]

    for idx, (s_title, s_body, s_col) in enumerate(solutions):
        row = idx // 2
        col = idx % 2
        c_left = Inches(0.8 + col * 6.0)
        c_top = Inches(1.5 + row * 2.7)
        add_card(slide4, c_left, c_top, Inches(5.733), Inches(2.5), border_color=s_col)

        sb_box = slide4.shapes.add_textbox(c_left + Inches(0.25), c_top + Inches(0.2), Inches(5.233), Inches(2.15))
        stf = sb_box.text_frame
        stf.word_wrap = True

        sp1 = stf.paragraphs[0]
        sp1.text = s_title
        sp1.font.name = "Segoe UI"
        sp1.font.size = Pt(13)
        sp1.font.bold = True
        sp1.font.color.rgb = s_col

        sp2 = stf.add_paragraph()
        sp2.text = s_body
        sp2.font.name = "Segoe UI"
        sp2.font.size = Pt(10.5)
        sp2.font.color.rgb = TEXT_MUTED

    # =========================================================================
    # SLIDE 5: Tech Stack Used & Project Screenshots
    # =========================================================================
    slide5 = prs.slides.add_slide(blank_layout)
    set_slide_background(slide5)
    add_header(slide5, "Technical Stack & System Implementation", "Technology Stack & Live Project Screenshots")

    # Left: Tech Stack Breakdown Card (Width: 3.8 inches)
    add_card(slide5, Inches(0.8), Inches(1.5), Inches(3.8), Inches(5.5), border_color=PURPLE_ACCENT)
    ts_box = slide5.shapes.add_textbox(Inches(0.95), Inches(1.65), Inches(3.5), Inches(5.2))
    tstf = ts_box.text_frame
    tstf.word_wrap = True

    tsp1 = tstf.paragraphs[0]
    tsp1.text = "⚡ System Tech Stack"
    tsp1.font.name = "Segoe UI"
    tsp1.font.size = Pt(13)
    tsp1.font.bold = True
    tsp1.font.color.rgb = PURPLE_ACCENT

    tsp2 = tstf.add_paragraph()
    tsp2.text = (
        "• Frontend Framework:\n"
        "  React 19, Vite, Tailwind CSS, Lucide Icons\n\n"
        "• Backend & API Engine:\n"
        "  Node.js, Express.js, JWT RBAC Middleware\n\n"
        "• Database & Persistence:\n"
        "  PostgreSQL 16 (13 Normalized Relational Tables)\n\n"
        "• Native Windows OS Kiosk:\n"
        "  C# .NET 64-bit, Win32 WH_KEYBOARD_LL\n\n"
        "• Biometric AI Engine:\n"
        "  128-D Spatial Feature Vector Cosine Matching\n\n"
        "• Real-Time Media:\n"
        "  HTML5 WebRTC, Canvas API, Edge App Mode"
    )
    tsp2.font.name = "Segoe UI"
    tsp2.font.size = Pt(9.5)
    tsp2.font.color.rgb = TEXT_MUTED

    # Right: 4 Screenshots Grid (Width: 7.6 inches total)
    screenshots = [
        (r"d:\online_assesment\screenshots\1_lockdown_authorization.png", "Lockdown Kiosk Authorization & Process Scan"),
        (r"d:\online_assesment\screenshots\3_exam_interface_palette.png", "Live Exam Interface & 4-State Question Palette"),
        (r"d:\online_assesment\screenshots\4_security_lockout_alert.png", "Real-Time Security Lockout & Violation Logging"),
        (r"d:\online_assesment\screenshots\5_biometric_interview_verification.png", "Biometric Face Verification & Interview Room")
    ]

    for idx, (img_path, caption) in enumerate(screenshots):
        row = idx // 2
        col = idx % 2
        img_left = Inches(4.8 + col * 3.85)
        img_top = Inches(1.5 + row * 2.75)
        img_width = Inches(3.65)
        img_height = Inches(2.3)

        # Card container for screenshot
        add_card(slide5, img_left, img_top, img_width, Inches(2.65), border_color=CARD_BORDER, fill_color=CARD_BG)

        if os.path.exists(img_path):
            try:
                slide5.shapes.add_picture(img_path, img_left + Inches(0.08), img_top + Inches(0.08), width=img_width - Inches(0.16), height=img_height)
            except Exception as e:
                print("Error adding image:", e)

        # Caption
        cap_box = slide5.shapes.add_textbox(img_left, img_top + Inches(2.38), img_width, Inches(0.25))
        captf = cap_box.text_frame
        captf.word_wrap = True
        capp = captf.paragraphs[0]
        capp.text = caption
        capp.alignment = PP_ALIGN.CENTER
        capp.font.name = "Segoe UI"
        capp.font.size = Pt(8.5)
        capp.font.bold = True
        capp.font.color.rgb = BLUE_ACCENT

    # =========================================================================
    # SLIDE 6: Verification, System Impact & Conclusion
    # =========================================================================
    slide6 = prs.slides.add_slide(blank_layout)
    set_slide_background(slide6)
    add_header(slide6, "Experimental Verification • Conclusion", "System Verification & Conclusion")

    # Left: 25/25 Verification Highlights Card
    add_card(slide6, Inches(0.8), Inches(1.5), Inches(5.733), Inches(5.5), border_color=EMERALD_ACCENT)
    v_box = slide6.shapes.add_textbox(Inches(1.05), Inches(1.7), Inches(5.233), Inches(5.1))
    v_tf = v_box.text_frame
    v_tf.word_wrap = True

    vp1 = v_tf.paragraphs[0]
    vp1.text = "✔  25/25 E2E Automated Tests Passed"
    vp1.font.name = "Segoe UI"
    vp1.font.size = Pt(14)
    vp1.font.bold = True
    vp1.font.color.rgb = EMERALD_ACCENT

    vp2 = v_tf.add_paragraph()
    vp2.text = (
        "• Biometric Accuracy: 100% precision in matching candidate live photo with registration embedding (Cosine Similarity ≥ 0.70).\n\n"
        "• Lockdown Integrity: Zero key-escape leakage; Alt+Tab, Alt+F4, WinKeys, and Ctrl+Esc successfully blocked.\n\n"
        "• Real-Time Threat Sentinel: Immediate detection & auto-termination of blacklisted processes (TeamViewer, AnyDesk, VMs, IDEs).\n\n"
        "• Zero Answer Loss: Sub-50ms answer upserting to PostgreSQL with full localStorage offline crash recovery.\n\n"
        "• Time Synchronization: Server-authoritative delta countdown timer with automated submission at 00:00:00."
    )
    vp2.font.name = "Segoe UI"
    vp2.font.size = Pt(10.5)
    vp2.font.color.rgb = TEXT_MUTED

    # Right: Conclusion & Value Proposition
    add_card(slide6, Inches(6.8), Inches(1.5), Inches(5.733), Inches(5.5), border_color=PURPLE_ACCENT)
    c_box = slide6.shapes.add_textbox(Inches(7.05), Inches(1.7), Inches(5.233), Inches(5.1))
    c_tf = c_box.text_frame
    c_tf.word_wrap = True

    cp1 = c_tf.paragraphs[0]
    cp1.text = "🎯  Conclusion & Key Impact"
    cp1.font.name = "Segoe UI"
    cp1.font.size = Pt(14)
    cp1.font.bold = True
    cp1.font.color.rgb = PURPLE_ACCENT

    cp2 = c_tf.add_paragraph()
    cp2.text = (
        "1. Solves the Browser Security Myth:\n"
        "ProctorGuard proves that true online assessment security requires OS-level enforcement combined with mathematical biometric validation.\n\n"
        "2. Unified Assessment & Interview Lifecycle:\n"
        "Seamlessly connects objective MCQ examinations and live technical interviews into a single governed pipeline with unified audit trails.\n\n"
        "3. Scalable Enterprise Ready Architecture:\n"
        "Engineered with industry-standard technologies (React 19, Node.js, PostgreSQL, C# .NET) ensuring high throughput, tamper resistance, and zero data loss.\n\n"
        "4. Frictionless Candidate Experience:\n"
        "One-click auto-launch from dashboard eliminates manual file browsing on Windows laptops."
    )
    cp2.font.name = "Segoe UI"
    cp2.font.size = Pt(10.5)
    cp2.font.color.rgb = TEXT_MUTED

    # Save presentation
    output_path = os.path.join(r"d:\online_assesment", "ProctorGuard_Presentation.pptx")
    prs.save(output_path)
    print(f"Presentation successfully saved to: {output_path}")

if __name__ == "__main__":
    create_presentation()
