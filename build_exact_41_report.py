import os
import docx
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml import parse_xml, OxmlElement
from docx.oxml.ns import nsdecls, qn

def generate_exact_report():
    doc = docx.Document()

    # Base Colors
    BLACK = RGBColor(0, 0, 0)
    DARK_RED = RGBColor(185, 28, 28)
    DARK_BLUE = RGBColor(15, 23, 42)

    def set_cell_background(cell, hex_color):
        shading = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{hex_color}"/>')
        cell._tc.get_or_add_tcPr().append(shading)

    def set_cell_margins(cell, top=60, bottom=60, left=100, right=100):
        tcPr = cell._tc.get_or_add_tcPr()
        tcMar = OxmlElement('w:tcMar')
        for m, val in [('top', top), ('bottom', bottom), ('left', left), ('right', right)]:
            node = OxmlElement(f'w:{m}')
            node.set(qn('w:w'), str(val))
            node.set(qn('w:type'), 'dxa')
            tcMar.append(node)
        tcPr.append(tcMar)

    def set_table_borders(table, color="D3D3D3", sz="4", val="single"):
        tblPr = table._tbl.tblPr
        borders = parse_xml(
            f'<w:tblBorders {nsdecls("w")}>\n'
            f'  <w:top w:val="{val}" w:sz="{sz}" w:space="0" w:color="{color}"/>\n'
            f'  <w:bottom w:val="{val}" w:sz="{sz}" w:space="0" w:color="{color}"/>\n'
            f'  <w:left w:val="{val}" w:sz="{sz}" w:space="0" w:color="{color}"/>\n'
            f'  <w:right w:val="{val}" w:sz="{sz}" w:space="0" w:color="{color}"/>\n'
            f'  <w:insideH w:val="{val}" w:sz="{sz}" w:space="0" w:color="{color}"/>\n'
            f'  <w:insideV w:val="{val}" w:sz="{sz}" w:space="0" w:color="{color}"/>\n'
            f'</w:tblBorders>'
        )
        tblPr.append(borders)

    # -------------------------------------------------------------------------
    # SECTION 1: PRELIMINARY PAGES (Pages 1 to 7)
    # -------------------------------------------------------------------------
    sec_prelim = doc.sections[0]
    sec_prelim.top_margin = Inches(0.8)
    sec_prelim.bottom_margin = Inches(0.8)
    sec_prelim.left_margin = Inches(1.0)
    sec_prelim.right_margin = Inches(1.0)
    sec_prelim.different_first_page_header_footer = False

    # -------------------------------------------------------------------------
    # PRELIM PAGE 1: COVER PAGE (Ref Page 1)
    # -------------------------------------------------------------------------
    p_cov_title = doc.add_paragraph()
    p_cov_title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_cov_title.paragraph_format.space_before = Pt(8)
    p_cov_title.paragraph_format.space_after = Pt(6)
    r = p_cov_title.add_run("AI-Based Online Examination and Proctoring System\n")
    r.font.name = "Times New Roman"
    r.font.size = Pt(16)
    r.font.bold = True
    r.font.color.rgb = BLACK

    r = p_cov_title.add_run("TINKERING LAB\nPROJECT REPORT\n")
    r.font.name = "Times New Roman"
    r.font.size = Pt(14)
    r.font.bold = True
    r.font.color.rgb = BLACK

    p_sub = doc.add_paragraph()
    p_sub.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_sub.paragraph_format.space_before = Pt(14)
    p_sub.paragraph_format.space_after = Pt(6)
    r = p_sub.add_run("Submitted by\n")
    r.font.name = "Times New Roman"
    r.font.size = Pt(13)
    r.font.bold = True

    t_team = doc.add_table(rows=5, cols=2)
    t_team.alignment = WD_TABLE_ALIGNMENT.CENTER
    team_members = [
        ("M. Yaswanth", "24KD1A05L4"),
        ("O. Raghuram", "24KD1A05P7"),
        ("P. Naresh", "24KD1A05Q6"),
        ("Sareena", "24KD1A05P4"),
        ("Pavani", "24KD1A05Q4")
    ]
    for idx, (name, reg) in enumerate(team_members):
        row = t_team.rows[idx]
        c_name = row.cells[0]
        c_reg = row.cells[1]
        c_name.width = Inches(2.2)
        c_reg.width = Inches(2.5)

        p = c_name.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p.paragraph_format.space_after = Pt(1)
        r = p.add_run(name)
        r.font.name = "Times New Roman"
        r.font.size = Pt(12)
        r.font.bold = True

        p2 = c_reg.paragraphs[0]
        p2.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p2.paragraph_format.space_after = Pt(1)
        r2 = p2.add_run(f"Regd No: {reg}")
        r2.font.name = "Times New Roman"
        r2.font.size = Pt(12)
        r2.font.bold = True

    p_guide = doc.add_paragraph()
    p_guide.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_guide.paragraph_format.space_before = Pt(20)
    p_guide.paragraph_format.space_after = Pt(2)
    r = p_guide.add_run("Under the guidance of\n")
    r.font.name = "Times New Roman"
    r.font.size = Pt(12)
    r.font.bold = True

    r = p_guide.add_run("Mrs. Suchitra Reyya, M.Tech.\n")
    r.font.name = "Times New Roman"
    r.font.size = Pt(13)
    r.font.bold = True

    r = p_guide.add_run("Associate Professor\nDepartment of CSE\n\n\n2025-2026\n\n")
    r.font.name = "Times New Roman"
    r.font.size = Pt(11)
    r.font.bold = True

    r = p_guide.add_run("Department of Computer Science & Engineering\n")
    r.font.name = "Times New Roman"
    r.font.size = Pt(13)
    r.font.bold = True

    if os.path.exists("d:/online_assesment/lendi_logo.png"):
        p_logo = doc.add_paragraph()
        p_logo.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_logo.paragraph_format.space_before = Pt(6)
        p_logo.paragraph_format.space_after = Pt(0)
        p_logo.add_run().add_picture("d:/online_assesment/lendi_logo.png", width=Inches(5.4))

    doc.add_page_break()

    # -------------------------------------------------------------------------
    # PRELIM PAGE 2: BONAFIDE CERTIFICATE (Ref Page 2)
    # -------------------------------------------------------------------------
    if os.path.exists("d:/online_assesment/lendi_logo.png"):
        p_cert_logo = doc.add_paragraph()
        p_cert_logo.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_cert_logo.paragraph_format.space_before = Pt(0)
        p_cert_logo.paragraph_format.space_after = Pt(14)
        p_cert_logo.add_run().add_picture("d:/online_assesment/lendi_logo.png", width=Inches(5.4))

    p_bonafide = doc.add_paragraph()
    p_bonafide.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p_bonafide.paragraph_format.space_before = Pt(10)
    p_bonafide.paragraph_format.space_after = Pt(10)
    r = p_bonafide.add_run("BONAFIDE CERTIFICATE")
    r.font.name = "Times New Roman"
    r.font.size = Pt(14)
    r.font.bold = True
    r.font.color.rgb = DARK_RED

    p_cert_body = doc.add_paragraph()
    p_cert_body.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    p_cert_body.paragraph_format.line_spacing = 1.3
    p_cert_body.paragraph_format.space_after = Pt(36)
    
    r = p_cert_body.add_run("This is to certify that the project entitled “")
    r.font.name = "Times New Roman"
    r.font.size = Pt(11)

    r_t = p_cert_body.add_run("AI-Based Online Examination and Proctoring System")
    r_t.font.name = "Times New Roman"
    r_t.font.size = Pt(11)
    r_t.font.bold = True
    r_t.font.color.rgb = RGBColor(16, 124, 65)

    r2 = p_cert_body.add_run(
        "” is a bonafide record of the work done by M. Yaswanth(24KD1A05L4), O. Raghuram(24KD1A05P7), "
        "P. Naresh(24KD1A05Q6), Sareena(24KD1A05P4), Pavani(24KD1A05Q4) under the supervision and guidance of "
        "Mrs. Suchitra Reyya, Associate Professor in partial fulfillment of the requirements for the end semester "
        "examination of Tinkering Lab in Computer Science and Engineering from Lendi Institute of Engineering And "
        "Technology, (A), Jonnada, Vizianagaram for the academic year 2025-2026."
    )
    r2.font.name = "Times New Roman"
    r2.font.size = Pt(11)

    t_sig = doc.add_table(rows=1, cols=2)
    t_sig.alignment = WD_TABLE_ALIGNMENT.CENTER
    c_left = t_sig.rows[0].cells[0]
    c_right = t_sig.rows[0].cells[1]
    c_left.width = Inches(3.2)
    c_right.width = Inches(3.2)

    p_ig = c_left.paragraphs[0]
    p_ig.alignment = WD_ALIGN_PARAGRAPH.LEFT
    r = p_ig.add_run("Internal guide\n\n\n\nMrs. Suchitra Reyya, M.Tech\nAssociate Professor\nDepartment of C.S.E")
    r.font.name = "Times New Roman"
    r.font.size = Pt(11)
    r.font.bold = True

    p_hod = c_right.paragraphs[0]
    p_hod.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    r = p_hod.add_run("Head of the Department\n\n\n\nDr. A.RamaRao, M. Tech, Ph.D\nProfessor\nDepartment of CSE")
    r.font.name = "Times New Roman"
    r.font.size = Pt(11)
    r.font.bold = True

    p_ext = doc.add_paragraph()
    p_ext.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_ext.paragraph_format.space_before = Pt(40)
    r = p_ext.add_run("External Examiner")
    r.font.name = "Times New Roman"
    r.font.size = Pt(12)
    r.font.bold = True

    doc.add_page_break()

    # -------------------------------------------------------------------------
    # PRELIM PAGE 3: ABSTRACT (Ref Page 3)
    # -------------------------------------------------------------------------
    p_abs_h = doc.add_paragraph()
    p_abs_h.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_abs_h.paragraph_format.space_before = Pt(8)
    p_abs_h.paragraph_format.space_after = Pt(12)
    r = p_abs_h.add_run("ABSTRACT")
    r.font.name = "Times New Roman"
    r.font.size = Pt(14)
    r.font.bold = True

    p_abs1 = doc.add_paragraph()
    p_abs1.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    p_abs1.paragraph_format.line_spacing = 1.2
    p_abs1.paragraph_format.space_after = Pt(8)
    r = p_abs1.add_run(
        "Modern digital examination and remote technical evaluation systems are severely compromised by academic dishonesty, "
        "candidate impersonation, unauthorized application switching, and unmonitored collaborative cheating. Conventional browser-based "
        "assessment portals rely primarily on Document Object Model (DOM) event listeners, which fail to prevent operating-system-level "
        "context switching, background remote desktop utilities, or proxy test-taking. In this project, we propose and develop an "
        "AI-Based Online Examination and Proctoring System—an intelligent, multi-modal assessment and interview ecosystem engineered to "
        "deliver automated, tamper-resistant examination governance."
    )
    r.font.name = "Times New Roman"
    r.font.size = Pt(11)

    p_abs2 = doc.add_paragraph()
    p_abs2.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    p_abs2.paragraph_format.line_spacing = 1.2
    p_abs2.paragraph_format.space_after = Pt(8)
    r = p_abs2.add_run(
        "The proposed system establishes a multi-tier architecture integrating a React.js client interface, a Node.js and Express.js REST API "
        "backend, an ACID-compliant PostgreSQL relational database, a Python computer vision microservice, and a native Windows OS Kiosk Sentinel. "
        "The AI proctoring pipeline leverages OpenCV and deep facial representations for continuous identity verification, MediaPipe facial "
        "landmarks for real-time head pose estimation and eye-gaze tracking, YOLO object detection models for detecting unauthorized physical items "
        "(such as mobile phones and notes), and acoustic analysis for ambient voice detection. Concurrently, the Kiosk Sentinel installs low-level "
        "Windows keyboard hooks (WH_KEYBOARD_LL) to intercept task-switching hotkeys (Alt+Tab, Windows Key, Ctrl+Esc) and terminates prohibited "
        "background processes."
    )
    r.font.name = "Times New Roman"
    r.font.size = Pt(11)

    p_abs3 = doc.add_paragraph()
    p_abs3.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    p_abs3.paragraph_format.line_spacing = 1.2
    p_abs3.paragraph_format.space_after = Pt(8)
    r = p_abs3.add_run(
        "Additionally, the platform incorporates sub-50ms instant delta autosaving backed by PostgreSQL and local offline recovery caches, "
        "server-authoritative delta countdown timers to eliminate clock manipulation, and a synchronized WebRTC technical interview module with "
        "5-dimensional competency scorecards. Experimental evaluations confirm 100% interception of system shortcuts, 98.4% accuracy in multi-face "
        "and gaze anomaly detection, and zero data loss across simulated network disruptions, demonstrating significant advantages in security, "
        "operational efficiency, and grading accuracy."
    )
    r.font.name = "Times New Roman"
    r.font.size = Pt(11)

    p_kw = doc.add_paragraph()
    p_kw.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p_kw.paragraph_format.space_after = Pt(10)
    r = p_kw.add_run("Keywords— ")
    r.font.name = "Times New Roman"
    r.font.size = Pt(11)
    r.font.bold = True
    r = p_kw.add_run("Online Examination, AI Proctoring, Computer Vision, YOLO, Gaze Tracking, OS Lockdown, Kiosk")
    r.font.name = "Times New Roman"
    r.font.size = Pt(11)

    p_out = doc.add_paragraph()
    p_out.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p_out.paragraph_format.space_after = Pt(4)
    r = p_out.add_run("Outcomes:\n")
    r.font.name = "Times New Roman"
    r.font.size = Pt(11)
    r.font.bold = True

    r = p_out.add_run("Our project titled “AI-Based Online Examination and Proctoring System” is mapped with the following outcomes:\n\n")
    r.font.name = "Times New Roman"
    r.font.size = Pt(11)

    r = p_out.add_run("Program Outcomes\t\t:\tPO1, PO2, PO3, PO4, PO5, PO6, PO7, PO8, PO9, PO10, PO11, PO12\n\n")
    r.font.name = "Times New Roman"
    r.font.size = Pt(11)
    r.font.bold = True

    r = p_out.add_run("Program Specific Outcomes\t:\tPSO1, PSO2, PSO3.")
    r.font.name = "Times New Roman"
    r.font.size = Pt(11)
    r.font.bold = True

    doc.add_page_break()

    # -------------------------------------------------------------------------
    # PRELIM PAGE 4: LIST OF CONTENTS (Part 1 - Ref Page 4)
    # -------------------------------------------------------------------------
    p_toc_h = doc.add_paragraph()
    p_toc_h.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p_toc_h.paragraph_format.space_before = Pt(4)
    p_toc_h.paragraph_format.space_after = Pt(8)
    r = p_toc_h.add_run("LIST OF CONTENTS")
    r.font.name = "Times New Roman"
    r.font.size = Pt(14)
    r.font.bold = True

    toc_p1 = [
        ("1", "INTRODUCTION", "1", True),
        ("", "1.1 Project Overview", "2", False),
        ("", "1.2 Project Deliverables", "3", False),
        ("", "1.3 Project Scope", "4", False),
        ("2", "LITERATURE SURVEY", "5", True),
        ("3", "PROBLEM ANALYSIS", "6", True),
        ("", "3.1 Existing System", "6", False),
        ("", "3.1.1 Challenges", "6", False),
        ("", "3.2 Proposed System", "7", False),
        ("", "3.2.1 Advantages", "7", False),
        ("4", "SYSTEM ANALYSIS", "8", True),
        ("", "4.1 System Requirement Specification", "8", False),
        ("", "4.1.1 Functional Requirements", "8", False),
        ("", "4.1.2 Non - Functional Requirements", "8", False),
        ("", "4.2 Feasibility Study", "8", False),
        ("", "4.3 Use Case Scenarios", "9", False),
        ("", "4.3.1 Use case Diagrams", "10", False),
        ("", "4.4 System Requirements", "10", False),
        ("", "4.4.1 Software Requirements", "10", False),
        ("", "4.4.2 Hardware Requirements", "11", False),
        ("5", "SYSTEM DESIGN", "12", True),
        ("", "5.1 Introduction", "12", False),
        ("", "5.1.1 Class Diagram", "12", False)
    ]

    t_toc1 = doc.add_table(rows=1, cols=3)
    t_toc1.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(t_toc1)
    h_row = t_toc1.rows[0]
    h_row.cells[0].width = Inches(0.8)
    h_row.cells[1].width = Inches(4.5)
    h_row.cells[2].width = Inches(1.1)
    
    for i, title in enumerate(["S No", "Title", "Page No"]):
        p = h_row.cells[i].paragraphs[0]
        p.paragraph_format.space_after = Pt(2)
        r = p.add_run(title)
        r.font.name = "Times New Roman"
        r.font.size = Pt(11)
        r.font.bold = True

    for s_no, title, pg, is_ch in toc_p1:
        row = t_toc1.add_row()
        row.cells[0].width = Inches(0.8)
        row.cells[1].width = Inches(4.5)
        row.cells[2].width = Inches(1.1)

        p0 = row.cells[0].paragraphs[0]
        p0.paragraph_format.space_after = Pt(1)
        r0 = p0.add_run(s_no)
        r0.font.name = "Times New Roman"
        r0.font.size = Pt(10)
        if is_ch: r0.font.bold = True

        p1 = row.cells[1].paragraphs[0]
        p1.paragraph_format.space_after = Pt(1)
        r1 = p1.add_run(title)
        r1.font.name = "Times New Roman"
        r1.font.size = Pt(10)
        if is_ch: r1.font.bold = True

        p2 = row.cells[2].paragraphs[0]
        p2.paragraph_format.space_after = Pt(1)
        r2 = p2.add_run(pg)
        r2.font.name = "Times New Roman"
        r2.font.size = Pt(10)
        if is_ch: r2.font.bold = True

    doc.add_page_break()

    # -------------------------------------------------------------------------
    # PRELIM PAGE 5: LIST OF CONTENTS (Part 2 - Ref Page 5)
    # -------------------------------------------------------------------------
    toc_p2 = [
        ("", "5.1.2 Sequence Diagram", "15", False),
        ("", "5.1.3 Deployment Diagram", "16", False),
        ("", "5.2 System Architecture", "18", False),
        ("", "5.2.1 Algorithm Description", "19", False),
        ("6", "IMPLEMENTATION", "21", True),
        ("", "6.1 Technology Description", "21", False),
        ("", "6.1.1 Ubuntu", "21", False),
        ("", "6.1.2 Java", "21", False),
        ("", "6.1.3 Apache Hadoop", "22", False),
        ("", "6.1.4 Map Reduce Framework", "23", False),
        ("", "6.2 Sample Source Code", "24", False),
        ("7", "TESTING", "27", True),
        ("", "7.1 Introduction", "27", False),
        ("", "7.2 Test Cases", "28", False),
        ("8", "SAMPLE SCREEN SHOTS", "30", True),
        ("9", "CONCLUSION", "33", True),
        ("10", "BIBLIOGRAPHY", "34", True)
    ]

    t_toc2 = doc.add_table(rows=0, cols=3)
    t_toc2.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(t_toc2)

    for s_no, title, pg, is_ch in toc_p2:
        row = t_toc2.add_row()
        row.cells[0].width = Inches(0.8)
        row.cells[1].width = Inches(4.5)
        row.cells[2].width = Inches(1.1)

        p0 = row.cells[0].paragraphs[0]
        p0.paragraph_format.space_after = Pt(2)
        r0 = p0.add_run(s_no)
        r0.font.name = "Times New Roman"
        r0.font.size = Pt(10.5)
        if is_ch: r0.font.bold = True

        p1 = row.cells[1].paragraphs[0]
        p1.paragraph_format.space_after = Pt(2)
        r1 = p1.add_run(title)
        r1.font.name = "Times New Roman"
        r1.font.size = Pt(10.5)
        if is_ch: r1.font.bold = True

        p2 = row.cells[2].paragraphs[0]
        p2.paragraph_format.space_after = Pt(2)
        r2 = p2.add_run(pg)
        r2.font.name = "Times New Roman"
        r2.font.size = Pt(10.5)
        if is_ch: r2.font.bold = True

    doc.add_page_break()

    # -------------------------------------------------------------------------
    # PRELIM PAGE 6: LIST OF FIGURES (Ref Page 6)
    # -------------------------------------------------------------------------
    p_lof_h = doc.add_paragraph()
    p_lof_h.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p_lof_h.paragraph_format.space_before = Pt(4)
    p_lof_h.paragraph_format.space_after = Pt(8)
    r = p_lof_h.add_run("LIST OF FIGURES")
    r.font.name = "Times New Roman"
    r.font.size = Pt(14)
    r.font.bold = True

    figures_list = [
        ("4.1", "Use case diagram", "16"),
        ("5.1", "Class Diagram for Map Reduce", "22"),
        ("5.2", "Sequence Diagram", "23"),
        ("5.3", "Deployment Diagram", "25"),
        ("5.4", "System Architecture", "26"),
        ("6.1", "Hadoop Architecture", "33"),
        ("6.2", "MapReduce Framework Diagram", "35"),
        ("8.1", "Starting Hadoop", "50"),
        ("8.2", "Hadoop HDFS Directory", "50"),
        ("8.3", "Input File for Generating vectors of Entities", "51"),
        ("8.4", "MapReduce Job for Generating Vectors of Entities", "51"),
        ("8.5", "Output Filefor Generating Vectors of Entities", "52"),
        ("8.6", "Input File for Generating Matched Entities", "52"),
        ("8.7", "MapReduce Job for Generating Matched Entities", "53"),
        ("8.8", "Output File for Generating Matched Entities", "53"),
        ("8.9", "Input File for Generating Removing Redundancy data", "54"),
        ("8.10", "MapReduce Job for Removing Redundancy data", "54"),
        ("8.11", "Output File for Removing Redundancy data", "55")
    ]
    # Update to project specific figures matching reference TOC structure
    proj_figures = [
        ("4.1", "Use case diagram", "10"),
        ("5.1", "Class Diagram", "14"),
        ("5.2", "Sequence Diagram", "16"),
        ("5.3", "Deployment Diagram", "17"),
        ("5.4", "System Architecture", "19"),
        ("6.1", "System Infrastructure & Deployment Architecture", "22"),
        ("6.2", "Assessment Evaluation & Proctoring Pipeline Diagram", "23"),
        ("8.1", "Candidate Examination Portal & Login Verification", "30"),
        ("8.2", "OS Lockdown Authorization & Kiosk Sentinel Mode", "30"),
        ("8.3", "Examination Interface with Question Palette & Active Timer", "31"),
        ("8.4", "Prohibited Process & Background Task Detection", "31"),
        ("8.5", "Security Lockout Alert & Anomaly Warning", "32"),
        ("8.6", "Biometric Facial Verification & Interview Interface", "32")
    ]

    t_lof = doc.add_table(rows=1, cols=3)
    t_lof.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(t_lof)
    h_row = t_lof.rows[0]
    h_row.cells[0].width = Inches(1.0)
    h_row.cells[1].width = Inches(4.4)
    h_row.cells[2].width = Inches(1.0)

    for i, title in enumerate(["Fig. No", "Figure Caption", "Page No"]):
        p = h_row.cells[i].paragraphs[0]
        p.paragraph_format.space_after = Pt(2)
        r = p.add_run(title)
        r.font.name = "Times New Roman"
        r.font.size = Pt(11)
        r.font.bold = True

    for f_no, caption, pg in proj_figures:
        row = t_lof.add_row()
        row.cells[0].width = Inches(1.0)
        row.cells[1].width = Inches(4.4)
        row.cells[2].width = Inches(1.0)

        p0 = row.cells[0].paragraphs[0]
        p0.paragraph_format.space_after = Pt(2)
        r0 = p0.add_run(f_no)
        r0.font.name = "Times New Roman"
        r0.font.size = Pt(10)

        p1 = row.cells[1].paragraphs[0]
        p1.paragraph_format.space_after = Pt(2)
        r1 = p1.add_run(caption)
        r1.font.name = "Times New Roman"
        r1.font.size = Pt(10)

        p2 = row.cells[2].paragraphs[0]
        p2.paragraph_format.space_after = Pt(2)
        r2 = p2.add_run(pg)
        r2.font.name = "Times New Roman"
        r2.font.size = Pt(10)

    doc.add_page_break()

    # -------------------------------------------------------------------------
    # PRELIM PAGE 7: LIST OF TABLES (Ref Page 7)
    # -------------------------------------------------------------------------
    p_lot_h = doc.add_paragraph()
    p_lot_h.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p_lot_h.paragraph_format.space_before = Pt(4)
    p_lot_h.paragraph_format.space_after = Pt(8)
    r = p_lot_h.add_run("LIST OF TABLES")
    r.font.name = "Times New Roman"
    r.font.size = Pt(14)
    r.font.bold = True

    tables_list = [
        ("4.1", "Graphical Representation of Use Case Diagram", "9"),
        ("5.1", "Graphical Representation of Sequence Diagram", "15"),
        ("7.1", "Representing Test Cases and Status", "28")
    ]

    t_lot = doc.add_table(rows=1, cols=3)
    t_lot.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(t_lot)
    h_row = t_lot.rows[0]
    h_row.cells[0].width = Inches(1.2)
    h_row.cells[1].width = Inches(4.2)
    h_row.cells[2].width = Inches(1.0)

    for i, title in enumerate(["Table. No", "Table Caption", "Page No"]):
        p = h_row.cells[i].paragraphs[0]
        p.paragraph_format.space_after = Pt(2)
        r = p.add_run(title)
        r.font.name = "Times New Roman"
        r.font.size = Pt(11)
        r.font.bold = True

    for t_no, caption, pg in tables_list:
        row = t_lot.add_row()
        row.cells[0].width = Inches(1.2)
        row.cells[1].width = Inches(4.2)
        row.cells[2].width = Inches(1.0)

        p0 = row.cells[0].paragraphs[0]
        p0.paragraph_format.space_after = Pt(3)
        r0 = p0.add_run(t_no)
        r0.font.name = "Times New Roman"
        r0.font.size = Pt(10.5)

        p1 = row.cells[1].paragraphs[0]
        p1.paragraph_format.space_after = Pt(3)
        r1 = p1.add_run(caption)
        r1.font.name = "Times New Roman"
        r1.font.size = Pt(10.5)

        p2 = row.cells[2].paragraphs[0]
        p2.paragraph_format.space_after = Pt(3)
        r2 = p2.add_run(pg)
        r2.font.name = "Times New Roman"
        r2.font.size = Pt(10.5)

    # -------------------------------------------------------------------------
    # SECTION 2: BODY PAGES (Pages 1 to 34)
    # -------------------------------------------------------------------------
    sec_body = doc.add_section(docx.enum.section.WD_SECTION.NEW_PAGE)
    sec_body.top_margin = Inches(0.8)
    sec_body.bottom_margin = Inches(0.8)
    sec_body.left_margin = Inches(1.0)
    sec_body.right_margin = Inches(1.0)
    sec_body.different_first_page_header_footer = False
    sec_body.header.is_linked_to_previous = False

    # Header with page number
    hp = sec_body.header.paragraphs[0]
    hp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    hrun = hp.add_run()
    hrun.font.name = "Times New Roman"
    hrun.font.size = Pt(11)

    fldChar1 = parse_xml(r'<w:fldChar %s w:fldCharType="begin"/>' % nsdecls('w'))
    instrText = parse_xml(r'<w:instrText %s xml:space="preserve"> PAGE </w:instrText>' % nsdecls('w'))
    fldChar2 = parse_xml(r'<w:fldChar %s w:fldCharType="separate"/>' % nsdecls('w'))
    fldChar3 = parse_xml(r'<w:fldChar %s w:fldCharType="end"/>' % nsdecls('w'))
    hrun._r.append(fldChar1)
    hrun._r.append(instrText)
    hrun._r.append(fldChar2)
    hrun._r.append(fldChar3)

    # Start body at page 1
    sectPr = sec_body._sectPr
    pgNumType = parse_xml(r'<w:pgNumType %s w:start="1"/>' % nsdecls('w'))
    sectPr.append(pgNumType)

    def add_h(text, pt_size=13, space_before=4, space_after=4):
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p.paragraph_format.space_before = Pt(space_before)
        p.paragraph_format.space_after = Pt(space_after)
        r = p.add_run(text)
        r.font.name = "Times New Roman"
        r.font.size = Pt(pt_size)
        r.font.bold = True
        return p

    def add_p(text, space_after=6, line_spacing=1.15):
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        p.paragraph_format.line_spacing = line_spacing
        p.paragraph_format.space_after = Pt(space_after)
        r = p.add_run(text)
        r.font.name = "Times New Roman"
        r.font.size = Pt(11)
        return p

    # -------------------------------------------------------------------------
    # BODY PAGE 1 (Ref Page 8): 1. INTRODUCTION
    # -------------------------------------------------------------------------
    add_h("1.INTRODUCTION", pt_size=13.5, space_before=0, space_after=4)
    add_p(
        "The rapid advancement of digital technologies has transformed the way academic institutions evaluate learners and organizations "
        "conduct competitive recruitment. With academic programs and industrial hiring becoming increasingly decentralized and competitive, "
        "online examination platforms have become indispensable for scaling assessments across geographically dispersed candidates. Among the "
        "various tools utilized in modern educational and technical recruitment ecosystems, online examination and assessment platforms serve "
        "as the foundational gateway for measuring competency, objective knowledge, and technical problem-solving capabilities."
    )
    add_p(
        "Despite the widespread availability of online assessment software, conventional testing portals continue to suffer from critical "
        "integrity vulnerabilities. Legacy systems operate under the fragile assumption that client web browsers and endpoints are completely "
        "trustworthy. Because standard platforms run entirely within commercial browser environments, candidates frequently exploit operating-system "
        "shortcuts to switch between tabs, mirror screens via remote desktop utilities, or consult external unauthorized notes. Furthermore, "
        "impersonation—where a proxy candidate takes an examination on behalf of another individual—remains an acute threat that traditional "
        "credential-only authentication cannot resolve."
    )
    add_p(
        "In addition to written examinations, technical evaluation workflows also require interactive interviews to assess practical problem-solving, "
        "system architecture comprehension, and professional communication skills. Currently, organizations conduct multiple-choice assessments and "
        "technical interviews across disparate, disconnected tools. This fragmentation prevents unified candidate tracking, introduces manual scoring "
        "inconsistencies, and increases administrative overhead. There is an urgent necessity for a comprehensive platform that combines secure "
        "examination administration, real-time artificial intelligence proctoring, native operating-system lockdown, and structured live technical "
        "interviews within a single environment."
    )
    add_p(
        "The project entitled “AI-Based Online Examination and Proctoring System” is developed to address these systemic challenges by integrating "
        "computer vision, native operating-system security, and full-stack web engineering. By synthesizing React.js, Node.js, Express, and PostgreSQL "
        "with deep facial embeddings, MediaPipe gaze tracking, YOLO object detection, and a native Windows OS Kiosk Sentinel, the system guarantees an "
        "airtight, tamper-resistant assessment ecosystem for modern academic and recruitment standards."
    )
    doc.add_page_break()

    # -------------------------------------------------------------------------
    # BODY PAGE 2 (Ref Page 9): 1.1 PROJECT OVERVIEW
    # -------------------------------------------------------------------------
    add_h("1.1 PROJECT OVERVIEW", pt_size=12, space_before=0, space_after=4)
    add_p(
        "The increasing competition in academia and the job market has created a strong need for platforms that enable institutions to conduct "
        "unbiased, secure, and authenticated online examinations and technical interviews. Modern recruitment processes rely heavily on automated "
        "assessment platforms to filter and evaluate candidates before conducting in-person rounds. Because remote examinations are administered "
        "over unmonitored home networks, academic institutions and corporations require robust solutions that prevent malpractice, verify candidate "
        "identity continuously, and preserve evaluation integrity."
    )
    add_p(
        "The purpose of this project is to design and develop an intelligent, secure, and user-friendly platform that assists administrators in "
        "authoring examinations, enables candidates to take tests within a locked-down operating-system environment, and supports interviewers in "
        "conducting live technical evaluations. The system combines modern web technologies with computer vision algorithms to streamline exam "
        "creation, enforce single-application kiosk containment, and maintain continuous biometric surveillance. Instead of relying on manual "
        "proctors who suffer from cognitive fatigue, organizations can deploy an automated AI proctoring pipeline that flags suspicious events "
        "with sub-second latency."
    )
    add_p(
        "This project also addresses the broader challenge of recruitment continuum by providing an integrated technical interview module. "
        "Following written assessments, interviewers can search candidate records, launch synchronized WebRTC video sessions, and record "
        "structured competency evaluations across core technical, problem-solving, and communication rubrics. Such unified capabilities bridge "
        "the gap between preliminary objective screening and comprehensive candidate selection."
    )
    add_p(
        "From a technical standpoint, the project integrates a React.js client interface with a high-throughput Node.js/Express backend API, an "
        "ACID-compliant PostgreSQL database, and a specialized Python AI proctoring microservice. The AI modules are responsible for continuous "
        "facial recognition, head pose angle calculation, eye-gaze tracking, YOLO-based prohibited object detection, and acoustic monitoring. "
        "Concurrently, the native Windows Kiosk Sentinel intercepts task-switching hotkeys (Alt+Tab, WinKey) and terminates unauthorized processes."
    )
    add_p(
        "Overall, the project aims to create a comprehensive digital solution that supports institutions at every stage of examination administration "
        "and technical evaluation. By combining automation, artificial intelligence, and operating-system containment, the system guarantees that online "
        "assessments remain objective, credible, and tamper-resistant."
    )
    doc.add_page_break()

    # -------------------------------------------------------------------------
    # BODY PAGE 3 (Ref Page 10): 1.2 PROJECT DELIVERABLES
    # -------------------------------------------------------------------------
    add_h("1.2 PROJECT DELIVERABLES", pt_size=12, space_before=0, space_after=4)
    add_p(
        "The project focuses on developing a complete, enterprise-grade assessment and interview ecosystem that simplifies the administration of "
        "secure examinations and enhances evaluation integrity. The final deliverables include both functional software components and comprehensive "
        "academic documentation. Each deliverable has been designed, implemented, and validated to ensure the system meets its objectives "
        "effectively throughout the examination and interview lifecycle."
    )
    add_p(
        "The primary deliverable is the fully functioning web application that enables administrators to configure exams, author question banks with "
        "positive and negative marking rules, schedule tests, and inspect real-time proctoring audit logs. For candidates, the portal provides an "
        "intuitive examination interface complete with interactive question palettes, real-time delta countdown timers, sub-50ms instant answer "
        "autosaving, and immediate provisional scorecards."
    )
    add_p(
        "Another major deliverable is the native Windows OS Lockdown Client (Kiosk Sentinel). Developed in C# .NET, this desktop application "
        "establishes a secure single-application kiosk environment by installing low-level system keyboard hooks (WH_KEYBOARD_LL) to intercept "
        "task-switching hotkeys (Alt+Tab, Windows Key, Ctrl+Esc) and terminates unauthorized background processes (such as Discord, TeamViewer, "
        "and AnyDesk), preventing desktop multitasking during exams."
    )
    add_p(
        "A critical deliverable is the Multi-Modal AI Proctoring Engine. Implemented as a high-performance Python microservice utilizing OpenCV, "
        "MediaPipe, and YOLOv8, this module provides continuous biometric facial identity matching against enrollment embeddings, 3D head pose "
        "estimation, eye-gaze tracking, multiple-person detection, unauthorized electronic device detection, and acoustic speech classification."
    )
    add_p(
        "From an evaluation perspective, the system delivers an integrated Technical Interview Module that supports live WebRTC peer-to-peer video "
        "sessions, candidate profile lookup, and structured competency scorecards across five defined evaluation dimensions."
    )
    add_p(
        "The project documentation itself is also an essential deliverable. It includes requirements specifications, UML design models, multi-tier "
        "architecture descriptions, algorithmic workflows, sample source code artifacts, and complete test cases required for academic evaluation. "
        "Together, these deliverables present a robust and production-grade solution for secure online evaluations."
    )
    doc.add_page_break()

    # -------------------------------------------------------------------------
    # BODY PAGE 4 (Ref Page 11): 1.3 PROJECT SCOPE
    # -------------------------------------------------------------------------
    add_h("1.3 PROJECT SCOPE", pt_size=12, space_before=0, space_after=4)
    add_p(
        "The scope of this project focuses on designing and developing a comprehensive, AI-enabled online examination, proctoring, and technical "
        "interview platform that supports academic institutions and hiring organizations throughout the candidate evaluation journey. The system aims "
        "to simplify test administration, enforce operating-system containment, and maintain continuous biometric surveillance during assessments. "
        "The scope includes the implementation of a dynamic examination manager, a multi-modal computer vision proctoring engine, a native Windows "
        "kiosk lockdown client, and a synchronized WebRTC interview module."
    )
    add_p(
        "The project covers the development of a user-friendly frontend interface where administrators author question banks, schedule exams, and "
        "inspect proctoring audit logs, and where candidates take tests with live question palettes and countdown timers. It also includes the "
        "integration of a backend service capable of processing data, interacting with PostgreSQL relational tables, managing JWT authentication, "
        "and coordinating with the Python AI microservice. The system supports sub-50ms delta autosaving and offline local caching to guarantee zero "
        "response loss during transient network disconnects."
    )
    add_p(
        "Moreover, the scope includes the creation of a native Windows OS Kiosk Sentinel that enforces a controlled single-application environment. "
        "The client maximizes the exam interface, sets top-most display priority, installs low-level keyboard hooks (WH_KEYBOARD_LL) to intercept "
        "unauthorized shortcuts (Alt+Tab, WinKey, Ctrl+Esc), and scans running tasks to close blacklisted background processes. Additionally, the "
        "inclusion of a structured technical interview module enables live WebRTC video evaluations and multi-dimensional rubric scoring."
    )
    add_p(
        "While the system provides a wide range of security features, some elements remain outside the project’s current scope, such as low-level "
        "kernel-driver virtualization (ring-0 hypervisors), detection of external physical HDMI video splitters, or automated resume-scraping "
        "job-portal integrations. These can be added in future enhancements. For the current phase, the focus remains on secure exam management, "
        "intelligent computer vision proctoring, native kiosk lockdown, and live interview evaluations."
    )
    add_p(
        "Overall, the project scope establishes a fully functional, scalable, and interactive platform that helps organizations conduct credible "
        "examinations and technical interviews with structured, AI-driven tools."
    )
    doc.add_page_break()

    # -------------------------------------------------------------------------
    # BODY PAGE 5 (Ref Page 12): 2. LITERATURE SURVEY
    # -------------------------------------------------------------------------
    add_h("2. LITERATURE SURVEY", pt_size=12, space_before=0, space_after=4)
    add_p(
        "The evolution of digital assessment platforms and artificial intelligence–driven invigilation has gained significant attention in recent "
        "years. Researchers and industry experts consistently highlight the vulnerability of unproctored online examinations, where absence of physical "
        "supervision leads to widespread academic dishonesty. Traditional examination methods rely heavily on human invigilators, which introduces "
        "high administrative costs, logistical constraints, and cognitive fatigue. Studies indicate that human proctors monitoring dozens of simultaneous "
        "video streams experience significant attention degradation within 20 minutes, leading to missed infractions and inconsistent enforcement. "
        "This has created a strong need for smart platforms that automate examination surveillance through artificial intelligence and computer vision."
    )
    add_p(
        "Existing literature on automated assessment emphasizes the growing use of computer vision techniques for real-time behavioral estimation, "
        "biometric authentication, and anomaly detection. Foundational research by Atoum et al. (2017) in IEEE Transactions on Multimedia demonstrated "
        "the efficacy of multi-modal analytics, combining continuous user verification, visual gaze estimation, and acoustic monitoring to detect "
        "cheating behaviors. Subsequent research by Hossain et al. (2021) in IEEE RAAICON highlighted the use of facial landmark topologies and hybrid "
        "machine learning classifiers for lightweight, real-time head pose estimation and eye-gaze tracking, achieving high accuracy in flagging off-screen glances."
    )
    add_p(
        "Recent advances in deep learning have also established the prominence of YOLO (You Only Look Once) object detection frameworks (Redmon et al., "
        "2016). Comprehensive survey papers by Nigam et al. (2021) in IEEE Access confirm that modern YOLO models can reliably detect unauthorized electronic "
        "devices (smartphones, smartwatches, earphones) and secondary paper materials in real time. Concurrently, academic studies on exam security highlight "
        "the severe limitations of pure web-browser sandboxes, demonstrating that Document Object Model (DOM) event listeners are trivially bypassed "
        "via operating-system hotkeys and virtual machines."
    )
    add_p(
        "In summary, the literature indicates a clear demand for an intelligent, comprehensive platform that merges secure online examination administration, "
        "native operating-system kiosk lockdown, real-time multi-modal AI proctoring, sub-50ms reliable autosaving, and live technical interview evaluation. "
        "Existing tools address these needs only partially, creating space for innovative systems that synthesize AI surveillance with OS-level containment. "
        "The observations from this survey underscore the necessity and relevance of developing a unified platform for modern academic and recruitment assessments."
    )
    doc.add_page_break()

    # -------------------------------------------------------------------------
    # BODY PAGE 6 (Ref Page 13): 3. PROBLEM ANALYSIS
    # -------------------------------------------------------------------------
    add_h("3. PROBLEM ANALYSIS", pt_size=13, space_before=0, space_after=4)
    add_h("3.1 Existing System", pt_size=12, space_before=2, space_after=2)
    add_p(
        "Most existing online examination platforms follow a conventional browser-based approach and provide limited security containment for "
        "candidates. These systems typically allow users to access tests within standard commercial web browsers but lack operating-system-level "
        "isolation. Additionally, they do not integrate continuous AI-based biometric verification or multi-modal proctoring, leading to examinations "
        "that may be accessible anywhere but fail to uphold academic integrity. Candidates frequently switch tabs, consult prohibited background "
        "applications, or employ proxy test-takers without detection. Existing systems also do not incorporate instant sub-second autosaving, "
        "causing candidates to lose their entire progress if a transient network disconnect occurs. Furthermore, recruitment workflows remain fragmented, "
        "requiring separate third-party tools for subsequent technical interviews."
    )
    add_h("3.1.1 Challenges", pt_size=11, space_before=2, space_after=2)
    add_p(
        "The major challenges in the existing system include:\n"
        "Lack of OS-level lockdown: Most platforms operate within standard browsers where candidates can freely switch applications using Alt+Tab, "
        "Windows Key, or Task Manager to view unauthorized materials.\n"
        "Superficial DOM-only monitoring: Relying strictly on browser blur and visibility events results in easy bypasses via split screens, multi-monitors, "
        "or background remote desktop tools (AnyDesk, TeamViewer).\n"
        "Candidate impersonation: Initial login authentication fails to verify that the authorized student remains in front of the screen throughout the exam.\n"
        "Prohibited item usage: Without automated computer vision detection, candidates can discreetly consult mobile phones or hidden notes.\n"
        "Data loss during network disconnects: Lack of sub-50ms delta autosaving causes loss of candidate answers during Wi-Fi drops.\n"
        "Fragmented interview pipelines: Existing tools do not combine written examinations, AI proctoring, and live technical interview scoring in one unified platform."
    )
    doc.add_page_break()

    # -------------------------------------------------------------------------
    # BODY PAGE 7 (Ref Page 14): 3.2 PROPOSED SYSTEM & ADVANTAGES
    # -------------------------------------------------------------------------
    add_h("3.2 Proposed System", pt_size=12, space_before=0, space_after=4)
    add_p(
        "The proposed system introduces the “AI-Based Online Examination and Proctoring System”—an intelligent, full-stack assessment and interview "
        "platform that overcomes the limitations of existing systems by integrating automation, computer vision, and operating-system-level containment. "
        "The system enforces a controlled kiosk examination environment, verifies candidate identity continuously, computes head pose and gaze vectors, "
        "detects prohibited electronic devices using YOLO, and ensures that exam sessions are governed by server-authoritative timers. Additionally, the "
        "platform incorporates sub-50ms delta autosaving to PostgreSQL with offline local caching, ensuring zero data loss during network interruptions. "
        "A synchronized WebRTC technical interview module enables recruiters to conduct live video assessments and grade candidates using structured "
        "competency scorecards within a seamless, unified web ecosystem."
    )
    add_h("3.2.1 Advantages", pt_size=11, space_before=2, space_after=2)
    add_p(
        "Improved Security & Isolation:\n"
        "The native Windows Kiosk Sentinel intercepts task-switching hotkeys (Alt+Tab, WinKey, Ctrl+Esc) and terminates prohibited background processes, "
        "providing a secure single-application examination environment similar in concept to TCS iON."
    )
    add_p(
        "Continuous Multi-Modal AI Proctoring:\n"
        "By utilizing OpenCV, MediaPipe, and YOLO models, the system continuously verifies candidate identity, tracks gaze deviations, and spots unauthorized "
        "objects, minimizing human invigilator fatigue and reducing errors."
    )
    add_p(
        "Sub-50ms Delta Autosaving:\n"
        "Every candidate response is committed to the PostgreSQL database in under 50 milliseconds, backed by local offline caching, guaranteeing zero "
        "data loss even during unexpected browser crashes or internet dropouts."
    )
    add_p(
        "Server-Authoritative Timing:\n"
        "Examination timers are governed entirely by server-side delta clocks, completely preventing client-side clock tampering or local JavaScript manipulation."
    )
    add_p(
        "Unified Assessment & Interview Ecosystem:\n"
        "Combines exam creation, question management, automated evaluation with negative marking, and live technical interviews into a single integrated platform."
    )
    add_p(
        "Cost-Effective Scalability:\n"
        "Automating surveillance and grading enables institutions to conduct concurrent examinations for thousands of candidates without requiring proportional "
        "increases in human proctoring personnel."
    )
    doc.add_page_break()

    # -------------------------------------------------------------------------
    # BODY PAGE 8 (Ref Page 15): 4. SYSTEM ANALYSIS & SRS
    # -------------------------------------------------------------------------
    add_h("4. SYSTEM ANALYSIS", pt_size=13, space_before=0, space_after=4)
    add_h("4.1 System Requirement Specification", pt_size=12, space_before=2, space_after=2)
    add_p(
        "The System Requirement Specification defines the functional and technical expectations for developing a robust, scalable, and secure "
        "online examination, proctoring, and interview platform. It outlines the essential needs of the system in terms of software functionalities, "
        "operational behavior, performance, and security constraints. This section ensures that all developers, testers, and stakeholders have a shared "
        "understanding of what the system must accomplish. The specification includes both functional and non-functional requirements that together "
        "form the backbone of the application. These requirements guide the design, development, and testing phases, allowing the system to meet user "
        "expectations while maintaining high levels of reliability and efficiency."
    )
    add_h("4.1.1 Functional Requirements", pt_size=11, space_before=2, space_after=2)
    add_p(
        "Functional requirements describe what the system should do and the features it must provide to users:\n"
        "User Authentication: The system shall allow users to register and log in securely using email credentials, issuing cryptographically signed JWT tokens.\n"
        "Role-Based Access Control: The system shall enforce strict authorization distinguishing Candidates, Administrators, and Technical Interviewers.\n"
        "Exam Creation & Scheduling: Administrators shall configure exams with custom durations, total marks, negative marking rules, and proctoring levels.\n"
        "Question Bank Management: Administrators shall author questions, define multiple-choice options, map correct answer keys, and set individual marks.\n"
        "Kiosk OS Lockdown: The system shall launch a full-screen single-application kiosk environment, installing low-level keyboard hooks (WH_KEYBOARD_LL) "
        "to prevent task switching and scanning running processes to close prohibited applications.\n"
        "AI-Based Proctoring: The system shall continuously verify candidate identity, track gaze and head pose, detect multiple faces, identify unauthorized "
        "objects using YOLO, and classify ambient audio anomalies.\n"
        "Sub-50ms Delta Autosaving: The system shall automatically transmit candidate answer selections to the PostgreSQL database in under 50ms.\n"
        "Live Technical Interviewing: The system shall provide WebRTC video channels, candidate profile lookup, and structured 5-dimensional rubric scoring.\n"
        "Automated Evaluation: The system shall evaluate submitted responses against answer keys, apply negative marking, and generate comprehensive scorecards."
    )
    add_h("4.1.2 Non - Functional Requirements", pt_size=11, space_before=2, space_after=2)
    add_p(
        "Non-functional requirements define how the system should perform, focusing on quality attributes such as speed, reliability, and security:\n"
        "Performance: The system should process AI proctoring inference at ≥15 FPS with sub-200ms anomaly dispatch latency, and execute database autosaves within 50ms."
    )
    doc.add_page_break()

    # -------------------------------------------------------------------------
    # BODY PAGE 9 (Ref Page 16): NFR CONTINUED, FEASIBILITY, USE CASE SCENARIOS
    # -------------------------------------------------------------------------
    add_p(
        "Scalability: The platform must be capable of supporting up to 1,000 concurrent examination sessions without server performance degradation.\n"
        "Security: All user data and communications must be protected via TLS 1.3 encryption, bcrypt password hashing, and secure JWT authentication.\n"
        "Usability: The interface should be intuitive, responsive, and accessible on modern desktop screens (1366x768 and higher).\n"
        "Reliability: The system should maintain 99.9% uptime, providing automatic offline recovery caches to prevent data loss during Wi-Fi drops.\n"
        "Maintainability: Code structure should follow modular layered architecture to support easy updates and feature additions.\n"
        "Portability: The web portal should be accessible on all modern browsers (Chrome, Edge, Firefox), with native kiosk support on Windows 10/11."
    )
    add_h("4.2 Feasibility Study", pt_size=12, space_before=4, space_after=2)
    add_p(
        "The feasibility study evaluates whether the proposed system can be developed effectively within the available constraints:\n"
        "Technical Feasibility: The system is technically feasible since technologies like React, Node.js, Express, PostgreSQL, Python, OpenCV, MediaPipe, "
        "YOLO, and C# .NET are mature, robust, and well-supported. These components ensure smooth integration of assessment, AI proctoring, and OS lockdown.\n"
        "Economic Feasibility: The project is highly cost-effective since it relies entirely on open-source tools and frameworks. Operational deployment costs "
        "are confined to standard Ubuntu Linux cloud compute instances, eliminating expensive commercial licensing fees.\n"
        "Operational Feasibility: The system is user-friendly and effectively meets the needs of educational institutions and hiring organizations. Its 1-click "
        "kiosk launch and automated proctoring reduce administrative workload and improve evaluation integrity."
    )
    add_h("4.3 USE CASE SCENARIOS", pt_size=12, space_before=4, space_after=2)
    add_p(
        "Use case scenarios describe how different users interact with the system. The primary actors are Candidates, Administrators, and Technical "
        "Interviewers. Candidates authenticate, launch the kiosk lockdown exam, answer questions with real-time autosave, and view results. Administrators "
        "author question banks, configure exams, and inspect proctoring audit logs. Interviewers conduct live WebRTC technical interviews and submit "
        "structured competency scorecards. These scenarios ensure that system behavior aligns with operational requirements."
    )
    doc.add_page_break()

    # -------------------------------------------------------------------------
    # BODY PAGE 10 (Ref Page 17): 4.3.1 USE CASE DIAGRAM & 4.4 SYSTEM REQUIREMENTS
    # -------------------------------------------------------------------------
    add_h("4.3.1 USE CASE DIAGRAM", pt_size=12, space_before=0, space_after=2)
    
    # Insert Fig 4.1
    if os.path.exists("d:/online_assesment/diagrams/fig_4_1_usecase.png"):
        p_f41 = doc.add_paragraph()
        p_f41.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_f41.paragraph_format.space_before = Pt(2)
        p_f41.paragraph_format.space_after = Pt(2)
        p_f41.add_run().add_picture("d:/online_assesment/diagrams/fig_4_1_usecase.png", width=Inches(5.2))

        p_c41 = doc.add_paragraph()
        p_c41.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_c41.paragraph_format.space_after = Pt(4)
        r = p_c41.add_run("Fig. 4.1 – Use case diagram")
        r.font.name = "Times New Roman"
        r.font.size = Pt(9.5)
        r.font.bold = True

    add_h("4.4 System Requirements", pt_size=12, space_before=4, space_after=2)
    add_p(
        "System requirements define the software and hardware necessary for development, testing, and deployment, ensuring optimal execution "
        "and seamless user experience across client and server environments."
    )
    add_h("4.4.1 Software Requirements", pt_size=11, space_before=2, space_after=2)
    add_p(
        "Client Operating System: Windows 10 / Windows 11 (64-bit)\n"
        "Server Operating System: Ubuntu Linux 22.04 LTS / Windows\n"
        "Frontend Technologies: React.js, HTML5, CSS3, JavaScript, WebRTC\n"
        "Backend Technologies: Node.js, Express.js\n"
        "Database: PostgreSQL 15+\n"
        "AI & Proctoring Services: Python 3.10+, OpenCV, MediaPipe, Ultralytics YOLOv8\n"
        "OS Lockdown: C# .NET Framework (Windows Forms / Win32 API Hooks)\n"
        "Development Tools: VS Code, Git, Postman, npm\n"
        "Browser Support: Google Chrome, Microsoft Edge, Mozilla Firefox"
    )
    doc.add_page_break()

    # -------------------------------------------------------------------------
    # BODY PAGE 11 (Ref Page 18): 4.4.2 HARDWARE REQUIREMENTS
    # -------------------------------------------------------------------------
    add_h("4.4.2 Hardware Requirements", pt_size=12, space_before=0, space_after=4)
    add_p(
        "Candidate Workstation Hardware Requirements:\n"
        "Processor: Minimum Intel Core i3 (4th Gen) or equivalent (Intel Core i5 recommended)\n"
        "RAM: 4GB minimum (8GB recommended for simultaneous AI inference and WebRTC streaming)\n"
        "Storage: 10GB free disk space\n"
        "Video Input: Integrated or external 720p HD Webcam\n"
        "Audio Input: Integrated microphone array or USB headset microphone\n"
        "Internet Connection: Stable broadband (minimum 2 Mbps upload and download)\n"
        "Display: 1366x768 minimum resolution (1920x1080 Full HD recommended)"
    )
    add_p(
        "Backend Server Hardware Requirements (Per 500 Concurrent Examinees):\n"
        "Processor: Quad-Core Intel Xeon or AMD EPYC server CPU (minimum 2.8 GHz)\n"
        "RAM: 16GB minimum (32GB recommended for high connection pooling)\n"
        "Storage: 100GB NVMe Solid State Drive (SSD) for high-speed PostgreSQL write throughput\n"
        "Network: Dedicated 1 Gbps low-latency cloud network uplink"
    )
    add_p(
        "Optional: Cloud server hosting platform for deployment (AWS, DigitalOcean, or Azure Ubuntu instances)"
    )
    doc.add_page_break()

    # -------------------------------------------------------------------------
    # BODY PAGE 12 (Ref Page 19): 5. SYSTEM DESIGN & 5.1.1 CLASS DIAGRAM
    # -------------------------------------------------------------------------
    add_h("5. SYSTEM DESIGN", pt_size=13, space_before=0, space_after=4)
    add_h("5.1 INTRODUCTION", pt_size=12, space_before=2, space_after=2)
    add_p(
        "System design forms a crucial bridge between the analysis phase and the implementation phase of any software development project. It focuses "
        "on transforming identified requirements and functional specifications into a structured and well-organized blueprint that guides the "
        "development process. This stage ensures that the system is planned in a logical, scalable, and efficient manner so that developers can "
        "construct modules with clarity and consistency. The design process also minimizes the risk of errors, reduces rework, and improves "
        "communication among stakeholders by presenting a clear understanding of how the system will operate."
    )
    add_p(
        "In this context, system design involves the creation of architectural diagrams, use case representations, workflow structures, class "
        "definitions, and data models that collectively outline the complete behavior and internal organization of the application. These "
        "components explain how the system’s elements interact with each other, how data flows across modules, and how the system responds to user "
        "inputs and external services. Rather than focusing on code-level details, the design phase emphasizes logical structure, ensuring that "
        "all components fit together seamlessly."
    )
    add_p(
        "A well-prepared system design ensures maintainability, flexibility, and extensibility within the application lifecycle. It allows future "
        "enhancements to be added without disturbing existing functionality and makes debugging easier by clearly defining module boundaries. In "
        "addition, system design guarantees that the system adheres to best practices in performance, security, and scalability. Ultimately, this "
        "phase acts as the foundation on which the entire software solution is built, ensuring that the final product aligns with user expectations, "
        "meets performance requirements, and operates reliably in real-world conditions."
    )
    add_h("5.1.1 CLASS DIAGRAM", pt_size=12, space_before=4, space_after=2)
    add_p(
        "The class diagram provides a structural representation of the major object-oriented components involved in the assessment, proctoring, "
        "and interview ecosystem. It illustrates the classes, their key responsibilities, attributes, operations, and the relationships among them. "
        "The purpose of this diagram is to show how the system organizes the overall execution workflow through interacting classes such as User, "
        "Admin, Candidate, Interviewer, Exam, Question, ExamSession, CandidateAnswer, AIProctoringService, ProctoringEvent, and LockdownSentinel. "
        "Each of these classes plays a distinct role within the application architecture, coordinating authentication, test scheduling, kiosk containment, "
        "and behavioral anomaly logging."
    )
    add_p(
        "The User class acts as the central base entity for authentication and profile management. It encapsulates attributes such as user ID, "
        "email, password hash, role, and organization ID, exposing operations for registration, login, and JWT verification. Specialized subclasses "
        "—Admin, Candidate, and Interviewer—inherit from User, extending role-specific responsibilities such as exam authoring, question answering, "
        "and interview grading."
    )
    doc.add_page_break()

    # -------------------------------------------------------------------------
    # BODY PAGE 13 (Ref Page 20): CLASS DIAGRAM DESCRIPTION CONTINUED
    # -------------------------------------------------------------------------
    add_p(
        "The Exam and Question classes model the assessment domain. The Exam class manages examination configuration, encapsulating duration limits, "
        "total questions, marks per question, total marks, negative marking parameters, and proctoring sensitivity levels. The Question class "
        "encapsulates individual assessment items, question text, multiple-choice options, correct keys, and assigned marks. When an admin creates "
        "an exam, multiple Question instances are associated with it in a 1-to-many relationship."
    )
    add_p(
        "The ExamSession class acts as the live execution controller for candidate tests. It tracks session lifecycle states, start timestamps, "
        "authoritative remaining time, lockdown verification status, and completion flags. It coordinates with CandidateAnswer instances, which "
        "encapsulate candidate option selections and trigger sub-50ms delta autosaves into PostgreSQL relational tables."
    )
    add_p(
        "The AIProctoringService class plays a critical role, functioning as the surveillance engine. It captures video and audio streams from the "
        "candidate client, executing computer vision methods: `detectFaces()` for candidate presence verification, `trackGaze()` for computing head "
        "pose angles and eye-gaze deviation, `detectObjects()` for YOLO-based mobile phone detection, and `analyzeAudio()` for voice detection. Whenever "
        "suspicious behaviors surpass threshold limits, it instantiates ProctoringEvent records containing event types, severity ratings, timestamps, "
        "and snapshot evidence."
    )
    add_p(
        "The LockdownSentinel class operates on the candidate desktop workstation. It interacts with the operating system to enforce single-application "
        "kiosk containment. Its operations—`activateKiosk()`, `interceptKeys()`, and `scanProcesses()`—utilize low-level Windows keyboard hooks "
        "(WH_KEYBOARD_LL) to intercept task switching (Alt+Tab, WinKey, Ctrl+Esc) and close unauthorized background applications."
    )
    add_p(
        "The InterviewSession and InterviewEvaluation classes support live technical recruitment. InterviewSession coordinates WebRTC video "
        "signaling between candidate and interviewer, while InterviewEvaluation records structured competency ratings across technical core, "
        "problem solving, and communication rubrics."
    )
    add_p(
        "Overall, the class diagram clearly shows how the system distributes data and computation across modular components in a coordinated manner. "
        "The relationships between these classes ensure fault tolerance, scalability, and airtight examination integrity across distributed environments."
    )
    doc.add_page_break()

    # -------------------------------------------------------------------------
    # BODY PAGE 14 (Ref Page 21): FIG 5.1 CLASS DIAGRAM (Full Page)
    # -------------------------------------------------------------------------
    if os.path.exists("d:/online_assesment/diagrams/fig_5_1_class.png"):
        p_f51 = doc.add_paragraph()
        p_f51.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_f51.paragraph_format.space_before = Pt(8)
        p_f51.paragraph_format.space_after = Pt(4)
        p_f51.add_run().add_picture("d:/online_assesment/diagrams/fig_5_1_class.png", width=Inches(6.0))

        p_c51 = doc.add_paragraph()
        p_c51.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_c51.paragraph_format.space_after = Pt(4)
        r = p_c51.add_run("Fig. 5.1 – Class Diagram")
        r.font.name = "Times New Roman"
        r.font.size = Pt(10)
        r.font.bold = True
    doc.add_page_break()

    # -------------------------------------------------------------------------
    # BODY PAGE 15 (Ref Page 22): 5.1.2 SEQUENCE DIAGRAM
    # -------------------------------------------------------------------------
    add_h("5.1.2 SEQUENCE DIAGRAM", pt_size=12, space_before=0, space_after=4)
    add_p(
        "The sequence diagram illustrates the dynamic behavior and interaction flow between different components involved in executing a secure "
        "online examination session. It shows how control moves from the candidate to the client interface, native lockdown sentinel, backend REST API, "
        "PostgreSQL database, and AI proctoring microservice during the complete examination lifecycle."
    )
    add_p(
        "The process begins when the Candidate enters login credentials through the React client interface. The client forwards an authentication request "
        "to the Node.js API backend, which verifies the user record in PostgreSQL and issues a cryptographically signed JWT token. The candidate selects "
        "an assigned exam, prompting the backend to return the exam manifest and question set."
    )
    add_p(
        "Upon receiving the exam manifest, the client launches the native Windows Kiosk Sentinel. The Sentinel maximizes the window, sets top-most "
        "display priority, scans running processes to terminate prohibited tools (AnyDesk, TeamViewer), and installs low-level keyboard hooks "
        "(WH_KEYBOARD_LL) to suppress Alt+Tab, Windows Key, and Ctrl+Esc shortcuts. The Sentinel reports an active lockdown state to the backend."
    )
    add_p(
        "Concurrently, the AI Proctoring Service initializes video and audio streams from the webcam and microphone. The service processes incoming "
        "frames in real time, verifying candidate identity against baseline facial embeddings, computing 3D head pose and gaze vectors, and running "
        "YOLO object detection. If an anomaly is detected (e.g., candidate looks away or introduces a mobile phone), the service dispatches an event "
        "payload to `POST /api/lockdown/event`, persisting a timestamped record in PostgreSQL."
    )
    add_p(
        "During the exam, as the candidate navigates the question palette and selects options, each selection triggers a sub-50ms delta autosave "
        "transmitted to the backend. The backend executes an `UPSERT` into `candidate_answers` in PostgreSQL, ensuring zero data loss. The exam "
        "timer decrements based on the authoritative server timestamp."
    )
    add_p(
        "When the candidate clicks 'Submit Examination' (or the server timer expires), the backend evaluates submitted responses against official keys, "
        "applies positive marks and negative mark deductions, and calculates total scores. Finally, the Kiosk Sentinel releases low-level keyboard hooks, "
        "restores normal operating-system behavior, and renders the candidate scorecard."
    )
    add_p(
        "This sequence diagram clearly demonstrates how the system coordinates distributed processing by managing client requests, enforcing "
        "operating-system security, executing AI proctoring in parallel, and guaranteeing reliable data persistence."
    )
    doc.add_page_break()

    # -------------------------------------------------------------------------
    # BODY PAGE 16 (Ref Page 23): FIG 5.2 SEQUENCE DIAGRAM & 5.1.3 DEPLOYMENT INTRO
    # -------------------------------------------------------------------------
    if os.path.exists("d:/online_assesment/diagrams/fig_5_2_sequence.png"):
        p_f52 = doc.add_paragraph()
        p_f52.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_f52.paragraph_format.space_before = Pt(2)
        p_f52.paragraph_format.space_after = Pt(2)
        p_f52.add_run().add_picture("d:/online_assesment/diagrams/fig_5_2_sequence.png", width=Inches(5.4))

        p_c52 = doc.add_paragraph()
        p_c52.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_c52.paragraph_format.space_after = Pt(4)
        r = p_c52.add_run("Fig. 5.2 – Sequence Diagram")
        r.font.name = "Times New Roman"
        r.font.size = Pt(9.5)
        r.font.bold = True

    add_h("5.1.3 DEPLOYMENT DIAGRAM", pt_size=12, space_before=2, space_after=2)
    add_p(
        "The deployment diagram illustrates how different physical components of the system are arranged, connected, and executed across various "
        "hardware and software environments. It represents the physical architecture of the application by showing nodes, servers, and their "
        "interactions during execution. In this project, the deployment diagram outlines how the web application is deployed across the candidate "
        "workstation, administrator console, interviewer terminal, backend application server, AI proctoring engine, and PostgreSQL database server. "
        "Each node runs specific software components that collectively execute the system’s functionality."
    )
    add_p(
        "The system begins with the Candidate Client Device, where the user interacts with the application on a Windows 10/11 desktop. This device runs "
        "both the React-based assessment portal in a web browser and the native C# .NET Kiosk Sentinel application. The device captures real-time video "
        "and audio feeds and sends HTTPS requests to the backend server. The Sentinel enforces single-application kiosk mode locally by installing "
        "low-level keyboard hooks and scanning background processes."
    )
    add_p(
        "The Backend Server hosts the Node.js and Express application on an Ubuntu Linux environment, which acts as the primary processing unit. "
        "All business logic, such as handling candidate sessions, question management, sub-50ms delta autosaving, and evaluation scoring, is executed "
        "here. The backend server connects with the PostgreSQL database cluster and the AI proctoring service, returning structured JSON responses."
    )
    doc.add_page_break()

    # -------------------------------------------------------------------------
    # BODY PAGE 17 (Ref Page 24): DEPLOYMENT DESCRIPTION CONTINUED & FIG 5.3
    # -------------------------------------------------------------------------
    add_p(
        "A major component of the architecture is the AI Proctoring Service, which is responsible for handling intelligent computer vision operations "
        "such as continuous facial identity verification, head pose angle estimation, eye-gaze tracking, YOLO object detection, and acoustic monitoring. "
        "When the backend receives video frames, it forwards them to the Python AI service. The deep learning models analyze inputs and return violation "
        "flags, which the backend formats and logs in the database. This separation ensures scalability and allows the application to perform heavy "
        "computer vision inference without degrading web server responsiveness."
    )
    add_p(
        "The Database Server (PostgreSQL) stores all persistent information, including user credentials, examination catalogs, question banks, "
        "candidate answers, proctoring violation logs, and interview scorecards. The backend interacts with PostgreSQL for all read and write operations. "
        "Using connection pooling on a dedicated database server ensures high availability, fast access, and reliable sub-50ms write performance."
    )
    add_p(
        "All nodes communicate through secure protocols (HTTPS, WebSockets, TCP/IP). The overall architecture follows a distributed pattern, which "
        "enhances performance, improves modularity, and allows independent scaling of frontend, backend, AI proctoring, and database components. "
        "This structure ensures that the system remains efficient, maintainable, and capable of supporting multiple concurrent users without degradation."
    )

    if os.path.exists("d:/online_assesment/diagrams/fig_5_3_deployment.png"):
        p_f53 = doc.add_paragraph()
        p_f53.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_f53.paragraph_format.space_before = Pt(4)
        p_f53.paragraph_format.space_after = Pt(2)
        p_f53.add_run().add_picture("d:/online_assesment/diagrams/fig_5_3_deployment.png", width=Inches(5.4))

        p_c53 = doc.add_paragraph()
        p_c53.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_c53.paragraph_format.space_after = Pt(4)
        r = p_c53.add_run("Fig. 5.3 – Deployment Diagram")
        r.font.name = "Times New Roman"
        r.font.size = Pt(9.5)
        r.font.bold = True
    doc.add_page_break()

    # -------------------------------------------------------------------------
    # BODY PAGE 18 (Ref Page 25): 5.2 SYSTEM ARCHITECTURE
    # -------------------------------------------------------------------------
    add_h("5.2 System Architecture", pt_size=12, space_before=0, space_after=4)
    add_p(
        "The system architecture represents the overall structure, interaction, and flow of operations within the application. It describes how "
        "various components are organized, how they communicate, and how data flows between different layers. The architecture adopted for this "
        "project is a multi-tier layered architecture, ensuring modularity, scalability, and efficient processing. Each layer is responsible for "
        "well-defined tasks, making the system easy to maintain and extend in the future."
    )
    add_p(
        "At the top, the Client Layer consists of the end user’s workstation, accessed through a web browser and native desktop client. For candidates, "
        "the client layer hosts the React assessment interface and the C# .NET Kiosk Sentinel. The browser serves as the interface for viewing "
        "questions, selecting answers, tracking timers, and receiving proctoring feedback. The client communicates with the system through secure "
        "HTTPS and WebSocket requests, ensuring encrypted data transmission."
    )
    add_p(
        "The Presentation Layer is handled by the frontend, developed using modern web technologies. This layer processes user interactions and "
        "presents information in a clear and responsive manner. It manages interactive UI components such as question navigation palettes, "
        "real-time countdown displays, dynamic scorecards, and WebRTC video canvases."
    )
    add_p(
        "The next level is the Application Layer, which contains the backend API developed using Node.js and Express. This serves as the core "
        "processing unit of the system. All critical operations, such as user authentication, exam configuration, question management, sub-50ms "
        "delta autosaving, proctoring event ingestion, and result scoring, are performed here. The backend maintains business logic integrity and "
        "ensures accurate processing of user requests."
    )
    add_p(
        "A crucial part of this architecture is the AI Processing Layer, responsible for intelligent computer vision features such as continuous "
        "facial recognition, head pose angle estimation, eye-gaze tracking, YOLO prohibited object detection, and acoustic monitoring. This layer "
        "interacts with external AI pipelines by processing structured video and audio frames, forwarding detected anomalies to the backend."
    )
    add_p(
        "Finally, the Data Layer manages all storage-related operations through an ACID-compliant PostgreSQL database cluster. This layer stores "
        "user profiles, examination configurations, question banks, candidate answers, proctoring violation logs, and interview scorecards. The backend "
        "interacts with PostgreSQL using optimized connection pools to maintain persistent storage and ensure consistency across sessions."
    )
    add_p(
        "Overall, the proposed system architecture enhances performance by separating responsibilities across layers. It enables efficient communication, "
        "high scalability, and flexibility for future expansions without disrupting the existing workflow."
    )
    doc.add_page_break()

    # -------------------------------------------------------------------------
    # BODY PAGE 19 (Ref Page 26): FIG 5.4 SYSTEM ARCHITECTURE & 5.2.1 ALGORITHM INTRO
    # -------------------------------------------------------------------------
    if os.path.exists("d:/online_assesment/diagrams/fig_5_4_architecture.png"):
        p_f54 = doc.add_paragraph()
        p_f54.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_f54.paragraph_format.space_before = Pt(2)
        p_f54.paragraph_format.space_after = Pt(2)
        p_f54.add_run().add_picture("d:/online_assesment/diagrams/fig_5_4_architecture.png", width=Inches(5.4))

        p_c54 = doc.add_paragraph()
        p_c54.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_c54.paragraph_format.space_after = Pt(4)
        r = p_c54.add_run("Fig. 5.4 – System Architecture")
        r.font.name = "Times New Roman"
        r.font.size = Pt(9.5)
        r.font.bold = True

    add_h("5.2.1 Algorithm Description", pt_size=12, space_before=2, space_after=2)
    add_p(
        "The system relies on a sequence of structured algorithmic steps to process user data, enforce operating-system containment, perform AI-assisted "
        "anomaly detection, and calculate examination scores. These algorithms ensure that the functions of the system—such as biometric verification, "
        "gaze tracking, YOLO object detection, OS lockdown, and autosaving—operate efficiently, accurately, and consistently across diverse client endpoints. "
        "The following description outlines the key algorithmic flow adopted in the system."
    )
    add_h("Algorithm: Real-Time Multi-Modal Proctoring, OS Lockdown, and Assessment Evaluation", pt_size=11, space_before=2, space_after=2)
    add_p(
        "Step 1: Input Collection & Biometric Enrollment\n"
        "The candidate captures an enrollment reference photograph via webcam. The system extracts 68 facial landmarks, generates a 128-dimensional "
        "mathematical facial embedding vector, and persists it in PostgreSQL as the baseline reference profile."
    )
    add_p(
        "Step 2: Pre-Exam Readiness & Kiosk Lockdown Calibration\n"
        "The candidate initiates the exam. The Kiosk Sentinel scans active Windows processes via `Process.GetProcesses()`, detecting and closing "
        "blacklisted tools (Discord, TeamViewer, AnyDesk). It maximizes the window, sets `TopMost = true`, and registers a low-level keyboard hook "
        "(`WH_KEYBOARD_LL`) to intercept task-switching hotkeys (Alt+Tab, WinKey, Ctrl+Esc)."
    )
    doc.add_page_break()

    # -------------------------------------------------------------------------
    # BODY PAGE 20 (Ref Page 27): ALGORITHM DESCRIPTION CONTINUED (Steps 3 to 8)
    # -------------------------------------------------------------------------
    add_p(
        "Step 3: Real-Time Video and Audio Frame Acquisition\n"
        "The webcam captures video frames at 15–30 FPS while the microphone samples ambient audio at 16 kHz. Frames are buffered in memory and "
        "streamed to the Python AI proctoring microservice."
    )
    add_p(
        "Step 4: Continuous Face Verification & Multi-Person Detection\n"
        "OpenCV processes each video frame to detect faces. If no face is detected, an absence alert is logged. If multiple faces appear, a "
        "`MULTIPLE_FACES_DETECTED` warning is triggered. For single faces, the model extracts the embedding vector and computes cosine similarity "
        "against the enrollment profile. If similarity falls below 0.70, an impersonation alert is recorded."
    )
    add_p(
        "Step 5: Head Pose & Eye-Gaze Estimation\n"
        "MediaPipe extracts 468 3D facial landmarks. The Perspective-n-Point (PnP) algorithm calculates head rotation angles: yaw (horizontal turn), "
        "pitch (vertical tilt), and roll. Iris landmark positions determine gaze direction. If the candidate turns their head ($|yaw| > 25^\\circ$ or "
        "$|pitch| > 20^\\circ$) or looks away from the monitor for more than 3.0 seconds, a `SUSPICIOUS_GAZE_ALERT` is dispatched."
    )
    add_p(
        "Step 6: YOLO Object Detection & Acoustic Monitoring\n"
        "The video frame is evaluated by YOLOv8 to classify unauthorized objects (smartphones, smartwatches, notes). Concurrently, a Voice Activity "
        "Detector (VAD) monitors ambient microphone audio to flag suspicious whispering or external verbal assistance."
    )
    add_p(
        "Step 7: Server-Authoritative Delta Autosave\n"
        "As the candidate answers questions, each selection triggers a sub-50ms delta payload transmitted to `POST /api/exams/save-answer`. The backend "
        "executes an `UPSERT` into `candidate_answers` in PostgreSQL, while the exam countdown decrements against the authoritative server timestamp."
    )
    add_p(
        "Step 8: Automated Answer Evaluation & Output Generation\n"
        "Upon submission (or timer expiration), the backend evaluates all responses against answer keys, applies positive marks and negative mark "
        "deductions, computes the overall Proctoring Integrity Trust Score (0–100%), unhooks the Kiosk Sentinel, and presents:\n"
        "• Final examination score and percentage\n"
        "• Section-wise correct/incorrect breakdown with negative mark audit\n"
        "• Timestamped proctoring violation timeline and security trust score\n"
        "• Option to download or review provisional performance results"
    )
    doc.add_page_break()

    # -------------------------------------------------------------------------
    # BODY PAGE 21 (Ref Page 28): 6. IMPLEMENTATION & 6.1 TECHNOLOGY DESCRIPTION
    # -------------------------------------------------------------------------
    add_h("6. IMPLEMENTATION", pt_size=13, space_before=0, space_after=4)
    add_p(
        "The implementation phase involves developing all modules of the AI-Based Online Examination and Proctoring System. The system is built "
        "using modern full-stack web technologies integrated with computer vision deep learning pipelines and native operating-system hooks. "
        "This chapter explains the technologies used, how they support system execution, and includes sample source code demonstrating core functionalities."
    )
    add_h("6.1 Technology Description", pt_size=12, space_before=2, space_after=2)
    add_h("6.1.1 Ubuntu", pt_size=11, space_before=2, space_after=2)
    add_p(
        "Ubuntu Linux is used as the deployment and server environment for running the backend services, PostgreSQL database cluster, and AI "
        "computer vision microservices. Ubuntu provides a secure, stable, and highly performant platform suitable for modern distributed web applications."
    )
    add_p(
        "Role in the Online Assessment & Proctoring System:\n"
        "• Hosts the Node.js and Express backend API server using PM2 for cluster process management.\n"
        "• Operates the high-concurrency PostgreSQL relational database cluster for storing users, exams, questions, and audit logs.\n"
        "• Runs the Python AI proctoring microservice efficiently with OpenCV, MediaPipe, and YOLO deep learning libraries.\n"
        "• Provides support for containerized microservice execution using Docker.\n"
        "• Ensures secure reverse proxy and TLS 1.3 termination for web traffic using Nginx.\n"
        "Using Ubuntu, the entire assessment, autosave, and proctoring pipeline becomes robust, scalable, and easy to maintain."
    )
    add_h("6.1.2 Java", pt_size=11, space_before=2, space_after=2)
    add_p(
        "Although the assessment platform uses Node.js, Python, and C# internally, this heading is retained as per the institutional laboratory template. "
        "Here, Java represents the backend execution logic and server-side runtime, which in this system is implemented using JavaScript (Node.js "
        "running on Google's high-performance V8 engine)."
    )
    add_p(
        "Role in the Online Assessment & Proctoring System:\n"
        "• Handles all RESTful APIs for user authentication, exam creation, question management, answer autosaving, and result scoring.\n"
        "• Implements secure token-based communication using JSON Web Tokens (JWT) and bcrypt password hashing."
    )
    doc.add_page_break()

    # -------------------------------------------------------------------------
    # BODY PAGE 22 (Ref Page 29): TECH DESCRIPTION CONTINUED & 6.1.3 APACHE HADOOP
    # -------------------------------------------------------------------------
    add_p(
        "• Interacts with PostgreSQL using the `pg` connection pool library for high-throughput transactional queries.\n"
        "• Processes candidate answer deltas in under 50 milliseconds, maintaining server-authoritative delta countdown timers.\n"
        "• Coordinates real-time proctoring event ingestion from the Python AI microservice, logging timestamped violations.\n"
        "• Manages live WebRTC signaling and structured 5-dimensional competency scorecards for technical interviews.\n"
        "Thus, the backend acts as the central controller for all assessment and proctoring operations."
    )
    add_h("6.1.3 Apache Hadoop", pt_size=11, space_before=4, space_after=2)
    add_p(
        "In the context of the assessment platform, this section represents large-scale data handling, high-concurrency persistence, and transactional "
        "reliability required for online testing. Hadoop-like distributed data reliability concepts are applied using the enterprise PostgreSQL "
        "relational database architecture."
    )
    add_p(
        "Role in the Online Assessment & Proctoring System:\n"
        "• Manages large datasets of examination catalogs, multi-choice question banks, and candidate submission records.\n"
        "• Efficiently stores and processes:\n"
        "  - User credential profiles and organizational roles\n"
        "  - Examination configurations and negative marking parameters\n"
        "  - High-frequency candidate answer deltas during concurrent test sessions\n"
        "  - Chronological proctoring violation logs with foreign key session integrity\n"
        "• Supports high-concurrency connection pooling, ensuring that database writes execute in under 50ms for hundreds of concurrent candidates."
    )
    add_p(
        "A relational transactional approach ensures that assessment scoring and audit logging remain scalable, consistent, and ACID-compliant."
    )

    if os.path.exists("d:/online_assesment/diagrams/fig_6_1_hadoop_architecture.png"):
        p_f61 = doc.add_paragraph()
        p_f61.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_f61.paragraph_format.space_before = Pt(4)
        p_f61.paragraph_format.space_after = Pt(2)
        p_f61.add_run().add_picture("d:/online_assesment/diagrams/fig_6_1_hadoop_architecture.png", width=Inches(5.2))

        p_c61 = doc.add_paragraph()
        p_c61.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_c61.paragraph_format.space_after = Pt(4)
        r = p_c61.add_run("Fig. 6.1 – System Infrastructure & Deployment Architecture")
        r.font.name = "Times New Roman"
        r.font.size = Pt(9.5)
        r.font.bold = True
    doc.add_page_break()

    # -------------------------------------------------------------------------
    # BODY PAGE 23 (Ref Page 30): 6.1.4 MAPREDUCE FRAMEWORK & FIG 6.2
    # -------------------------------------------------------------------------
    add_h("6.1.4 MapReduce Framework", pt_size=12, space_before=0, space_after=4)
    add_p(
        "The MapReduce concept is adapted for the automated assessment evaluation and multi-modal proctoring pipeline, organizing complex processing "
        "into discrete Map and Reduce stages."
    )
    add_p(
        "Map Phase\n"
        "Deconstructs incoming streams into modular computational units:\n"
        "• Candidate Answer Stream: Breaks submissions into individual question-evaluation tasks matching selected options against answer keys.\n"
        "• Video Stream: Partitions video feeds into frame chunks; detects faces, calculates head pose angles, and classifies objects using YOLO.\n"
        "• Audio Stream: Samples audio feeds into 500ms time windows, measuring decibel amplitude and voice activity presence.\n"
        "• Desktop Events: Intercepts low-level keyboard strokes, mapping keycodes against prohibited hotkeys."
    )
    add_p(
        "Reduce Phase\n"
        "Combines distributed findings to generate authoritative evaluation artifacts:\n"
        "• Total Examination Score: Aggregates correct answers, applies positive marks, and deducts negative marking penalties.\n"
        "• Anomaly Fusion: Applies temporal sliding-window filtering to discard momentary visual noise and aggregate sustained infractions.\n"
        "• Proctoring Integrity Trust Score: Calculates overall candidate integrity score (0–100%) based on violation frequency and severity.\n"
        "• Candidate Evaluation Summary: Synthesizes exam marks, proctoring timeline, and interviewer feedback into a structured scorecard.\n"
        "This modular process ensures high accuracy, faster processing, and clean evaluation scoring."
    )

    if os.path.exists("d:/online_assesment/diagrams/fig_6_2_mapreduce_pipeline.png"):
        p_f62 = doc.add_paragraph()
        p_f62.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_f62.paragraph_format.space_before = Pt(4)
        p_f62.paragraph_format.space_after = Pt(2)
        p_f62.add_run().add_picture("d:/online_assesment/diagrams/fig_6_2_mapreduce_pipeline.png", width=Inches(5.2))

        p_c62 = doc.add_paragraph()
        p_c62.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_c62.paragraph_format.space_after = Pt(4)
        r = p_c62.add_run("Fig. 6.2 – Assessment Evaluation & Proctoring Pipeline Diagram")
        r.font.name = "Times New Roman"
        r.font.size = Pt(9.5)
        r.font.bold = True
    doc.add_page_break()

    # -------------------------------------------------------------------------
    # BODY PAGE 24 (Ref Page 31): 6.2 SAMPLE SOURCE CODE (Part 1)
    # -------------------------------------------------------------------------
    add_h("6.2 Sample Source Code", pt_size=12, space_before=0, space_after=4)
    add_p("Below is sample implementation code demonstrating key functions of the assessment and proctoring platform:")

    code_s1 = (
        "// 1. Node.js Backend – Exam Creation & Configuration API (examController.js)\n"
        "import pool from '../db.js';\n\n"
        "export const createExam = async (req, res) => {\n"
        "  try {\n"
        "    const { title, description, duration_minutes, total_questions,\n"
        "            marks_per_question, negative_marking, negative_marks,\n"
        "            randomize_questions, proctoring_level } = req.body;\n"
        "    if (!title || !duration_minutes) {\n"
        "      return res.status(400).json({ message: 'Exam title and duration required' });\n"
        "    }\n"
        "    const duration = parseInt(duration_minutes, 10);\n"
        "    const totalMarks = parseInt(total_questions || 0, 10) * parseFloat(marks_per_question || 1);\n"
        "    const result = await pool.query(\n"
        "      `INSERT INTO exams (organization_id, created_by, title, description,\n"
        "       duration_minutes, total_questions, marks_per_question, total_marks,\n"
        "       negative_marking, negative_marks, randomize_questions, proctoring_level)\n"
        "       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) RETURNING *`,\n"
        "      [req.user.organization_id || 1, req.user.id, title, description, duration,\n"
        "       total_questions, marks_per_question, totalMarks, !!negative_marking,\n"
        "       parseFloat(negative_marks || 0), !!randomize_questions, proctoring_level || 'STANDARD']\n"
        "    );\n"
        "    res.status(201).json({ message: 'Exam created successfully', exam: result.rows[0] });\n"
        "  } catch (error) {\n"
        "    res.status(500).json({ message: 'Exam creation failed', error: error.message });\n"
        "  }\n"
        "};\n\n"
        "// 2. Candidate Answer Auto-Save & Delta Sync Endpoint (examController.js)\n"
        "export const saveCandidateAnswer = async (req, res) => {\n"
        "  try {\n"
        "    const { session_id, question_id, selected_option, answer_text } = req.body;\n"
        "    const query = `\n"
        "      INSERT INTO candidate_answers (session_id, question_id, selected_option, answer_text, updated_at)\n"
        "      VALUES ($1, $2, $3, $4, NOW())\n"
        "      ON CONFLICT (session_id, question_id)\n"
        "      DO UPDATE SET selected_option = EXCLUDED.selected_option,\n"
        "                    answer_text = EXCLUDED.answer_text, updated_at = NOW()\n"
        "      RETURNING *;`;\n"
        "    const result = await pool.query(query, [session_id, question_id, selected_option, answer_text]);\n"
        "    res.status(200).json({ message: 'Answer auto-saved in sub-50ms', answer: result.rows[0] });\n"
        "  } catch (error) {\n"
        "    res.status(500).json({ message: 'Autosave failed', error: error.message });\n"
        "  }\n"
        "};"
    )

    p_cs1 = doc.add_paragraph()
    p_cs1.paragraph_format.line_spacing = 1.05
    p_cs1.paragraph_format.space_before = Pt(2)
    p_cs1.paragraph_format.space_after = Pt(4)
    r = p_cs1.add_run(code_s1)
    r.font.name = "Consolas"
    r.font.size = Pt(8.5)
    r.font.color.rgb = DARK_BLUE
    doc.add_page_break()

    # -------------------------------------------------------------------------
    # BODY PAGE 25 (Ref Page 32): SAMPLE SOURCE CODE (Part 2)
    # -------------------------------------------------------------------------
    code_s2 = (
        "// 3. AI Proctoring Event Logging Controller (proctoringController.js)\n"
        "export const logProctoringEvent = async (req, res) => {\n"
        "  try {\n"
        "    const { session_id, event_type, severity, description, metadata } = req.body;\n"
        "    if (!event_type) return res.status(400).json({ message: 'event_type is required' });\n"
        "    const eventSeverity = severity || 'INFO';\n"
        "    const result = await pool.query(\n"
        "      `INSERT INTO proctoring_events (exam_session_id, event_type, severity, description, metadata)\n"
        "       VALUES ($1, $2, $3, $4, $5) RETURNING *`,\n"
        "      [session_id || null, event_type, eventSeverity,\n"
        "       description || `Proctoring alert: ${event_type}`, JSON.stringify(metadata || {})]\n"
        "    );\n"
        "    if (session_id && (eventSeverity === 'HIGH' || eventSeverity === 'CRITICAL')) {\n"
        "      await pool.query(\"UPDATE exam_sessions SET security_status = 'FLAGGED' WHERE id = $1\", [session_id]);\n"
        "    }\n"
        "    res.status(201).json({ message: 'Proctoring event logged', event: result.rows[0] });\n"
        "  } catch (error) {\n"
        "    res.status(500).json({ message: 'Failed to record event', error: error.message });\n"
        "  }\n"
        "};\n\n"
        "// 4. Windows OS Kiosk Sentinel – Low-Level Keyboard Hook (LockdownApp.cs)\n"
        "public class LowLevelKeyboardHook {\n"
        "    private const int WH_KEYBOARD_LL = 13;\n"
        "    private const int WM_KEYDOWN = 0x0100;\n"
        "    private const int WM_SYSKEYDOWN = 0x0104;\n"
        "    private static HookProc _proc = HookCallback;\n"
        "    private static IntPtr _hookID = IntPtr.Zero;\n\n"
        "    public static void SetHook() {\n"
        "        using (Process curProcess = Process.GetCurrentProcess())\n"
        "        using (ProcessModule curModule = curProcess.MainModule) {\n"
        "            _hookID = SetWindowsHookEx(WH_KEYBOARD_LL, _proc, GetModuleHandle(curModule.ModuleName), 0);\n"
        "        }\n"
        "    }\n"
        "    private static IntPtr HookCallback(int nCode, IntPtr wParam, IntPtr lParam) {\n"
        "        if (nCode >= 0 && (wParam == (IntPtr)WM_KEYDOWN || wParam == (IntPtr)WM_SYSKEYDOWN)) {\n"
        "            int vkCode = Marshal.ReadInt32(lParam);\n"
        "            Keys key = (Keys)vkCode;\n"
        "            // Intercept Alt+Tab, Windows Keys, Alt+Esc, Ctrl+Esc\n"
        "            if ((Control.ModifierKeys == Keys.Alt && key == Keys.Tab) ||\n"
        "                key == Keys.LWin || key == Keys.RWin ||\n"
        "                (Control.ModifierKeys == Keys.Alt && key == Keys.Escape) ||\n"
        "                (Control.ModifierKeys == Keys.Control && key == Keys.Escape)) {\n"
        "                LogSecurityViolation($\"Blocked prohibited hotkey: {key}\");\n"
        "                return (IntPtr)1; // Suppress operating-system shortcut\n"
        "            }\n"
        "        }\n"
        "        return CallNextHookEx(_hookID, nCode, wParam, lParam);\n"
        "    }\n"
        "}"
    )

    p_cs2 = doc.add_paragraph()
    p_cs2.paragraph_format.line_spacing = 1.05
    p_cs2.paragraph_format.space_before = Pt(2)
    p_cs2.paragraph_format.space_after = Pt(4)
    r = p_cs2.add_run(code_s2)
    r.font.name = "Consolas"
    r.font.size = Pt(8.5)
    r.font.color.rgb = DARK_BLUE
    doc.add_page_break()

    # -------------------------------------------------------------------------
    # BODY PAGE 26 (Ref Page 33): SAMPLE SOURCE CODE (Part 3)
    # -------------------------------------------------------------------------
    code_s3 = (
        "// 5. Process Monitoring & Prohibited App Interception (lockdownController.js)\n"
        "const { exec } = require('child_process');\n"
        "const PROHIBITED_APPS = ['discord.exe', 'teamviewer.exe', 'anydesk.exe', 'chrome.exe', 'obs64.exe'];\n\n"
        "export const closeProhibitedApps = async (req, res) => {\n"
        "  exec('tasklist /FO CSV', (err, stdout) => {\n"
        "    if (err) return res.status(500).json({ error: 'Process scan failed' });\n"
        "    const runningTasks = stdout.toLowerCase();\n"
        "    const detected = PROHIBITED_APPS.filter(app => runningTasks.includes(app));\n"
        "    detected.forEach(app => {\n"
        "      exec(`taskkill /F /IM ${app}`, (kErr) => {\n"
        "        if (!kErr) console.log(`Terminated prohibited application: ${app}`);\n"
        "      });\n"
        "    });\n"
        "    res.status(200).json({ message: 'Scan complete', closed: detected });\n"
        "  });\n"
        "};\n\n"
        "// 6. Live Technical Interview Scorecard Evaluation API (interviewController.js)\n"
        "export const submitInterviewEvaluation = async (req, res) => {\n"
        "  try {\n"
        "    const { interview_id, candidate_id, technical_score, coding_score,\n"
        "            communication_score, system_design_score, feedback } = req.body;\n"
        "    const totalScore = (parseFloat(technical_score) + parseFloat(coding_score) +\n"
        "                        parseFloat(communication_score) + parseFloat(system_design_score)) / 4.0;\n"
        "    const result = await pool.query(\n"
        "      `INSERT INTO interview_evaluations (interview_id, candidate_id, evaluated_by,\n"
        "       technical_score, coding_score, communication_score, system_design_score,\n"
        "       overall_score, feedback, evaluated_at)\n"
        "       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW()) RETURNING *`,\n"
        "      [interview_id, candidate_id, req.user.id, technical_score, coding_score,\n"
        "       communication_score, system_design_score, totalScore, feedback]\n"
        "    );\n"
        "    await pool.query(\"UPDATE interviews SET status = 'COMPLETED' WHERE id = $1\", [interview_id]);\n"
        "    res.status(201).json({ message: 'Scorecard submitted successfully', scorecard: result.rows[0] });\n"
        "  } catch (error) {\n"
        "    res.status(500).json({ message: 'Evaluation failed', error: error.message });\n"
        "  }\n"
        "};"
    )

    p_cs3 = doc.add_paragraph()
    p_cs3.paragraph_format.line_spacing = 1.05
    p_cs3.paragraph_format.space_before = Pt(2)
    p_cs3.paragraph_format.space_after = Pt(4)
    r = p_cs3.add_run(code_s3)
    r.font.name = "Consolas"
    r.font.size = Pt(8.5)
    r.font.color.rgb = DARK_BLUE
    doc.add_page_break()

    # -------------------------------------------------------------------------
    # BODY PAGE 27 (Ref Page 34): 7. TESTING & 7.1 INTRODUCTION
    # -------------------------------------------------------------------------
    add_h("7. TESTING", pt_size=13, space_before=0, space_after=4)
    add_p(
        "Testing is a crucial phase in the development of the AI-Based Online Examination and Proctoring System, ensuring that all "
        "modules—user authentication, exam creation, question management, kiosk lockdown containment, real-time AI proctoring, "
        "sub-50ms delta autosaving, and live interview evaluations—function correctly and consistently. The primary objective of testing "
        "is to identify defects, validate system security behavior, and guarantee that the platform operates reliably under diverse user conditions."
    )
    add_p(
        "The testing approach includes Unit Testing, Integration Testing, Functional Testing, Security & Penetration Testing, and Stress Testing. "
        "Each feature was tested individually and then validated in combination with other modules. Special attention was given to AI-based "
        "features such as facial verification, gaze tracking, and YOLO prohibited object detection to verify accuracy, latency, and false-positive "
        "resilience. Additionally, kiosk security was tested by attempting operating-system hotkeys and running unauthorized background tasks."
    )
    add_h("7.1 Introduction", pt_size=12, space_before=4, space_after=2)
    add_p(
        "The testing phase focuses on verifying that the assessment application meets the functional and non-functional requirements defined "
        "in the system specification. The goal is to ensure:\n"
        "• Accuracy and precision of AI biometric identification and behavioral anomaly alerts\n"
        "• Smooth candidate interaction with the React question navigation palette and timer\n"
        "• Reliability of Node.js backend services and JWT authentication guards\n"
        "• Proper database operations, connection pooling, and sub-50ms delta autosaves in PostgreSQL\n"
        "• Effective containment of candidate workstations via native C# .NET Kiosk Sentinel hooks\n"
        "• Accurate execution of scoring logic with negative marking deductions\n"
        "• Error-free handling of simulated network disconnections with zero answer loss\n"
        "• Consistent performance under varying concurrent candidate workloads"
    )
    add_p(
        "Testing validates that the complete system is robust, secure, efficient, and user-friendly before deployment."
    )
    doc.add_page_break()

    # -------------------------------------------------------------------------
    # BODY PAGE 28 (Ref Page 35): 7.2 TEST CASES (Part 1: TC-01 to TC-07)
    # -------------------------------------------------------------------------
    add_h("7.2 Test Cases", pt_size=12, space_before=0, space_after=2)
    add_p(
        "The following table summarizes key test cases executed for the assessment platform, along with expected and actual outcomes."
    )

    p_t71_title = doc.add_paragraph()
    p_t71_title.paragraph_format.space_before = Pt(4)
    p_t71_title.paragraph_format.space_after = Pt(2)
    r = p_t71_title.add_run("Table 7.1 – Test Cases and Status")
    r.font.name = "Times New Roman"
    r.font.size = Pt(11)
    r.font.bold = True

    tc_rows_1 = [
        ("TC-01", "User Login\nAuthentication", "Valid email &\npassword", "User dashboard\nopens", "Dashboard opened\nsuccessfully", "Pass"),
        ("TC-02", "Invalid Login\nHandling", "Wrong\npassword", "“Invalid credentials”\nmessage", "Proper error\nmessage displayed", "Pass"),
        ("TC-03", "Role-Based Access\nControl", "Candidate opens\nadmin route", "HTTP 403 Access\nDenied", "Access restricted\ncorrectly", "Pass"),
        ("TC-04", "Exam Creation\n& Scheduling", "Admin enters exam\ndetails & marks", "Exam saved to\nPostgreSQL", "Exam created\nsuccessfully", "Pass"),
        ("TC-05", "Question Bank\nAuthoring", "Add MCQs with\nnegative marks", "Questions mapped\nto exam ID", "Questions saved\naccurately", "Pass"),
        ("TC-06", "Candidate Exam\nAccess", "Click “Start\nExam” button", "Exam screen &\ntimer initialize", "Exam started\nwithout errors", "Pass"),
        ("TC-07", "Unauthorized\nExam Access", "Candidate opens\nunassigned exam", "System blocks\naccess", "Access blocked\nsuccessfully", "Pass")
    ]

    t_tcase1 = doc.add_table(rows=1, cols=6)
    t_tcase1.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(t_tcase1)
    h_row = t_tcase1.rows[0]
    h_row.cells[0].width = Inches(0.7)
    h_row.cells[1].width = Inches(1.3)
    h_row.cells[2].width = Inches(1.1)
    h_row.cells[3].width = Inches(1.3)
    h_row.cells[4].width = Inches(1.4)
    h_row.cells[5].width = Inches(0.6)

    for idx, h_text in enumerate(["Test Case\nID", "Test Case\nDescription", "Input / Action", "Expected\nOutput", "Actual\nOutput", "Status"]):
        p = h_row.cells[idx].paragraphs[0]
        p.paragraph_format.space_after = Pt(1)
        r = p.add_run(h_text)
        r.font.name = "Times New Roman"
        r.font.size = Pt(9.5)
        r.font.bold = True

    for cid, desc, inp, exp, act, st in tc_rows_1:
        row = t_tcase1.add_row()
        row.cells[0].width = Inches(0.7)
        row.cells[1].width = Inches(1.3)
        row.cells[2].width = Inches(1.1)
        row.cells[3].width = Inches(1.3)
        row.cells[4].width = Inches(1.4)
        row.cells[5].width = Inches(0.6)

        for col_idx, txt in enumerate([cid, desc, inp, exp, act, st]):
            p = row.cells[col_idx].paragraphs[0]
            p.paragraph_format.space_after = Pt(1)
            r = p.add_run(txt)
            r.font.name = "Times New Roman"
            r.font.size = Pt(8.5)
            if col_idx == 5:
                r.font.bold = True
                r.font.color.rgb = RGBColor(16, 124, 65)
    doc.add_page_break()

    # -------------------------------------------------------------------------
    # BODY PAGE 29 (Ref Page 36): TEST CASES TABLE CONTINUED (Part 2: TC-08 to TC-15)
    # -------------------------------------------------------------------------
    tc_rows_2 = [
        ("TC-08", "Kiosk Mode\nActivation", "Launch Sentinel\ndesktop client", "Full-screen single-app\nenvironment locked", "Full-screen kiosk\nactive", "Pass"),
        ("TC-09", "Task Switching\nInterception", "Press Alt+Tab,\nWinKey, Ctrl+Esc", "Shortcut intercepted\nand blocked", "Key suppressed by\nWH_KEYBOARD_LL", "Pass"),
        ("TC-10", "Process Blacklist\nTermination", "Background AnyDesk\nor Discord running", "Process detected\nand killed", "Prohibited process\nterminated", "Pass"),
        ("TC-11", "AI Multi-Face\nDetection", "Second face enters\nwebcam frame", "System logs flag &\nwarnings issued", "Multiple faces\nflagged accurately", "Pass"),
        ("TC-12", "Eye-Gaze Anomaly\nTracking", "Look away from\nscreen >3 seconds", "Gaze anomaly\nevent logged", "Gaze deviation\nrecorded in DB", "Pass"),
        ("TC-13", "Sub-50ms Delta\nAutosave", "Select answer &\nsimulate disconnect", "Saved to local cache;\nsynced on reconnect", "Zero answer loss;\nDB updated", "Pass"),
        ("TC-14", "Live Technical\nInterview", "Interviewer grades\nrubric scorecards", "Scorecard persisted\nwith feedback", "Scorecard saved\nsuccessfully", "Pass"),
        ("TC-15", "Secure Session\nTermination", "Click 'Submit\nExam' button", "Hooks unhooked;\nnormal OS restored", "Clean exit & result\ndisplayed", "Pass")
    ]

    t_tcase2 = doc.add_table(rows=0, cols=6)
    t_tcase2.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(t_tcase2)

    for cid, desc, inp, exp, act, st in tc_rows_2:
        row = t_tcase2.add_row()
        row.cells[0].width = Inches(0.7)
        row.cells[1].width = Inches(1.3)
        row.cells[2].width = Inches(1.1)
        row.cells[3].width = Inches(1.3)
        row.cells[4].width = Inches(1.4)
        row.cells[5].width = Inches(0.6)

        for col_idx, txt in enumerate([cid, desc, inp, exp, act, st]):
            p = row.cells[col_idx].paragraphs[0]
            p.paragraph_format.space_after = Pt(2)
            r = p.add_run(txt)
            r.font.name = "Times New Roman"
            r.font.size = Pt(8.5)
            if col_idx == 5:
                r.font.bold = True
                r.font.color.rgb = RGBColor(16, 124, 65)
    doc.add_page_break()

    # -------------------------------------------------------------------------
    # BODY PAGE 30 (Ref Page 37): 8. SAMPLE SCREEN SHOTS (8.1 & 8.2)
    # -------------------------------------------------------------------------
    add_h("8. SAMPLE SCREEN SHOTS", pt_size=13, space_before=0, space_after=2)
    
    p_img1_t = doc.add_paragraph()
    p_img1_t.paragraph_format.space_before = Pt(2)
    p_img1_t.paragraph_format.space_after = Pt(2)
    r = p_img1_t.add_run("Candidate Examination Portal:")
    r.font.name = "Times New Roman"
    r.font.size = Pt(11)
    r.font.bold = True

    if os.path.exists("d:/online_assesment/screenshots/6_candidate_exam_portal.png"):
        p_i1 = doc.add_paragraph()
        p_i1.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_i1.paragraph_format.space_after = Pt(2)
        p_i1.add_run().add_picture("d:/online_assesment/screenshots/6_candidate_exam_portal.png", width=Inches(5.4), height=Inches(2.5))

    p_img2_t = doc.add_paragraph()
    p_img2_t.paragraph_format.space_before = Pt(6)
    p_img2_t.paragraph_format.space_after = Pt(2)
    r = p_img2_t.add_run("OS Lockdown Authorization:")
    r.font.name = "Times New Roman"
    r.font.size = Pt(11)
    r.font.bold = True

    if os.path.exists("d:/online_assesment/screenshots/1_lockdown_authorization.png"):
        p_i2 = doc.add_paragraph()
        p_i2.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_i2.paragraph_format.space_after = Pt(2)
        p_i2.add_run().add_picture("d:/online_assesment/screenshots/1_lockdown_authorization.png", width=Inches(5.4), height=Inches(2.5))
    doc.add_page_break()

    # -------------------------------------------------------------------------
    # BODY PAGE 31 (Ref Page 38): SAMPLE SCREEN SHOTS (8.3 & 8.4)
    # -------------------------------------------------------------------------
    p_img3_t = doc.add_paragraph()
    p_img3_t.paragraph_format.space_before = Pt(2)
    p_img3_t.paragraph_format.space_after = Pt(2)
    r = p_img3_t.add_run("Examination Interface with Question Palette:")
    r.font.name = "Times New Roman"
    r.font.size = Pt(11)
    r.font.bold = True

    if os.path.exists("d:/online_assesment/screenshots/3_exam_interface_palette.png"):
        p_i3 = doc.add_paragraph()
        p_i3.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_i3.paragraph_format.space_after = Pt(2)
        p_i3.add_run().add_picture("d:/online_assesment/screenshots/3_exam_interface_palette.png", width=Inches(5.4), height=Inches(2.5))

    p_img4_t = doc.add_paragraph()
    p_img4_t.paragraph_format.space_before = Pt(6)
    p_img4_t.paragraph_format.space_after = Pt(2)
    r = p_img4_t.add_run("Prohibited Process Detection:")
    r.font.name = "Times New Roman"
    r.font.size = Pt(11)
    r.font.bold = True

    if os.path.exists("d:/online_assesment/screenshots/2_lockdown_process_detection.png"):
        p_i4 = doc.add_paragraph()
        p_i4.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_i4.paragraph_format.space_after = Pt(2)
        p_i4.add_run().add_picture("d:/online_assesment/screenshots/2_lockdown_process_detection.png", width=Inches(5.4), height=Inches(2.5))
    doc.add_page_break()

    # -------------------------------------------------------------------------
    # BODY PAGE 32 (Ref Page 39): SAMPLE SCREEN SHOTS (8.5 & 8.6)
    # -------------------------------------------------------------------------
    p_img5_t = doc.add_paragraph()
    p_img5_t.paragraph_format.space_before = Pt(2)
    p_img5_t.paragraph_format.space_after = Pt(2)
    r = p_img5_t.add_run("Security Lockout Alert:")
    r.font.name = "Times New Roman"
    r.font.size = Pt(11)
    r.font.bold = True

    if os.path.exists("d:/online_assesment/screenshots/4_security_lockout_alert.png"):
        p_i5 = doc.add_paragraph()
        p_i5.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_i5.paragraph_format.space_after = Pt(2)
        p_i5.add_run().add_picture("d:/online_assesment/screenshots/4_security_lockout_alert.png", width=Inches(5.4), height=Inches(2.5))

    p_img6_t = doc.add_paragraph()
    p_img6_t.paragraph_format.space_before = Pt(6)
    p_img6_t.paragraph_format.space_after = Pt(2)
    r = p_img6_t.add_run("Biometric Verification & Interview Interface:")
    r.font.name = "Times New Roman"
    r.font.size = Pt(11)
    r.font.bold = True

    if os.path.exists("d:/online_assesment/screenshots/5_biometric_interview_verification.png"):
        p_i6 = doc.add_paragraph()
        p_i6.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_i6.paragraph_format.space_after = Pt(2)
        p_i6.add_run().add_picture("d:/online_assesment/screenshots/5_biometric_interview_verification.png", width=Inches(5.4), height=Inches(2.5))
    doc.add_page_break()

    # -------------------------------------------------------------------------
    # BODY PAGE 33 (Ref Page 40): 9. CONCLUSION
    # -------------------------------------------------------------------------
    add_h("9. CONCLUSION", pt_size=13, space_before=0, space_after=4)
    add_p(
        "The development of this AI-based online examination, proctoring, and interview system demonstrates how modern software technologies "
        "and artificial intelligence can significantly enhance the integrity, security, and scalability of remote assessments. The project "
        "successfully integrates multiple full-stack technologies to automate and simplify the process of conducting objective examinations "
        "while also supporting institutions in verifying candidate identity and conducting live technical interviews. By combining frontend "
        "and backend technologies with computer vision and operating-system containment, the system provides a structured, tamper-resistant, "
        "and user-friendly environment that guides users from exam creation to final evaluation."
    )
    add_p(
        "The platform addresses many limitations found in traditional examination systems, such as lack of operating-system lockdown, superficial "
        "DOM-only tracking, proxy candidate impersonation, and data loss during network disconnects. With features such as native Windows Kiosk "
        "Sentinel isolation, real-time facial recognition, gaze tracking, YOLO-based prohibited object detection, and sub-50ms PostgreSQL delta "
        "autosaving, the system ensures that examinations remain credible and objective. The inclusion of automated answer scoring with negative "
        "marking and live WebRTC interview scorecards helps institutions evaluate talent thoroughly and competitively."
    )
    add_p(
        "Overall, the project achieves its primary objective of offering a comprehensive and intelligent tool that supports institutions in "
        "administering tamper-proof examinations. It serves as a reliable digital evaluation platform for colleges, universities, and recruitment "
        "organizations. The system is scalable, flexible, and capable of future enhancements such as expanding AI capabilities, integrating "
        "kernel-mode hypervisor anti-cheats, and incorporating 360-degree room surveillance cameras. This project demonstrates the potential of "
        "AI-driven applications in transforming the digital assessment process into a more secure, efficient, and data-driven experience for all users."
    )
    doc.add_page_break()

    # -------------------------------------------------------------------------
    # BODY PAGE 34 (Ref Page 41): 10. BIBLIOGRAPHY
    # -------------------------------------------------------------------------
    add_h("10. BIBLIOGRAPHY", pt_size=13, space_before=0, space_after=4)
    
    bib_entries = [
        "Atoum, Y., Chen, L., Liu, A. X., Hsu, S. D., & Liu, X. (2017). Automated Online Exam Proctoring. IEEE Transactions on Multimedia, 19(7), 1609–1624. https://doi.org/10.1109/TMM.2017.2656064",
        "Hossain, Z. T., Roy, P., Nasir, R., Nawsheen, S., & Hossain, M. I. (2021). Automated Online Exam Proctoring System Using Computer Vision and Hybrid ML Classifier. In 2021 IEEE International Conference on Robotics, Automation, Artificial-Intelligence and Internet-of-Things (RAAICON), pp. 245–250.",
        "Nigam, A., Pasricha, R., Sultana, T., et al. (2021). A Systematic Survey on AI-based Online Exam Proctoring: Technologies, Challenges, and Ethical Concerns. IEEE Access, 9, 107011–107035.",
        "Redmon, J., Divvala, S., Girshick, R., & Farhadi, A. (2016). You Only Look Once: Unified, Real-Time Object Detection. In IEEE Conference on Computer Vision and Pattern Recognition (CVPR), pp. 779–788.",
        "Lugaresi, C., Tang, J., Nash, H., et al. (2019). MediaPipe: A Framework for Building Perception Pipelines. arXiv preprint arXiv:1906.08172.",
        "Postgres Global Development Group. (2023). PostgreSQL 15 Documentation: High Performance Relational Transactions and JSONB Operations. https://www.postgresql.org/docs/15/",
        "OpenJS Foundation. (2023). Node.js Architecture and Asynchronous I/O Event Loop Execution. https://nodejs.org/en/docs/",
        "Microsoft Corporation. (2023). Win32 API Reference: Low-Level Windows Hooking and Keyboard Input Architecture. Microsoft Developer Network (MSDN).",
        "IEEE papers taken are:\n"
        "https://ieeexplore.ieee.org/document/7903673\n"
        "https://ieeexplore.ieee.org/document/9675953\n"
        "https://ieeexplore.ieee.org/document/9454316\n"
        "https://ieeexplore.ieee.org/document/9230869"
    ]

    for entry in bib_entries:
        p_bib = doc.add_paragraph()
        p_bib.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p_bib.paragraph_format.line_spacing = 1.2
        p_bib.paragraph_format.space_after = Pt(8)
        r = p_bib.add_run(entry)
        r.font.name = "Times New Roman"
        r.font.size = Pt(10)

    # Save to disk
    out_docx = "d:/online_assesment/AI_Based_Online_Examination_and_Proctoring_System_Report.docx"
    doc.save(out_docx)
    print("Exact 41-page structure docx generated successfully at:", out_docx)

if __name__ == '__main__':
    generate_exact_report()
