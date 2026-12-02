const pool = require("../db");

// =======================
// GET ALL RESULTS (Admin sees only results for exams they created)
// =======================
const getAllResults = async (req, res) => {
  try {
    const queryParams = [];
    let adminFilter = "";
    if (req.user.role === "ADMIN") {
      queryParams.push(req.user.id);
      adminFilter = ` AND e.created_by = $1`;
    }

    const result = await pool.query(
      `SELECT es.id as session_id, es.start_time, es.submitted_at, es.status as session_status,
              es.score, es.percentage, es.total_questions, es.correct_count, es.wrong_count,
              es.unanswered_count, es.proctoring_level, es.lockdown_verified, es.security_status,
              e.id as exam_id, e.title as exam_title, e.total_marks as exam_total_marks,
              u.name as candidate_name, u.email as candidate_email, c.candidate_code,
              COUNT(pe.id)::int as proctoring_violations_count
       FROM exam_sessions es
       JOIN exams e ON e.id = es.exam_id
       JOIN candidates c ON c.id = es.candidate_id
       JOIN users u ON u.id = c.user_id
       LEFT JOIN proctoring_events pe ON pe.exam_session_id = es.id
       WHERE es.status IN ('SUBMITTED', 'COMPLETED', 'EXPIRED', 'TERMINATED', 'ABORTED')${adminFilter}
       GROUP BY es.id, e.id, u.name, u.email, c.candidate_code
       ORDER BY es.submitted_at DESC NULLS LAST, es.id DESC`,
      queryParams
    );

    res.json({
      message: "Results fetched successfully",
      results: result.rows,
    });
  } catch (error) {
    console.error("Get all results error:", error);
    res.status(500).json({ message: "Failed to fetch results", error: error.message });
  }
};

// =======================
// GET DETAILED SESSION RESULT (Admin & Candidate)
// =======================
const getDetailedResult = async (req, res) => {
  try {
    const { sessionId } = req.params;

    // Fetch session details
    const sessionRes = await pool.query(
      `SELECT es.*, e.title as exam_title, e.description as exam_description,
              e.duration_minutes, e.total_marks as exam_total_marks, e.negative_marking,
              e.created_by as exam_created_by,
              u.name as candidate_name, u.email as candidate_email, c.candidate_code
       FROM exam_sessions es
       JOIN exams e ON e.id = es.exam_id
       JOIN candidates c ON c.id = es.candidate_id
       JOIN users u ON u.id = c.user_id
       WHERE es.id = $1`,
      [sessionId]
    );

    if (sessionRes.rows.length === 0) {
      return res.status(404).json({ message: "Exam session result not found" });
    }

    const session = sessionRes.rows[0];

    // If admin, ensure exam belongs to them
    if (req.user.role === "ADMIN" && session.exam_created_by !== req.user.id) {
      return res.status(403).json({ message: "Access denied to this result" });
    }

    // If candidate, ensure it belongs to them
    if (req.user.role === "CANDIDATE") {
      const candRes = await pool.query("SELECT id FROM candidates WHERE user_id = $1", [req.user.id]);
      if (candRes.rows.length === 0 || candRes.rows[0].id !== session.candidate_id) {
        return res.status(403).json({ message: "Access denied to this result" });
      }
    }

    // Fetch question-by-question breakdown
    const questionsRes = await pool.query(
      `SELECT q.id as question_id, q.question_text, q.question_type,
              q.option_a, q.option_b, q.option_c, q.option_d,
              q.correct_answer, q.explanation,
              COALESCE(eq.marks, q.marks) as marks,
              COALESCE(eq.negative_marks, q.negative_marks) as negative_marks,
              eq.question_order,
              a.answer as candidate_answer,
              a.is_correct,
              a.marks_awarded,
              a.answered_at
       FROM exam_questions eq
       JOIN questions q ON q.id = eq.question_id
       LEFT JOIN answers a ON a.question_id = q.id AND a.exam_session_id = $1
       WHERE eq.exam_id = $2
       ORDER BY eq.question_order ASC, q.id ASC`,
      [sessionId, session.exam_id]
    );

    // Fetch proctoring events for this session
    const eventsRes = await pool.query(
      `SELECT * FROM proctoring_events WHERE exam_session_id = $1 ORDER BY event_time ASC`,
      [sessionId]
    );

    res.json({
      session,
      questions: questionsRes.rows,
      proctoring_events: eventsRes.rows,
    });
  } catch (error) {
    console.error("Get detailed result error:", error);
    res.status(500).json({ message: "Failed to fetch detailed result", error: error.message });
  }
};

module.exports = {
  getAllResults,
  getDetailedResult,
};
