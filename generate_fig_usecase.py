import matplotlib.pyplot as plt
import matplotlib.patches as patches
from PIL import Image
import os

os.makedirs('d:/online_assesment/diagrams', exist_ok=True)

# Common styling
plt.rcParams['font.family'] = 'sans-serif'
plt.rcParams['font.sans-serif'] = ['DejaVu Sans', 'Arial', 'Helvetica']

# -------------------------------------------------------------
# 1. USE CASE DIAGRAM (Fig 4.1)
# -------------------------------------------------------------
fig, ax = plt.subplots(figsize=(10, 8), dpi=300)
ax.set_xlim(0, 100)
ax.set_ylim(0, 100)
ax.axis('off')

# System Boundary Box
sys_box = patches.FancyBboxPatch((22, 5), 56, 90, boxstyle="round,pad=1,rounding_size=2",
                                 facecolor="#F8FAFC", edgecolor="#1E3A8A", linewidth=2)
ax.add_patch(sys_box)
ax.text(50, 92, "AI-Based Online Assessment & Interview System", fontsize=11, fontweight='bold',
        ha='center', va='center', color="#1E3A8A")

# Actors (Left: Candidate & Interviewer; Right: Admin)
def draw_actor(x, y, label, role_color="#0F172A"):
    # Head
    circle = patches.Circle((x, y), 2.2, facecolor="#E2E8F0", edgecolor=role_color, linewidth=1.8)
    ax.add_patch(circle)
    # Body
    ax.plot([x, x], [y-2.2, y-6.5], color=role_color, lw=2)
    # Arms
    ax.plot([x-3, x+3], [y-4, y-4], color=role_color, lw=2)
    # Legs
    ax.plot([x, x-2.5], [y-6.5, y-10.5], color=role_color, lw=2)
    ax.plot([x, x+2.5], [y-6.5, y-10.5], color=role_color, lw=2)
    # Label
    ax.text(x, y-13, label, fontsize=9.5, fontweight='bold', ha='center', color=role_color)

draw_actor(10, 78, "Candidate", "#1E40AF")
draw_actor(10, 32, "Interviewer", "#0D9488")
draw_actor(90, 55, "Administrator", "#B91C1C")

# Use Cases
use_cases = [
    (38, 85, "Secure Login & Biometric Auth"),
    (62, 85, "Enter Kiosk Lockdown Mode"),
    (38, 72, "Attempt Scheduled Exam"),
    (62, 72, "Auto-Save Answers (PostgreSQL)"),
    (50, 59, "AI Proctoring (Face/Gaze/YOLO)"),
    (38, 46, "Submit Examination"),
    (62, 46, "View Results & Scorecard"),
    (38, 33, "Schedule & Join Technical Interview"),
    (62, 33, "Conduct Live WebRTC Evaluation"),
    (50, 20, "Submit Structured Candidate Scorecard"),
    (38, 10, "Create Exam & Author Questions"),
    (62, 10, "Monitor Audit Logs & Terminate Session")
]

for (x, y, text) in use_cases:
    ellipse = patches.Ellipse((x, y), 20, 7, facecolor="#FFFFFF", edgecolor="#2563EB", linewidth=1.5)
    ax.add_patch(ellipse)
    ax.text(x, y, text, fontsize=7.5, ha='center', va='center', color="#0F172A", fontweight='semibold')

# Connector Lines
# Candidate connects to
cand_targets = [(38, 85), (62, 85), (38, 72), (62, 72), (50, 59), (38, 46), (62, 46), (38, 33)]
for tx, ty in cand_targets:
    ax.plot([12, tx-9], [74, ty], color="#64748B", linestyle="--", linewidth=1)

# Interviewer connects to
int_targets = [(38, 85), (38, 33), (62, 33), (50, 20), (62, 46)]
for tx, ty in int_targets:
    ax.plot([12, tx-9], [30, ty], color="#0D9488", linestyle="--", linewidth=1)

# Admin connects to
adm_targets = [(38, 85), (50, 59), (62, 46), (38, 10), (62, 10), (38, 72)]
for tx, ty in adm_targets:
    ax.plot([88, tx+9], [53, ty], color="#B91C1C", linestyle="--", linewidth=1)

plt.tight_layout()
plt.savefig('d:/online_assesment/diagrams/fig_4_1_usecase.png', dpi=300, bbox_inches='tight')
plt.close()
print("Fig 4.1 generated.")
