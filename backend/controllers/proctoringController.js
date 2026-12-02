const pool = require("../db");

// =======================
// LOG PROCTORING EVENT (Web & Browser Proctoring)
// =======================
const logProctoringEvent = async (req, res) => {
  try {
    const {
      session_id,
      interview_session_id,
      event_type,
      severity,
      description,
      metadata,
    } = req.body;

    if (!event_type) {
      return res.status(400).json({ message: "event_type is required" });
    }

    const eventSeverity = severity || "INFO";

    const result = await pool.query(
      `INSERT INTO proctoring_events
       (exam_session_id, interview_session_id, event_type, severity, description, metadata)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        session_id || null,
        interview_session_id || null,
        event_type,
        eventSeverity,
        description || `Proctoring alert: ${event_type}`,
        metadata ? (typeof metadata === "string" ? metadata : JSON.stringify(metadata)) : null,
      ]
    );

    if (session_id && (eventSeverity === "HIGH" || eventSeverity === "CRITICAL")) {
      await pool.query(
        "UPDATE exam_sessions SET security_status = 'FLAGGED' WHERE id = $1",
        [session_id]
      ).catch(() => {});
    }

    res.status(201).json({
      message: "Proctoring event recorded",
      event: result.rows[0],
    });
  } catch (error) {
    console.error("Log proctoring event error:", error);
    res.status(500).json({ message: "Failed to record event", error: error.message });
  }
};

// =======================
// GET PROCTORING EVENTS (Admin sees events for exams they created)
// =======================
const getProctoringEvents = async (req, res) => {
  try {
    const queryParams = [];
    let whereClause = "";
    if (req.user.role === "ADMIN") {
      queryParams.push(req.user.id);
      whereClause = "WHERE e.created_by = $1 OR i.interviewer_id = $1";
    }

    const result = await pool.query(
      `SELECT pe.*,
              e.title as exam_title,
              i.title as interview_title,
              u.name as candidate_name,
              u.email as candidate_email
       FROM proctoring_events pe
       LEFT JOIN exam_sessions es ON es.id = pe.exam_session_id
       LEFT JOIN exams e ON e.id = es.exam_id
       LEFT JOIN interview_sessions ise ON ise.id = pe.interview_session_id
       LEFT JOIN interviews i ON i.id = ise.interview_id
       LEFT JOIN candidates c ON (c.id = es.candidate_id OR c.id = ise.candidate_id)
       LEFT JOIN users u ON u.id = c.user_id
       ${whereClause}
       ORDER BY pe.event_time DESC
       LIMIT 100`,
      queryParams
    );

    res.json({
      events: result.rows,
    });
  } catch (error) {
    console.error("Get proctoring events error:", error);
    res.status(500).json({ message: "Failed to fetch proctoring events", error: error.message });
  }
};

// =======================
// GET AUDIT LOGS (Admin sees own logs)
// =======================
const getAuditLogs = async (req, res) => {
  try {
    const queryParams = [];
    let whereClause = "";
    if (req.user.role === "ADMIN") {
      queryParams.push(req.user.id);
      whereClause = "WHERE al.user_id = $1";
    }

    const result = await pool.query(
      `SELECT al.*, u.name as user_name, u.email as user_email, u.role as user_role
       FROM audit_logs al
       LEFT JOIN users u ON u.id = al.user_id
       ${whereClause}
       ORDER BY al.created_at DESC
       LIMIT 100`,
      queryParams
    );

    res.json({
      logs: result.rows,
    });
  } catch (error) {
    console.error("Get audit logs error:", error);
    res.status(500).json({ message: "Failed to fetch audit logs", error: error.message });
  }
};

module.exports = {
  logProctoringEvent,
  getProctoringEvents,
  getAuditLogs,
};
