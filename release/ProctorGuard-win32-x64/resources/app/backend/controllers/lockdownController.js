const path = require("path");
const fs = require("fs");
const child_process = require("child_process");
const pool = require("../db");

// Comprehensive Prohibited Applications Policy
// Comprehensive Prohibited Applications Policy (Targeting Unauthorized Candidate Apps)
const PROHIBITED_APP_DEFINITIONS = [
  // Remote desktop & Screen share tools
  { key: "anydesk", exes: ["anydesk.exe"], name: "AnyDesk Remote Desktop", category: "Remote Access" },
  { key: "teamviewer", exes: ["teamviewer.exe", "teamviewer_service.exe"], name: "TeamViewer", category: "Remote Access" },
  { key: "vncviewer", exes: ["vncviewer.exe", "tvnserver.exe"], name: "VNC Viewer", category: "Remote Access" },
  { key: "ultraviewer", exes: ["ultraviewer.exe", "ultraviewer_service.exe"], name: "UltraViewer", category: "Remote Access" },
  { key: "rustdesk", exes: ["rustdesk.exe"], name: "RustDesk", category: "Remote Access" },
  { key: "ammyy", exes: ["ammyy.exe", "aa_v3.exe"], name: "Ammyy Admin", category: "Remote Access" },
  { key: "parsec", exes: ["parsec.exe"], name: "Parsec Remote Access", category: "Remote Access" },
  { key: "logmein", exes: ["logmein.exe"], name: "LogMeIn", category: "Remote Access" },
  { key: "mstsc", exes: ["mstsc.exe"], name: "Remote Desktop (RDP)", category: "Remote Access" },
  { key: "quickassist", exes: ["quickassist.exe"], name: "Windows Quick Assist", category: "Remote Access" },

  // Screen recording & Screenshots
  { key: "snippingtool", exes: ["snippingtool.exe", "screenclippinghost.exe"], name: "Snipping Tool / Screen Clipper", category: "Screen Capture" },
  { key: "obs", exes: ["obs64.exe", "obs32.exe", "obs.exe"], name: "OBS Studio Screen Recorder", category: "Screen Capture" },
  { key: "camtasia", exes: ["camtasiastudio.exe", "camtasia.exe"], name: "Camtasia Recorder", category: "Screen Capture" },
  { key: "bandicam", exes: ["bdcam.exe"], name: "Bandicam", category: "Screen Capture" },
  { key: "sharex", exes: ["sharex.exe"], name: "ShareX Capture", category: "Screen Capture" },
  { key: "lightshot", exes: ["lightshot.exe"], name: "Lightshot Screenshot", category: "Screen Capture" },

  // Communication & Chat
  { key: "discord", exes: ["discord.exe"], name: "Discord", category: "Messaging" },
  { key: "slack", exes: ["slack.exe"], name: "Slack", category: "Messaging" },
  { key: "zoom", exes: ["zoom.exe"], name: "Zoom Meetings", category: "Video Conferencing" },
  { key: "skype", exes: ["skype.exe"], name: "Skype", category: "Video Conferencing" },
  { key: "teams", exes: ["teams.exe", "ms-teams.exe"], name: "Microsoft Teams", category: "Video Conferencing" },
  { key: "telegram", exes: ["telegram.exe"], name: "Telegram", category: "Messaging" },
  { key: "whatsapp", exes: ["whatsapp.exe"], name: "WhatsApp", category: "Messaging" },

  // Developer Tools & Code Editors
  { key: "antigravity", exes: ["antigravity.exe"], name: "Google Antigravity IDE", category: "Development IDE", isDevApp: true },
  { key: "code", exes: ["code.exe"], name: "Visual Studio Code", category: "Code Editor", isDevApp: true },
  { key: "cursor", exes: ["cursor.exe"], name: "Cursor AI Editor", category: "Code Editor", isDevApp: true },
  { key: "windsurf", exes: ["windsurf.exe"], name: "Windsurf Editor", category: "Code Editor", isDevApp: true },
  { key: "devenv", exes: ["devenv.exe"], name: "Visual Studio", category: "IDE", isDevApp: true },
  { key: "pycharm", exes: ["pycharm64.exe", "pycharm.exe"], name: "PyCharm IDE", category: "IDE", isDevApp: true },
  { key: "idea", exes: ["idea64.exe", "idea.exe"], name: "IntelliJ IDEA", category: "IDE", isDevApp: true },
  { key: "notepadplus", exes: ["notepad++.exe"], name: "Notepad++", category: "Text Editor", isDevApp: true },
  { key: "sublime", exes: ["sublime_text.exe"], name: "Sublime Text", category: "Text Editor", isDevApp: true },
  { key: "wireshark", exes: ["wireshark.exe"], name: "Wireshark Packet Sniffer", category: "Network Sniffer" },
  { key: "fiddler", exes: ["fiddler.exe"], name: "Fiddler Proxy", category: "Network Sniffer" },

  // Office & Productivity & AI
  { key: "winword", exes: ["winword.exe"], name: "Microsoft Word", category: "Document Editor" },
  { key: "excel", exes: ["excel.exe"], name: "Microsoft Excel", category: "Spreadsheet" },
  { key: "powerpnt", exes: ["powerpnt.exe"], name: "Microsoft PowerPoint", category: "Presentation" },
  { key: "onenote", exes: ["onenote.exe", "onenotem.exe"], name: "Microsoft OneNote", category: "Notes" },
  { key: "chatgpt", exes: ["chatgpt.exe", "chatgpt classic.exe"], name: "ChatGPT Desktop App", category: "AI Assistant" },
  { key: "copilot", exes: ["copilotapp.exe", "copilotapphost.exe"], name: "Microsoft Copilot", category: "AI Assistant" },

  // Web Browsers (Strictly prohibited during desktop exam lockdown)
  { key: "chrome", exes: ["chrome.exe"], name: "Google Chrome", category: "Web Browser", isBrowser: true },
  { key: "edge", exes: ["msedge.exe"], name: "Microsoft Edge", category: "Web Browser", isBrowser: true },
  { key: "firefox", exes: ["firefox.exe"], name: "Mozilla Firefox", category: "Web Browser", isBrowser: true },
  { key: "brave", exes: ["brave.exe"], name: "Brave Browser", category: "Web Browser", isBrowser: true },
  { key: "opera", exes: ["opera.exe"], name: "Opera Browser", category: "Web Browser", isBrowser: true },
  { key: "vivaldi", exes: ["vivaldi.exe"], name: "Vivaldi Browser", category: "Web Browser", isBrowser: true },
  { key: "tor", exes: ["tor.exe", "firefox.exe"], name: "Tor Browser", category: "Web Browser", isBrowser: true },
];

// System processes that MUST NEVER be killed or flagged (Only Windows OS core & exam runner)
const PROTECTED_SYSTEM_PROCESSES = new Set([
  "node.exe",
  "cmd.exe",
  "powershell.exe",
  "pwsh.exe",
  "conhost.exe",
  "electron.exe",
  "proctorguard.exe",
  "lockdownclient.exe",
  "system",
  "svchost.exe",
  "explorer.exe",
  "taskmgr.exe",
  "postgres.exe",
  "dwm.exe",
  "runtimebroker.exe",
  "smss.exe",
  "csrss.exe",
  "wininit.exe",
  "services.exe",
  "lsass.exe",
  "winlogon.exe",
  "fontdrvhost.exe",
]);

const DEFAULT_PROHIBITED_PROCESSES = PROHIBITED_APP_DEFINITIONS.map(a => a.exes[0].replace(".exe", ""));

// Helper: Get list of running process image names (lowercase)
function getRunningProcessList() {
  return new Promise((resolve) => {
    if (process.platform !== "win32") {
      return resolve([]);
    }
    child_process.execFile("tasklist", ["/FO", "CSV", "/NH"], { maxBuffer: 10 * 1024 * 1024 }, (err, stdout) => {
      if (err || !stdout) return resolve([]);
      const lines = stdout.split(/\r?\n/);
      const set = new Set();
      for (const line of lines) {
        if (!line.trim()) continue;
        const match = line.match(/^"([^"]+)"/);
        if (match && match[1]) {
          set.add(match[1].toLowerCase());
        }
      }
      resolve(Array.from(set));
    });
  });
}

// Helper: Collect ancestor PIDs of the current backend Node process so we NEVER kill ourselves
function getBackendAncestorPids() {
  return new Promise((resolve) => {
    if (process.platform !== "win32") {
      return resolve(new Set([process.pid]));
    }
    const psScript = `
      $procs = @{}
      Get-CimInstance Win32_Process | ForEach-Object { $procs[[int]$_.ProcessId] = [int]$_.ParentProcessId }
      $ancestors = New-Object System.Collections.Generic.List[int]
      $cur = ${process.pid}
      for ($i = 0; $i -lt 15 -and $cur -gt 0; $i++) {
        $ancestors.Add($cur) | Out-Null
        if ($procs.ContainsKey($cur)) { $cur = $procs[$cur] } else { break }
      }
      $ancestors -join ','
    `;
    child_process.execFile("powershell", ["-NoProfile", "-Command", psScript], { timeout: 4000 }, (err, stdout) => {
      const pids = new Set([process.pid]);
      if (!err && stdout) {
        for (const part of stdout.trim().split(",")) {
          const n = parseInt(part.trim(), 10);
          if (!isNaN(n) && n > 0) pids.add(n);
        }
      }
      resolve(pids);
    });
  });
}

// Helper: Get PIDs for an image name (e.g. msedge.exe)
function getPidsForExe(exeName) {
  return new Promise((resolve) => {
    if (process.platform !== "win32") return resolve([]);
    child_process.execFile(
      "tasklist",
      ["/FO", "CSV", "/NH", "/FI", `IMAGENAME eq ${exeName}`],
      { timeout: 3500 },
      (err, stdout) => {
        if (err || !stdout) return resolve([]);
        const pids = [];
        for (const line of stdout.split(/\r?\n/)) {
          const cols = line.match(/"([^"]*)"/g);
          if (cols && cols.length >= 2) {
            const img = cols[0].replace(/"/g, "").toLowerCase();
            const pid = parseInt(cols[1].replace(/"/g, ""), 10);
            if (img === exeName.toLowerCase() && !isNaN(pid) && pid > 0) {
              pids.push(pid);
            }
          }
        }
        resolve(pids);
      }
    );
  });
}

// Safely terminate a single executable without killing the backend's own ancestor chain
async function safelyKillProcess(exeName, ancestorPids = new Set([process.pid])) {
  const lower = exeName.toLowerCase();
  if (PROTECTED_SYSTEM_PROCESSES.has(lower)) {
    return { exe: exeName, success: false, reason: "Protected system process" };
  }

  const pids = await getPidsForExe(exeName);
  if (pids.length === 0) {
    return { exe: exeName, success: true };
  }

  const containsAncestor = pids.some((pid) => ancestorPids.has(pid));
  const killablePids = pids.filter((pid) => !ancestorPids.has(pid));

  if (containsAncestor) {
    // Wait: if this app (e.g. Antigravity IDE) is literally the parent hosting our backend process,
    // killing it with /T would destroy the backend mid-request. Only terminate non-ancestor helper PIDs or report safely.
    return {
      exe: exeName,
      success: false,
      reason: "Currently hosting the active backend server; enable 'Dev Mode: Ignore IDEs' or run via ProctorGuard.exe standalone.",
    };
  }

  // Tier 1: Fast direct taskkill by Image Name (no /T to avoid unrelated child trees)
  await new Promise((resolve) => {
    child_process.execFile("taskkill", ["/F", "/IM", exeName], { timeout: 3500 }, () => resolve());
  });

  // Check if any PIDs survived
  let remaining = await getPidsForExe(exeName);
  if (remaining.length === 0) {
    return { exe: exeName, success: true };
  }

  // Tier 2: Target remaining PIDs individually with /T + PowerShell Stop-Process fallback
  const safeRemaining = remaining.filter((pid) => !ancestorPids.has(pid));
  if (safeRemaining.length > 0) {
    await new Promise((resolve) => {
      const pidArgs = ["/F", "/T"];
      for (const pid of safeRemaining) {
        pidArgs.push("/PID", String(pid));
      }
      child_process.execFile("taskkill", pidArgs, { timeout: 3500 }, () => {
        const psCmd = `Stop-Process -Id ${safeRemaining.join(",")} -Force -ErrorAction SilentlyContinue`;
        child_process.execFile("powershell", ["-NoProfile", "-Command", psCmd], { timeout: 3500 }, () => resolve());
      });
    });
  }

  return { exe: exeName, success: true };
}

// =======================
// ENVIRONMENT READINESS CHECK (Pre-Exam & Background Polling)
// =======================
const checkEnvironment = async (req, res) => {
  try {
    // Prevent any browser or intermediary proxy caching
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");

    const runningList = await getRunningProcessList();
    const userAgent = (req.headers["user-agent"] || "").toLowerCase();
    const isDesktopApp =
      userAgent.includes("electron") ||
      userAgent.includes("proctorguard") ||
      req.headers["x-desktop-client"] === "true";

    // Strict Mode: When in desktop app or taking exam or checking readiness, ALWAYS check browsers and dev tools
    const explicitNoBrowsers = req.query.include_browsers === "false";
    const checkBrowsers = isDesktopApp || req.query.strict === "true" || !explicitNoBrowsers;
    const ignoreDevApps = req.query.ignore_dev === "true";

    const detectedApps = [];
    for (const app of PROHIBITED_APP_DEFINITIONS) {
      if (app.isBrowser && !checkBrowsers) continue;
      if (app.isDevApp && ignoreDevApps) continue;

      for (const exe of app.exes) {
        const lowerExe = exe.toLowerCase();
        if (PROTECTED_SYSTEM_PROCESSES.has(lowerExe)) continue;

        if (runningList.includes(lowerExe)) {
          detectedApps.push({
            key: app.key,
            name: app.name,
            category: app.category,
            exe,
            isBrowser: !!app.isBrowser,
            isDevApp: !!app.isDevApp,
          });
          break;
        }
      }
    }

    const isSecure = detectedApps.length === 0;

    res.json({
      passed: isSecure,
      isDesktopApp,
      totalProhibited: detectedApps.length,
      openApps: detectedApps,
      message: isSecure
        ? "Environment is secure. All background prohibited applications are closed."
        : `Security Alert: ${detectedApps.length} prohibited application(s) detected (${detectedApps.map(a => a.name).join(", ")}). Close them before accessing the exam.`,
    });
  } catch (err) {
    console.error("Check environment error:", err);
    res.status(500).json({ passed: false, error: err.message });
  }
};

// =======================
// CLOSE PROHIBITED APPLICATIONS (1-Click Safe Terminate)
// =======================
const closeProhibitedApps = async (req, res) => {
  try {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");

    const runningList = await getRunningProcessList();
    const userAgent = (req.headers["user-agent"] || "").toLowerCase();
    const isDesktopApp =
      userAgent.includes("electron") ||
      userAgent.includes("proctorguard") ||
      req.headers["x-desktop-client"] === "true";

    const { skipBrowsers, ignoreDev, closeAll } = req.body || {};
    const toKill = [];

    for (const app of PROHIBITED_APP_DEFINITIONS) {
      if (ignoreDev && app.isDevApp) continue;
      if (!closeAll && skipBrowsers && app.isBrowser && !isDesktopApp) continue;

      for (const exe of app.exes) {
        const lower = exe.toLowerCase();
        if (PROTECTED_SYSTEM_PROCESSES.has(lower)) continue;

        if (runningList.includes(lower)) {
          toKill.push({ app, exe, lower });
        }
      }
    }

    // Collect ancestor PIDs once so backend never terminates its own host tree
    const ancestorPids = await getBackendAncestorPids();

    // Execute kills safely in parallel
    const killResults = await Promise.all(
      toKill.map(({ exe }) => safelyKillProcess(exe, ancestorPids))
    );
    const killNotes = {};
    for (const r of killResults) {
      if (r && r.reason) killNotes[r.exe.toLowerCase()] = r.reason;
    }

    // Allow OS 500ms to clean up terminated process handles
    await new Promise((r) => setTimeout(r, 500));

    // Re-verify actual remaining running processes directly from OS
    const updatedRunning = await getRunningProcessList();
    const closed = [];
    const failed = [];
    const remainingOpen = [];

    for (const { app, exe, lower } of toKill) {
      if (!updatedRunning.includes(lower)) {
        closed.push(`${app.name} (${exe})`);
      } else {
        const note = killNotes[lower] ? ` - ${killNotes[lower]}` : "";
        failed.push(`${app.name} (${exe})${note}`);
      }
    }

    // Find any remaining prohibited apps that are still running
    for (const app of PROHIBITED_APP_DEFINITIONS) {
      if (ignoreDev && app.isDevApp) continue;
      if (!closeAll && skipBrowsers && app.isBrowser && !isDesktopApp) continue;

      for (const exe of app.exes) {
        const lower = exe.toLowerCase();
        if (PROTECTED_SYSTEM_PROCESSES.has(lower)) continue;

        if (updatedRunning.includes(lower)) {
          remainingOpen.push({ name: app.name, category: app.category, exe, isDevApp: !!app.isDevApp });
          break;
        }
      }
    }

    const isSecure = remainingOpen.length === 0;

    res.json({
      success: true,
      passed: isSecure,
      closed,
      failed,
      totalProhibited: remainingOpen.length,
      remainingCount: remainingOpen.length,
      remainingOpen,
      openApps: remainingOpen,
      message: closed.length > 0
        ? `Successfully terminated ${closed.length} application(s).`
        : isSecure
        ? "All prohibited applications closed."
        : `Could not terminate ${failed.length} application(s). Please close them manually.`,
    });
  } catch (err) {
    console.error("Close prohibited apps error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// =======================
// AUTHORIZE LOCKDOWN CLIENT
// =======================
const authorizeClient = async (req, res) => {
  try {
    const { token, client_info } = req.body;

    if (!token) {
      return res.status(400).json({
        authorized: false,
        message: "Launch token is required for lockdown authorization",
      });
    }

    const now = new Date();

    // 1. Check if token belongs to an exam session
    const examSessionRes = await pool.query(
      `SELECT es.*, e.title as exam_title, e.duration_minutes, e.proctoring_level,
              u.name as candidate_name, u.email as candidate_email
       FROM exam_sessions es
       JOIN exams e ON e.id = es.exam_id
       JOIN candidates c ON c.id = es.candidate_id
       JOIN users u ON u.id = c.user_id
       WHERE es.launch_token = $1`,
      [token]
    );

    if (examSessionRes.rows.length > 0) {
      const session = examSessionRes.rows[0];

      if (session.status === "SUBMITTED" || session.status === "COMPLETED") {
        return res.status(400).json({
          authorized: false,
          message: "This exam session has already been submitted",
        });
      }

      if (session.expected_end_at && now > new Date(session.expected_end_at)) {
        return res.status(400).json({
          authorized: false,
          message: "Exam session duration has expired",
        });
      }

      // Mark lockdown verified
      await pool.query(
        `UPDATE exam_sessions
         SET lockdown_verified = true,
             last_heartbeat = $1,
             security_status = 'SECURE'
         WHERE id = $2`,
        [now.toISOString(), session.id]
      );

      // Log proctoring event
      await pool.query(
        `INSERT INTO proctoring_events (exam_session_id, event_type, severity, description, metadata)
         VALUES ($1, 'LOCKDOWN_ESTABLISHED', 'INFO', $2, $3)`,
        [
          session.id,
          "Windows Lockdown Client successfully established authorized kiosk environment",
          JSON.stringify({ client_info: client_info || "Windows Native Kiosk Client", token_auth: true }),
        ]
      );

      return res.json({
        authorized: true,
        session_type: "EXAM",
        session_id: session.id,
        exam_id: session.exam_id,
        title: session.exam_title,
        candidate_name: session.candidate_name,
        candidate_email: session.candidate_email,
        expected_end_at: session.expected_end_at,
        heartbeat_interval_seconds: 10,
        prohibited_processes: DEFAULT_PROHIBITED_PROCESSES,
        target_url: `http://localhost:5173/candidate/exam/${session.id}?lockdown=true&token=${token}`,
        message: "Lockdown authorized. Kiosk mode active.",
      });
    }

    // 2. Check if token belongs to an interview session
    const interviewSessionRes = await pool.query(
      `SELECT ise.*, i.title as interview_title, i.duration_minutes,
              u_cand.name as candidate_name, u_cand.email as candidate_email
       FROM interview_sessions ise
       JOIN interviews i ON i.id = ise.interview_id
       JOIN candidates c ON c.id = i.candidate_id
       JOIN users u_cand ON u_cand.id = c.user_id
       WHERE ise.launch_token = $1`,
      [token]
    );

    if (interviewSessionRes.rows.length > 0) {
      const intSession = interviewSessionRes.rows[0];

      await pool.query(
        `UPDATE interview_sessions
         SET lockdown_verified = true,
             last_heartbeat = $1,
             security_status = 'SECURE'
         WHERE id = $2`,
        [now.toISOString(), intSession.id]
      );

      await pool.query(
        `INSERT INTO proctoring_events (interview_session_id, event_type, severity, description, metadata)
         VALUES ($1, 'LOCKDOWN_ESTABLISHED', 'INFO', $2, $3)`,
        [
          intSession.id,
          "Windows Lockdown Client successfully established interview kiosk environment",
          JSON.stringify({ client_info: client_info || "Windows Native Kiosk Client" }),
        ]
      );

      return res.json({
        authorized: true,
        session_type: "INTERVIEW",
        session_id: intSession.id,
        interview_id: intSession.interview_id,
        title: intSession.interview_title,
        candidate_name: intSession.candidate_name,
        candidate_email: intSession.candidate_email,
        heartbeat_interval_seconds: 10,
        prohibited_processes: DEFAULT_PROHIBITED_PROCESSES,
        target_url: `http://localhost:5173/candidate/interviews/${intSession.interview_id}?lockdown=true&token=${token}`,
        message: "Lockdown authorized for interview room.",
      });
    }

    return res.status(401).json({
      authorized: false,
      message: "Invalid or expired launch token. Please start the session from the web portal.",
    });
  } catch (error) {
    console.error("Lockdown authorize error:", error);
    res.status(500).json({ authorized: false, message: "Authorization failed", error: error.message });
  }
};

// =======================
// SESSION HEARTBEAT
// =======================
const heartbeat = async (req, res) => {
  try {
    const { token, session_id, session_type, status, violations_count } = req.body;
    const now = new Date();

    if (session_type === "INTERVIEW" || (!session_type && !token)) {
      if (session_id) {
        await pool.query(
          "UPDATE interview_sessions SET last_heartbeat = $1 WHERE id = $2",
          [now.toISOString(), session_id]
        );
      }
    } else {
      if (token) {
        await pool.query(
          "UPDATE exam_sessions SET last_heartbeat = $1 WHERE launch_token = $2",
          [now.toISOString(), token]
        );
      } else if (session_id) {
        await pool.query(
          "UPDATE exam_sessions SET last_heartbeat = $1 WHERE id = $2",
          [now.toISOString(), session_id]
        );
      }
    }

    res.json({
      status: "OK",
      acknowledged: true,
      server_time: now.toISOString(),
      action: "CONTINUE",
    });
  } catch (error) {
    console.error("Heartbeat error:", error);
    res.status(500).json({ status: "ERROR", message: error.message });
  }
};

// =======================
// LOG LOCKDOWN SECURITY EVENT
// =======================
const logEvent = async (req, res) => {
  try {
    const {
      session_id,
      interview_session_id,
      token,
      event_type,
      severity,
      description,
      metadata,
    } = req.body;

    let examSessId = session_id;
    let intSessId = interview_session_id;

    if (token && !examSessId && !intSessId) {
      const exRes = await pool.query("SELECT id FROM exam_sessions WHERE launch_token = $1", [token]);
      if (exRes.rows.length > 0) {
        examSessId = exRes.rows[0].id;
      } else {
        const inRes = await pool.query("SELECT id FROM interview_sessions WHERE launch_token = $1", [token]);
        if (inRes.rows.length > 0) intSessId = inRes.rows[0].id;
      }
    }

    const eventSeverity = severity || "MEDIUM";

    await pool.query(
      `INSERT INTO proctoring_events
       (exam_session_id, interview_session_id, event_type, severity, description, metadata)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        examSessId || null,
        intSessId || null,
        event_type || "SECURITY_ALERT",
        eventSeverity,
        description || "Security event detected by Windows Lockdown Client",
        metadata ? (typeof metadata === "string" ? metadata : JSON.stringify(metadata)) : null,
      ]
    );

    // If critical, flag session
    if (eventSeverity === "CRITICAL" || eventSeverity === "HIGH") {
      if (examSessId) {
        await pool.query(
          "UPDATE exam_sessions SET security_status = 'FLAGGED' WHERE id = $1",
          [examSessId]
        );
      }
      if (intSessId) {
        await pool.query(
          "UPDATE interview_sessions SET security_status = 'FLAGGED' WHERE id = $1",
          [intSessId]
        );
      }
    }

    res.json({
      success: true,
      message: "Proctoring violation event logged",
    });
  } catch (error) {
    console.error("Lockdown log event error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// =======================
// COMPLETE LOCKDOWN SESSION
// =======================
const completeLockdown = async (req, res) => {
  try {
    const { token, session_id } = req.body;

    if (token) {
      await pool.query(
        "UPDATE exam_sessions SET lockdown_verified = false WHERE launch_token = $1",
        [token]
      );
      await pool.query(
        "UPDATE interview_sessions SET lockdown_verified = false WHERE launch_token = $1",
        [token]
      );
    } else if (session_id) {
      await pool.query(
        "UPDATE exam_sessions SET lockdown_verified = false WHERE id = $1",
        [session_id]
      );
    }

    res.json({
      success: true,
      message: "Lockdown session finished safely. Client may unlock and exit.",
    });
  } catch (error) {
    console.error("Lockdown complete error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// =======================
// DOWNLOAD LOCKDOWN CLIENT (.EXE)
// =======================
const downloadClient = (req, res) => {
  try {
    const candidates = [
      path.resolve(__dirname, "../../candidate_client/LockdownClient/LockdownClient.exe"),
      path.resolve(__dirname, "../candidate_client/LockdownClient/LockdownClient.exe"),
      "D:\\online_assesment\\candidate_client\\LockdownClient\\LockdownClient.exe"
    ];

    let foundPath = candidates.find((p) => fs.existsSync(p));

    if (!foundPath) {
      return res.status(404).json({
        message: "Lockdown Client executable not found on server. Please build it using csc or contact admin.",
      });
    }

    res.download(foundPath, "LockdownClient.exe");
  } catch (err) {
    console.error("Download client error:", err);
    res.status(500).json({ message: "Failed to download client", error: err.message });
  }
};

// =======================
// LAUNCH LOCAL LOCKDOWN CLIENT DIRECTLY ON WINDOWS
// =======================
const launchLocalClient = (req, res) => {
  try {
    const { token, apiUrl } = req.body;
    const candidates = [
      path.resolve(__dirname, "../../candidate_client/LockdownClient/LockdownClient.exe"),
      path.resolve(__dirname, "../candidate_client/LockdownClient/LockdownClient.exe"),
      "D:\\online_assesment\\candidate_client\\LockdownClient\\LockdownClient.exe"
    ];

    const exePath = candidates.find((p) => fs.existsSync(p));

    if (!exePath) {
      return res.status(404).json({
        success: false,
        message: "LockdownClient.exe not found on disk at " + candidates[0],
      });
    }

    const args = [];
    if (token) args.push(token);
    if (apiUrl) args.push(apiUrl);

    const cp = child_process.spawn(exePath, args, {
      detached: true,
      stdio: "ignore",
      cwd: path.dirname(exePath),
    });

    cp.unref();

    return res.json({
      success: true,
      message: "Lockdown Client launched successfully on your screen!",
      pid: cp.pid,
      token: token || null,
    });
  } catch (err) {
    console.error("Launch local client error:", err);
    return res.status(500).json({
      success: false,
      message: "Failed to automatically launch Lockdown Client: " + err.message,
    });
  }
};

module.exports = {
  authorizeClient,
  heartbeat,
  logEvent,
  completeLockdown,
  downloadClient,
  launchLocalClient,
  checkEnvironment,
  closeProhibitedApps,
  DEFAULT_PROHIBITED_PROCESSES,
  PROHIBITED_APP_DEFINITIONS,
};
