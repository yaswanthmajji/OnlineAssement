const pool = require("../db");

// =======================
// CREATE EXAM (Admin Step 1)
// =======================
const createExam = async (req, res) => {
  try {
    const {
      title,
      description,
      duration_minutes,
      total_questions,
      marks_per_question,
      negative_marking,
      negative_marks,
      randomize_questions,
      randomize_options,
      proctoring_level,
      lockdown_level,
    } = req.body;

    if (!title || !duration_minutes) {
      return res.status(400).json({
        message: "Exam title and duration (in minutes) are required",
      });
    }

    const duration = parseInt(duration_minutes, 10);
    if (isNaN(duration) || duration <= 0) {
      return res.status(400).json({
        message: "Duration must be a positive integer",
      });
    }

    const questionsCount = parseInt(total_questions || 0, 10);
    const marksPerQ = parseFloat(marks_per_question || 1);
    const hasNegMarking = !!negative_marking;
    const negMarks = hasNegMarking ? parseFloat(negative_marks || 0) : 0;
    const procLevel = proctoring_level || lockdown_level || "NONE";

    // Get admin organization id
    const orgRes = await pool.query(
      "SELECT organization_id FROM users WHERE id = $1",
      [req.user.id]
    );
    const orgId = orgRes.rows.length > 0 ? orgRes.rows[0].organization_id : 1;

    const result = await pool.query(
      `INSERT INTO exams
      (
        organization_id,
        created_by,
        title,
        description,
        duration_minutes,
        total_questions,
        marks_per_question,
        total_marks,
        negative_marking,
        negative_marks,
        randomize_questions,
        randomize_options,
        lockdown_level,
        proctoring_level,
        status
      )
      VALUES
      ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, 'DRAFT')
      RETURNING *`,
      [
        orgId,
        req.user.id,
        title.trim(),
        description ? description.trim() : null,
        duration,
        questionsCount,
        marksPerQ,
        questionsCount * marksPerQ,
        hasNegMarking,
        negMarks,
        !!randomize_questions,
        !!randomize_options,
        procLevel,
        procLevel,
      ]
    );

    // Audit log
    await pool.query(
      `INSERT INTO audit_logs (user_id, action, description, ip_address)
       VALUES ($1, $2, $3, $4)`,
      [
        req.user.id,
        "CREATE_EXAM",
        `Created exam: "${title}" (ID: ${result.rows[0].id})`,
        req.ip || "127.0.0.1",
      ]
    );

    res.status(201).json({
      message: "Exam created successfully as DRAFT. You can now add questions.",
      exam: result.rows[0],
    });
  } catch (error) {
    console.error("Create exam error:", error);
    res.status(500).json({
      message: "Failed to create exam",
      error: error.message,
    });
  }
};

// =======================
// GET ALL EXAMS (Admin sees only exams created by their account)
// =======================
const getExams = async (req, res) => {
  try {
    const searchTerm = (req.query.search || req.query.title || "").trim();
    let queryText = `
      SELECT e.*,
              COUNT(DISTINCT eq.question_id)::int as actual_question_count,
              COUNT(DISTINCT es.id)::int as session_count,
              u.name as creator_name
       FROM exams e
       LEFT JOIN exam_questions eq ON eq.exam_id = e.id
       LEFT JOIN exam_sessions es ON es.exam_id = e.id
       LEFT JOIN users u ON u.id = e.created_by
    `;
    const conditions = [];
    const queryParams = [];

    if (req.user.role === "ADMIN") {
      queryParams.push(req.user.id);
      conditions.push(`e.created_by = $${queryParams.length}`);
    }

    if (searchTerm) {
      queryParams.push(`%${searchTerm}%`);
      conditions.push(`e.title ILIKE $${queryParams.length}`);
    }

    if (conditions.length > 0) {
      queryText += ` WHERE ${conditions.join(" AND ")}`;
    }

    queryText += `
       GROUP BY e.id, u.name
       ORDER BY e.created_at DESC
    `;

    const result = await pool.query(queryText, queryParams);

    res.status(200).json({
      message: "Exams fetched successfully",
      exams: result.rows,
    });
  } catch (error) {
    console.error("Get exams error:", error);
    res.status(500).json({
      message: "Failed to fetch exams",
      error: error.message,
    });
  }
};

// =======================
// GET SINGLE EXAM BY ID
// =======================
const getExamById = async (req, res) => {
  try {
    const { id } = req.params;

    const examRes = await pool.query(
      `SELECT e.*,
              COUNT(DISTINCT eq.question_id)::int as actual_question_count,
              u.name as creator_name
       FROM exams e
       LEFT JOIN exam_questions eq ON eq.exam_id = e.id
       LEFT JOIN users u ON u.id = e.created_by
       WHERE e.id = $1
       GROUP BY e.id, u.name`,
      [id]
    );

    if (examRes.rows.length === 0) {
      return res.status(404).json({ message: "Exam not found" });
    }

    const exam = examRes.rows[0];

    if (req.user.role === "ADMIN" && exam.created_by !== req.user.id) {
      return res.status(403).json({
        message: "Access denied: You can only publish exams created by your admin account",
      });
    }

    // Fetch questions
    let questionsQuery;
    if (req.user.role === "ADMIN" || req.user.role === "INTERVIEWER") {
      questionsQuery = `
        SELECT q.id, q.question_text, q.question_type, q.option_a, q.option_b, q.option_c, q.option_d,
               q.correct_answer, q.marks, q.negative_marks, eq.question_order
        FROM exam_questions eq
        JOIN questions q ON q.id = eq.question_id
        WHERE eq.exam_id = $1
        ORDER BY eq.question_order ASC, q.id ASC
      `;
    } else {
      // Candidate must NEVER see correct_answer
      questionsQuery = `
        SELECT q.id, q.question_text, q.question_type, q.option_a, q.option_b, q.option_c, q.option_d,
               q.marks, q.negative_marks, eq.question_order
        FROM exam_questions eq
        JOIN questions q ON q.id = eq.question_id
        WHERE eq.exam_id = $1
        ORDER BY eq.question_order ASC, q.id ASC
      `;
    }

    const questionsRes = await pool.query(questionsQuery, [id]);

    res.json({
      exam: {
        ...exam,
        questions: questionsRes.rows,
      },
    });
  } catch (error) {
    console.error("Get exam error:", error);
    res.status(500).json({ message: "Failed to fetch exam", error: error.message });
  }
};

// =======================
// UPDATE EXAM
// =======================
const updateExam = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      title,
      description,
      duration_minutes,
      total_questions,
      marks_per_question,
      negative_marking,
      negative_marks,
      randomize_questions,
      randomize_options,
      proctoring_level,
      status,
    } = req.body;

    const existing = await pool.query("SELECT * FROM exams WHERE id = $1", [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ message: "Exam not found" });
    }

    if (req.user.role === "ADMIN" && existing.rows[0].created_by !== req.user.id) {
      return res.status(403).json({
        message: "Access denied: You can only modify exams created by your admin account",
      });
    }

    const duration = duration_minutes ? parseInt(duration_minutes, 10) : existing.rows[0].duration_minutes;
    const questionsCount = total_questions !== undefined ? parseInt(total_questions, 10) : existing.rows[0].total_questions;
    const marksPerQ = marks_per_question !== undefined ? parseFloat(marks_per_question) : existing.rows[0].marks_per_question;
    const procLevel = proctoring_level || existing.rows[0].proctoring_level;

    const result = await pool.query(
      `UPDATE exams
       SET title = COALESCE($1, title),
           description = COALESCE($2, description),
           duration_minutes = $3,
           total_questions = $4,
           marks_per_question = $5,
           total_marks = $4 * $5,
           negative_marking = COALESCE($6, negative_marking),
           negative_marks = COALESCE($7, negative_marks),
           randomize_questions = COALESCE($8, randomize_questions),
           randomize_options = COALESCE($9, randomize_options),
           proctoring_level = $10,
           lockdown_level = $10,
           status = COALESCE($11, status)
       WHERE id = $12
       RETURNING *`,
      [
        title ? title.trim() : null,
        description !== undefined ? description : null,
        duration,
        questionsCount,
        marksPerQ,
        negative_marking,
        negative_marks,
        randomize_questions,
        randomize_options,
        procLevel,
        status,
        id,
      ]
    );

    res.json({
      message: "Exam updated successfully",
      exam: result.rows[0],
    });
  } catch (error) {
    console.error("Update exam error:", error);
    res.status(500).json({ message: "Failed to update exam", error: error.message });
  }
};

// =======================
// SCHEDULE EXAM
// =======================
const scheduleExam = async (req, res) => {
  try {
    const { id } = req.params;
    const { start_time } = req.body;

    if (!start_time) {
      return res.status(400).json({ message: "Start time is required" });
    }

    const startDate = new Date(start_time);
    if (isNaN(startDate.getTime())) {
      return res.status(400).json({ message: "Invalid start time format" });
    }

    // Get exam
    const examRes = await pool.query("SELECT * FROM exams WHERE id = $1", [id]);
    if (examRes.rows.length === 0) {
      return res.status(404).json({ message: "Exam not found" });
    }

    if (req.user.role === "ADMIN" && examRes.rows[0].created_by !== req.user.id) {
      return res.status(403).json({
        message: "Access denied: You can only schedule exams created by your admin account",
      });
    }

    const duration = examRes.rows[0].duration_minutes;
    // Server calculates End Time = Start Time + Duration
    const endDate = new Date(startDate.getTime() + duration * 60 * 1000);

    // Check questions validity before moving from DRAFT to SCHEDULED
    const qCountRes = await pool.query(
      `SELECT COUNT(*)::int as count FROM exam_questions WHERE exam_id = $1`,
      [id]
    );
    const actualQCount = qCountRes.rows[0].count;

    if (examRes.rows[0].status === "DRAFT") {
      if (actualQCount === 0) {
        return res.status(400).json({
          message: "Cannot schedule exam with 0 questions. Please add questions first before scheduling.",
        });
      }
      if (examRes.rows[0].total_questions > 0 && actualQCount < examRes.rows[0].total_questions) {
        return res.status(400).json({
          message: `Cannot schedule exam. Declared target is ${examRes.rows[0].total_questions} questions, but only ${actualQCount} question(s) have been added. Please add all required questions first.`,
        });
      }
    }

    const result = await pool.query(
      `UPDATE exams
       SET start_time = $1,
           end_time = $2,
           status = CASE WHEN status = 'DRAFT' THEN 'SCHEDULED' ELSE status END
       WHERE id = $3
       RETURNING *`,
      [startDate.toISOString(), endDate.toISOString(), id]
    );

    // Audit log
    await pool.query(
      `INSERT INTO audit_logs (user_id, action, description, ip_address)
       VALUES ($1, $2, $3, $4)`,
      [
        req.user.id,
        "SCHEDULE_EXAM",
        `Scheduled exam "${examRes.rows[0].title}" from ${startDate.toISOString()} to ${endDate.toISOString()}`,
        req.ip || "127.0.0.1",
      ]
    );

    res.json({
      message: "Exam scheduled successfully",
      exam: result.rows[0],
      calculated_end_time: endDate.toISOString(),
    });
  } catch (error) {
    console.error("Schedule exam error:", error);
    res.status(500).json({ message: "Failed to schedule exam", error: error.message });
  }
};

// =======================
// PUBLISH EXAM
// =======================
const publishExam = async (req, res) => {
  try {
    const { id } = req.params;

    // Check exam and questions validity
    const examRes = await pool.query("SELECT * FROM exams WHERE id = $1", [id]);
    if (examRes.rows.length === 0) {
      return res.status(404).json({ message: "Exam not found" });
    }

    const exam = examRes.rows[0];

    if (req.user.role === "ADMIN" && exam.created_by !== req.user.id) {
      return res.status(403).json({
        message: "Access denied: You can only publish exams created by your admin account",
      });
    }

    // Check questions
    const qCountRes = await pool.query(
      `SELECT COUNT(*)::int as count FROM exam_questions WHERE exam_id = $1`,
      [id]
    );
    const actualQCount = qCountRes.rows[0].count;

    if (actualQCount === 0) {
      return res.status(400).json({
        message: "Cannot publish exam without any questions. Please add questions first.",
      });
    }

    if (exam.total_questions > 0 && actualQCount < exam.total_questions) {
      return res.status(400).json({
        message: `Cannot publish exam. Declared target is ${exam.total_questions} question(s), but only ${actualQCount} question(s) have been added. Please add all ${exam.total_questions} questions before publishing.`,
      });
    }

    // Verify all questions have correct answers
    const invalidQRes = await pool.query(
      `SELECT q.id, q.question_text
       FROM exam_questions eq
       JOIN questions q ON q.id = eq.question_id
       WHERE eq.exam_id = $1 AND (q.correct_answer IS NULL OR q.correct_answer = '')`,
      [id]
    );

    if (invalidQRes.rows.length > 0) {
      return res.status(400).json({
        message: "All questions must have a valid correct answer assigned before publishing.",
      });
    }

    // Verify duration
    if (!exam.duration_minutes || exam.duration_minutes <= 0) {
      return res.status(400).json({
        message: "Exam must have a valid duration before publishing.",
      });
    }

    // Calculate total marks based on actual questions
    const marksRes = await pool.query(
      `SELECT SUM(q.marks)::numeric as total_marks
       FROM exam_questions eq
       JOIN questions q ON q.id = eq.question_id
       WHERE eq.exam_id = $1`,
      [id]
    );

    const calculatedTotalMarks = marksRes.rows[0].total_marks || (actualQCount * (exam.marks_per_question || 1));

    // Update status to PUBLISHED (or SCHEDULED if already has schedule)
    const newStatus = exam.start_time ? "SCHEDULED" : "PUBLISHED";

    const updateRes = await pool.query(
      `UPDATE exams
       SET status = $1,
           total_questions = GREATEST(total_questions, $2),
           total_marks = $3
       WHERE id = $4
       RETURNING *`,
      [newStatus, actualQCount, calculatedTotalMarks, id]
    );

    // Audit log
    await pool.query(
      `INSERT INTO audit_logs (user_id, action, description, ip_address)
       VALUES ($1, $2, $3, $4)`,
      [
        req.user.id,
        "PUBLISH_EXAM",
        `Published exam "${exam.title}" with ${actualQCount} questions and status ${newStatus}`,
        req.ip || "127.0.0.1",
      ]
    );

    res.json({
      message: `Exam successfully published with status: ${newStatus}`,
      exam: updateRes.rows[0],
    });
  } catch (error) {
    console.error("Publish exam error:", error);
    res.status(500).json({ message: "Failed to publish exam", error: error.message });
  }
};

// =======================
// DELETE EXAM
// =======================
const deleteExam = async (req, res) => {
  try {
    const { id } = req.params;

    const examRes = await pool.query("SELECT title, created_by FROM exams WHERE id = $1", [id]);
    if (examRes.rows.length === 0) {
      return res.status(404).json({ message: "Exam not found" });
    }

    if (req.user.role === "ADMIN" && examRes.rows[0].created_by !== req.user.id) {
      return res.status(403).json({
        message: "Access denied: You can only delete exams created by your admin account",
      });
    }

    await pool.query("DELETE FROM exams WHERE id = $1", [id]);

    await pool.query(
      `INSERT INTO audit_logs (user_id, action, description, ip_address)
       VALUES ($1, $2, $3, $4)`,
      [
        req.user.id,
        "DELETE_EXAM",
        `Deleted exam "${examRes.rows[0].title}" (ID: ${id})`,
        req.ip || "127.0.0.1",
      ]
    );

    res.json({ message: "Exam deleted successfully" });
  } catch (error) {
    console.error("Delete exam error:", error);
    res.status(500).json({ message: "Failed to delete exam", error: error.message });
  }
};

// =======================
// GET ADMIN DASHBOARD STATS (Scoped to Admin Account)
// =======================
const getAdminStats = async (req, res) => {
  try {
    const adminId = req.user.id;
    const [examsRes, candidatesRes, interviewsRes, sessionsRes] = await Promise.all([
      pool.query(
        `
        SELECT
          COUNT(*)::int as total_exams,
          COUNT(*) FILTER (WHERE status = 'SCHEDULED' OR status = 'PUBLISHED')::int as upcoming_exams,
          COUNT(*) FILTER (WHERE status = 'COMPLETED')::int as completed_exams,
          COUNT(*) FILTER (WHERE status = 'DRAFT')::int as draft_exams
        FROM exams
        WHERE created_by = $1
      `,
        [adminId]
      ),
      pool.query(`SELECT COUNT(*)::int as total_candidates FROM candidates`),
      pool.query(
        `
        SELECT
          COUNT(*)::int as total_interviews,
          COUNT(*) FILTER (WHERE status = 'SCHEDULED')::int as upcoming_interviews,
          COUNT(*) FILTER (WHERE status = 'COMPLETED')::int as completed_interviews
        FROM interviews
        WHERE interviewer_id = $1
      `,
        [adminId]
      ),
      pool.query(
        `
        SELECT
          COUNT(*)::int as total_sessions,
          COUNT(*) FILTER (WHERE es.status = 'IN_PROGRESS')::int as active_sessions,
          COUNT(*) FILTER (WHERE es.status = 'SUBMITTED')::int as completed_sessions
        FROM exam_sessions es
        JOIN exams e ON e.id = es.exam_id
        WHERE e.created_by = $1
      `,
        [adminId]
      ),
    ]);

    res.json({
      exams: examsRes.rows[0],
      candidates: candidatesRes.rows[0],
      interviews: interviewsRes.rows[0],
      sessions: sessionsRes.rows[0],
    });
  } catch (error) {
    console.error("Admin stats error:", error);
    res.status(500).json({ message: "Failed to fetch dashboard stats", error: error.message });
  }
};

module.exports = {
  createExam,
  getExams,
  getExamById,
  updateExam,
  scheduleExam,
  publishExam,
  deleteExam,
  getAdminStats,
};
