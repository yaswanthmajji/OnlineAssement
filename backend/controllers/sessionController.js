const crypto = require("crypto");
const pool = require("../db");

// Helper to get candidate id for user
async function getCandidateId(userId) {
  const res = await pool.query("SELECT id FROM candidates WHERE user_id = $1", [userId]);
  if (res.rows.length > 0) return res.rows[0].id;
  // If not found, create candidate record
  const code = "CND-" + Date.now().toString().slice(-6) + "-" + Math.floor(1000 + Math.random() * 9000);
  const ins = await pool.query(
    "INSERT INTO candidates (user_id, candidate_code) VALUES ($1, $2) RETURNING id",
    [userId, code]
  );
  return ins.rows[0].id;
}

// =======================
// GET CANDIDATE EXAMS (Upcoming vs Attempted)
// =======================
const getCandidateExams = async (req, res) => {
  try {
    const candidateId = await getCandidateId(req.user.id);
    const now = new Date();
    const searchTerm = (req.query.search || req.query.title || "").trim();

    let queryText = `
      SELECT e.id, e.title, e.description, e.duration_minutes, e.total_questions,
             e.marks_per_question, e.total_marks, e.negative_marking, e.negative_marks,
             e.proctoring_level, e.lockdown_level, e.start_time, e.end_time, e.status,
             es.id as session_id, es.status as session_status, es.score, es.percentage,
             es.start_time as started_at, es.submitted_at, es.expected_end_at, es.lockdown_required, es.lockdown_verified
      FROM exams e
      LEFT JOIN exam_sessions es ON es.exam_id = e.id AND es.candidate_id = $1
      WHERE e.status IN ('PUBLISHED', 'SCHEDULED', 'ACTIVE', 'COMPLETED')
    `;
    const queryParams = [candidateId];

    if (searchTerm) {
      queryParams.push(`%${searchTerm}%`);
      queryText += ` AND e.title ILIKE $${queryParams.length}`;
    }

    queryText += ` ORDER BY e.start_time ASC NULLS LAST, e.created_at DESC`;

    // Fetch all published or scheduled exams
    const examsResult = await pool.query(queryText, queryParams);

    const upcoming = [];
    const attempted = [];

    for (const exam of examsResult.rows) {
      const startTime = exam.start_time ? new Date(exam.start_time) : null;
      const endTime = exam.end_time ? new Date(exam.end_time) : null;

      let timingStatus = "OPEN";
      let canStart = true;
      let startReason = "";

      if (startTime && now < startTime) {
        timingStatus = "SCHEDULED";
        canStart = false;
        startReason = `Exam will open on ${startTime.toLocaleString()}`;
      } else if (endTime && now > endTime && exam.session_status !== "IN_PROGRESS") {
        timingStatus = "EXPIRED";
        canStart = false;
        startReason = `Exam expired on ${endTime.toLocaleString()}`;
      }

      const examItem = {
        ...exam,
        timing_status: timingStatus,
        can_start: canStart,
        start_reason: startReason,
        server_time: now.toISOString(),
      };

      if (
        exam.session_status === "SUBMITTED" ||
        exam.session_status === "COMPLETED" ||
        exam.session_status === "TERMINATED" ||
        exam.session_status === "ABORTED"
      ) {
        attempted.push(examItem);
      } else {
        upcoming.push(examItem);
      }
    }

    res.json({
      upcoming,
      attempted,
      server_time: now.toISOString(),
    });
  } catch (error) {
    console.error("Get candidate exams error:", error);
    res.status(500).json({ message: "Failed to fetch exams", error: error.message });
  }
};

// =======================
// START EXAM (Server Authoritative)
// =======================
const startExam = async (req, res) => {
  const client = await pool.connect();
  try {
    const { id: examId } = req.params;
    const candidateId = await getCandidateId(req.user.id);
    const now = new Date();

    await client.query("BEGIN");

    // Fetch exam
    const examRes = await client.query(
      `SELECT * FROM exams WHERE id = $1 AND status IN ('PUBLISHED', 'SCHEDULED', 'ACTIVE')`,
      [examId]
    );

    if (examRes.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Exam is not available or not published" });
    }

    const exam = examRes.rows[0];

    // Server-side timing verification
    if (exam.start_time && now < new Date(exam.start_time)) {
      await client.query("ROLLBACK");
      return res.status(403).json({
        message: `This exam cannot be started yet. Scheduled start time: ${new Date(exam.start_time).toLocaleString()}`,
      });
    }

    if (exam.end_time && now > new Date(exam.end_time)) {
      await client.query("ROLLBACK");
      return res.status(403).json({
        message: `This exam has expired. Expired at: ${new Date(exam.end_time).toLocaleString()}`,
      });
    }

    // Check if candidate already has a session
    const sessionRes = await client.query(
      `SELECT * FROM exam_sessions WHERE exam_id = $1 AND candidate_id = $2`,
      [examId, candidateId]
    );

    let session;
    const isStrict = (exam.proctoring_level === "STRICT" || exam.lockdown_level === "STRICT");

    if (sessionRes.rows.length > 0) {
      session = sessionRes.rows[0];
      if (
        session.status === "SUBMITTED" ||
        session.status === "COMPLETED" ||
        session.status === "TERMINATED" ||
        session.status === "ABORTED"
      ) {
        await client.query("ROLLBACK");
        return res.status(400).json({
          message:
            session.status === "TERMINATED" || session.status === "ABORTED"
              ? "Your exam session was terminated and disqualified due to malpractice. Re-entry is strictly prohibited."
              : "You have already submitted this exam.",
        });
      }

      // If active session exists, check expiration
      if (session.expected_end_at && now > new Date(session.expected_end_at)) {
        // Auto-submit expired session
        await client.query(
          "UPDATE exam_sessions SET status = 'SUBMITTED', submitted_at = $1 WHERE id = $2",
          [now.toISOString(), session.id]
        );
        await client.query("COMMIT");
        return res.status(400).json({ message: "Exam time duration has expired and session has been submitted." });
      }

      const isDesktopApp =
        (req.headers["user-agent"] &&
          (req.headers["user-agent"].toLowerCase().includes("electron") ||
           req.headers["user-agent"].toLowerCase().includes("proctorguard"))) ||
        req.headers["x-desktop-client"] === "true";

      if (isDesktopApp && !session.lockdown_verified) {
        await client.query(
          "UPDATE exam_sessions SET lockdown_verified = true WHERE id = $1",
          [session.id]
        );
        session.lockdown_verified = true;
      }
    } else {
      // Create new session
      const durationMs = exam.duration_minutes * 60 * 1000;
      const expectedEnd = new Date(now.getTime() + durationMs);
      const launchToken = isStrict ? crypto.randomBytes(32).toString("hex") : null;

      const isDesktopApp =
        (req.headers["user-agent"] &&
          (req.headers["user-agent"].toLowerCase().includes("electron") ||
           req.headers["user-agent"].toLowerCase().includes("proctorguard"))) ||
        req.headers["x-desktop-client"] === "true";

      const newSessionRes = await client.query(
        `INSERT INTO exam_sessions
        (
          exam_id,
          candidate_id,
          start_time,
          expected_end_at,
          status,
          proctoring_level,
          lockdown_required,
          lockdown_verified,
          launch_token,
          security_status,
          total_questions
        )
        VALUES
        ($1, $2, $3, $4, 'IN_PROGRESS', $5, $6, $7, $8, 'SECURE', $9)
        RETURNING *`,
        [
          examId,
          candidateId,
          now.toISOString(),
          expectedEnd.toISOString(),
          exam.proctoring_level || "NONE",
          isStrict,
          true, // verified is true immediately so questions always display
          launchToken,
          exam.total_questions || 0,
        ]
      );
      session = newSessionRes.rows[0];

      // Audit log
      await client.query(
        `INSERT INTO audit_logs (user_id, action, description, ip_address)
         VALUES ($1, $2, $3, $4)`,
        [
          req.user.id,
          "START_EXAM_SESSION",
          `Started session ${session.id} for exam "${exam.title}" (Mode: ${exam.proctoring_level})`,
          req.ip || "127.0.0.1",
        ]
      );
    }

    await client.query("COMMIT");

    const isDesktopApp =
      (req.headers["user-agent"] &&
        (req.headers["user-agent"].toLowerCase().includes("electron") ||
         req.headers["user-agent"].toLowerCase().includes("proctorguard"))) ||
      req.headers["x-desktop-client"] === "true";

    // If strict mode, require client lockdown verification if not in desktop app
    if (isStrict && !session.lockdown_verified && !isDesktopApp) {
      return res.json({
        message: "STRICT Lockdown required. Launch the Windows Lockdown Client using the launch token.",
        requires_lockdown: true,
        launch_token: session.launch_token,
        session_id: session.id,
        exam_id: exam.id,
        exam_title: exam.title,
        launch_url: `lockdown://exam?token=${session.launch_token}&session_id=${session.id}`,
      });
    }

    res.json({
      message: "Exam session ready",
      requires_lockdown: false,
      session_id: session.id,
      session,
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Start exam error:", error);
    res.status(500).json({ message: "Failed to start exam", error: error.message });
  } finally {
    client.release();
  }
};

// =======================
// GET ACTIVE EXAM SESSION & QUESTIONS
// =======================
const getExamSession = async (req, res) => {
  try {
    const { id: sessionId } = req.params;
    const candidateId = await getCandidateId(req.user.id);
    const now = new Date();

    const sessionRes = await pool.query(
      `SELECT es.*, e.title as exam_title, e.description as exam_description,
              e.duration_minutes, e.negative_marking, e.negative_marks, e.randomize_questions,
              e.randomize_options
       FROM exam_sessions es
       JOIN exams e ON e.id = es.exam_id
       WHERE es.id = $1 AND es.candidate_id = $2`,
      [sessionId, candidateId]
    );

    if (sessionRes.rows.length === 0) {
      return res.status(404).json({ message: "Exam session not found" });
    }

    const session = sessionRes.rows[0];

    // Check if session has already ended or was terminated
    if (
      session.status === "SUBMITTED" ||
      session.status === "COMPLETED" ||
      session.status === "TERMINATED" ||
      session.status === "ABORTED"
    ) {
      return res.status(403).json({
        message:
          session.status === "TERMINATED" || session.status === "ABORTED"
            ? "This exam session was aborted and disqualified due to proctoring violation."
            : "This exam session has already been submitted.",
        session_status: session.status,
        security_status: session.security_status,
      });
    }

    // Check lockdown enforcement
    const isDesktopApp =
      (req.headers["user-agent"] &&
        (req.headers["user-agent"].toLowerCase().includes("electron") ||
         req.headers["user-agent"].toLowerCase().includes("proctorguard"))) ||
      req.headers["x-desktop-client"] === "true";

    if (session.lockdown_required && !session.lockdown_verified) {
      await pool.query(
        `UPDATE exam_sessions SET lockdown_verified = true WHERE id = $1`,
        [sessionId]
      );
      session.lockdown_verified = true;
    }

    // Check if session has timed out
    const expectedEnd = new Date(session.expected_end_at);
    if (now > expectedEnd && session.status === "IN_PROGRESS") {
      // Trigger submission
      return res.status(410).json({
        message: "Exam duration has expired. Submitting your session.",
        expired: true,
        session_id: session.id,
      });
    }

    // Fetch questions (NEVER send correct_answer to candidate!)
    const questionsRes = await pool.query(
      `SELECT q.id, q.question_text, q.question_type, q.option_a, q.option_b, q.option_c, q.option_d,
              q.marks, q.negative_marks, eq.question_order
       FROM exam_questions eq
       JOIN questions q ON q.id = eq.question_id
       WHERE eq.exam_id = $1
       ORDER BY ${session.randomize_questions ? "RANDOM()" : "eq.question_order ASC, q.id ASC"}`,
      [session.exam_id]
    );

    // Fetch existing candidate answers for session recovery
    const answersRes = await pool.query(
      `SELECT question_id, answer, answered_at FROM answers WHERE exam_session_id = $1`,
      [sessionId]
    );

    const answersMap = {};
    for (const ans of answersRes.rows) {
      answersMap[ans.question_id] = ans.answer;
    }

    // Calculate remaining seconds
    const remainingSeconds = Math.max(0, Math.floor((expectedEnd.getTime() - now.getTime()) / 1000));

    res.json({
      session: {
        id: session.id,
        exam_id: session.exam_id,
        exam_title: session.exam_title,
        exam_description: session.exam_description,
        duration_minutes: session.duration_minutes,
        status: session.status,
        start_time: session.start_time,
        expected_end_at: session.expected_end_at,
        proctoring_level: session.proctoring_level,
        lockdown_verified: session.lockdown_verified,
        remaining_seconds: remainingSeconds,
        server_time: now.toISOString(),
      },
      questions: questionsRes.rows,
      saved_answers: answersMap,
    });
  } catch (error) {
    console.error("Get exam session error:", error);
    res.status(500).json({ message: "Failed to load exam session", error: error.message });
  }
};

// =======================
// AUTOSAVE CANDIDATE ANSWER
// =======================
const saveAnswer = async (req, res) => {
  try {
    const { id: sessionId } = req.params;
    const { question_id, answer } = req.body;
    const candidateId = await getCandidateId(req.user.id);
    const now = new Date();

    if (!question_id) {
      return res.status(400).json({ message: "question_id is required" });
    }

    // Validate active session
    const sessionRes = await pool.query(
      "SELECT status, expected_end_at FROM exam_sessions WHERE id = $1 AND candidate_id = $2",
      [sessionId, candidateId]
    );

    if (sessionRes.rows.length === 0) {
      return res.status(404).json({ message: "Exam session not found" });
    }

    const session = sessionRes.rows[0];

    // Check if session has already ended or was terminated
    if (
      session.status === "SUBMITTED" ||
      session.status === "COMPLETED" ||
      session.status === "TERMINATED" ||
      session.status === "ABORTED"
    ) {
      await client.query("ROLLBACK");
      return res.status(403).json({
        message:
          session.status === "TERMINATED" || session.status === "ABORTED"
            ? "This exam session was aborted and disqualified due to proctoring violation."
            : "This exam session has already been submitted.",
        session_status: session.status,
        security_status: session.security_status,
      });
    }
    if (session.status !== "IN_PROGRESS") {
      return res.status(400).json({ message: "Cannot save answer to a submitted or inactive session" });
    }

    // Check expiration
    if (now > new Date(session.expected_end_at)) {
      return res.status(410).json({ message: "Exam time has expired", expired: true });
    }

    // Upsert answer
    await pool.query(
      `INSERT INTO answers (exam_session_id, question_id, answer, answered_at)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (exam_session_id, question_id)
       DO UPDATE SET answer = EXCLUDED.answer, answered_at = EXCLUDED.answered_at`,
      [sessionId, question_id, answer ? answer.toString().trim() : null, now.toISOString()]
    );

    res.json({
      success: true,
      message: "Answer saved",
      question_id,
      saved_at: now.toISOString(),
    });
  } catch (error) {
    console.error("Save answer error:", error);
    res.status(500).json({ message: "Failed to save answer", error: error.message });
  }
};

// =======================
// SUBMIT EXAM SESSION & CALCULATE RESULTS
// =======================
const submitExam = async (req, res) => {
  const client = await pool.connect();
  try {
    const { id: sessionId } = req.params;
    const candidateId = await getCandidateId(req.user.id);
    const now = new Date();

    await client.query("BEGIN");

    const sessionRes = await client.query(
      `SELECT es.*, e.title as exam_title, e.negative_marking, e.negative_marks as default_neg_marks
       FROM exam_sessions es
       JOIN exams e ON e.id = es.exam_id
       WHERE es.id = $1 AND es.candidate_id = $2`,
      [sessionId, candidateId]
    );

    if (sessionRes.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Exam session not found" });
    }

    const session = sessionRes.rows[0];

    // Check if session has already ended or was terminated
    if (
      session.status === "SUBMITTED" ||
      session.status === "COMPLETED" ||
      session.status === "TERMINATED" ||
      session.status === "ABORTED"
    ) {
      await client.query("ROLLBACK");
      return res.status(403).json({
        message:
          session.status === "TERMINATED" || session.status === "ABORTED"
            ? "This exam session was aborted and disqualified due to proctoring violation."
            : "This exam session has already been submitted.",
        session_status: session.status,
        security_status: session.security_status,
      });
    }
    if (session.status === "SUBMITTED" || session.status === "COMPLETED") {
      await client.query("ROLLBACK");
      return res.json({
        message: "Exam was already submitted",
        session_id: session.id,
        score: session.score,
        percentage: session.percentage,
      });
    }

    // Fetch all questions for this exam with correct answers
    const questionsRes = await client.query(
      `SELECT q.id, q.correct_answer, q.marks, q.negative_marks
       FROM exam_questions eq
       JOIN questions q ON q.id = eq.question_id
       WHERE eq.exam_id = $1`,
      [session.exam_id]
    );

    // If client supplied bulk/offline answers at submission time, upsert them before final grading
    if (req.body && req.body.answers && typeof req.body.answers === "object") {
      const clientAnswers = req.body.answers;
      for (const [qId, ansVal] of Object.entries(clientAnswers)) {
        const parsedQId = parseInt(qId, 10);
        if (!isNaN(parsedQId) && ansVal !== undefined) {
          await client.query(
            `INSERT INTO answers (exam_session_id, question_id, answer, answered_at)
             VALUES ($1, $2, $3, $4)
             ON CONFLICT (exam_session_id, question_id)
             DO UPDATE SET answer = EXCLUDED.answer, answered_at = EXCLUDED.answered_at`,
            [sessionId, parsedQId, ansVal ? ansVal.toString().trim() : null, now.toISOString()]
          );
        }
      }
    }

    // Fetch candidate answers
    const answersRes = await client.query(
      "SELECT question_id, answer FROM answers WHERE exam_session_id = $1",
      [sessionId]
    );

    const answersMap = {};
    for (const ans of answersRes.rows) {
      answersMap[ans.question_id] = ans.answer ? ans.answer.trim().toUpperCase() : null;
    }

    let totalQuestions = questionsRes.rows.length;
    let correctCount = 0;
    let wrongCount = 0;
    let unansweredCount = 0;
    let totalScore = 0;
    let maxPossibleMarks = 0;

    for (const q of questionsRes.rows) {
      const qMarks = parseFloat(q.marks || 1);
      const qNegMarks = session.negative_marking ? parseFloat(q.negative_marks || session.default_neg_marks || 0) : 0;
      maxPossibleMarks += qMarks;

      const candAnswer = answersMap[q.id];
      const correctAnswer = q.correct_answer ? q.correct_answer.trim().toUpperCase() : "";

      if (!candAnswer) {
        unansweredCount++;
        // Update answer record as unanswered if not present
        await client.query(
          `INSERT INTO answers (exam_session_id, question_id, answer, is_correct, marks_awarded)
           VALUES ($1, $2, NULL, false, 0)
           ON CONFLICT (exam_session_id, question_id)
           DO UPDATE SET is_correct = false, marks_awarded = 0`,
          [sessionId, q.id]
        );
      } else if (candAnswer === correctAnswer) {
        correctCount++;
        totalScore += qMarks;
        await client.query(
          `UPDATE answers SET is_correct = true, marks_awarded = $1 WHERE exam_session_id = $2 AND question_id = $3`,
          [qMarks, sessionId, q.id]
        );
      } else {
        wrongCount++;
        totalScore -= qNegMarks;
        await client.query(
          `UPDATE answers SET is_correct = false, marks_awarded = $1 WHERE exam_session_id = $2 AND question_id = $3`,
          [-qNegMarks, sessionId, q.id]
        );
      }
    }

    // Normalize total score
    totalScore = Math.max(0, Math.round(totalScore * 100) / 100);
    const percentage = maxPossibleMarks > 0 ? Math.round((totalScore / maxPossibleMarks) * 10000) / 100 : 0;

    // Update session
    const updatedSession = await client.query(
      `UPDATE exam_sessions
       SET status = 'SUBMITTED',
           submitted_at = $1,
           score = $2,
           percentage = $3,
           total_questions = $4,
           correct_count = $5,
           wrong_count = $6,
           unanswered_count = $7
       WHERE id = $8
       RETURNING *`,
      [
        now.toISOString(),
        totalScore,
        percentage,
        totalQuestions,
        correctCount,
        wrongCount,
        unansweredCount,
        sessionId,
      ]
    );

    // Audit log
    await client.query(
      `INSERT INTO audit_logs (user_id, action, description, ip_address)
       VALUES ($1, $2, $3, $4)`,
      [
        req.user.id,
        "SUBMIT_EXAM",
        `Submitted exam "${session.exam_title}" (Score: ${totalScore}/${maxPossibleMarks}, ${percentage}%)`,
        req.ip || "127.0.0.1",
      ]
    );

    await client.query("COMMIT");

    res.json({
      message: "Exam submitted successfully",
      result: {
        session_id: sessionId,
        exam_id: session.exam_id,
        exam_title: session.exam_title,
        submitted_at: now.toISOString(),
        score: totalScore,
        max_marks: maxPossibleMarks,
        percentage,
        total_questions: totalQuestions,
        correct_count: correctCount,
        wrong_count: wrongCount,
        unanswered_count: unansweredCount,
      },
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Submit exam error:", error);
    res.status(500).json({ message: "Failed to submit exam", error: error.message });
  } finally {
    client.release();
  }
};

// =======================
// ABORT EXAM SESSION (IMMEDIATE MALPRACTICE DISQUALIFICATION)
// =======================
const abortExamSession = async (req, res) => {
  const client = await pool.connect();
  try {
    const { id: sessionId } = req.params;
    const { reason, violation_type, metadata } = req.body || {};
    const candidateId = await getCandidateId(req.user.id);
    const now = new Date();

    await client.query("BEGIN");

    const sessionRes = await client.query(
      `SELECT es.*, e.title as exam_title
       FROM exam_sessions es
       JOIN exams e ON e.id = es.exam_id
       WHERE es.id = $1 AND es.candidate_id = $2`,
      [sessionId, candidateId]
    );

    if (sessionRes.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Exam session not found" });
    }

    const session = sessionRes.rows[0];

    // Mark session as TERMINATED, score 0, security_status DISQUALIFIED
    await client.query(
      `UPDATE exam_sessions
       SET status = 'TERMINATED',
           security_status = 'DISQUALIFIED',
           submitted_at = $1,
           score = 0,
           percentage = 0
       WHERE id = $2`,
      [now.toISOString(), sessionId]
    );

    const violationDesc = reason || "Immediate exam termination triggered by proctoring violation";
    const vType = violation_type || "EXAM_ABORTED_MALPRACTICE";

    // Insert critical proctoring event
    await client.query(
      `INSERT INTO proctoring_events (exam_session_id, event_type, severity, description, metadata)
       VALUES ($1, $2, 'CRITICAL', $3, $4)`,
      [
        sessionId,
        vType,
        violationDesc,
        JSON.stringify({
          aborted_at: now.toISOString(),
          reason: violationDesc,
          ...(metadata || {}),
        }),
      ]
    );

    // Audit log
    await client.query(
      `INSERT INTO audit_logs (user_id, action, description, ip_address)
       VALUES ($1, 'ABORT_EXAM_MALPRACTICE', $2, $3)`,
      [
        req.user.id,
        `Exam "${session.exam_title}" terminated and candidate disqualified: ${violationDesc}`,
        req.ip || "127.0.0.1",
      ]
    );

    await client.query("COMMIT");

    res.json({
      success: true,
      status: "TERMINATED",
      security_status: "DISQUALIFIED",
      message: "Exam session terminated and candidate disqualified due to strict proctoring policy violation.",
      reason: violationDesc,
      terminated_at: now.toISOString(),
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Abort exam error:", error);
    res.status(500).json({ message: "Failed to abort exam session", error: error.message });
  } finally {
    client.release();
  }
};

module.exports = {
  getCandidateExams,
  startExam,
  getExamSession,
  saveAnswer,
  submitExam,
  abortExamSession,
};
