const crypto = require("crypto");
const pool = require("../db");
const faceService = require("../services/faceService");

// =======================
// SEARCH CANDIDATES (Interviewer & Admin)
// =======================
const searchCandidates = async (req, res) => {
  try {
    const { query } = req.query;
    const searchTerm = query ? `%${query.trim()}%` : "%";

    const result = await pool.query(
      `SELECT c.id as candidate_id, c.candidate_code, c.created_at,
              u.id as user_id, u.name, u.email,
              (u.face_embedding IS NOT NULL) as has_face_registered
       FROM candidates c
       JOIN users u ON u.id = c.user_id
       WHERE u.name ILIKE $1 OR u.email ILIKE $1 OR c.candidate_code ILIKE $1
       ORDER BY u.name ASC
       LIMIT 50`,
      [searchTerm]
    );

    res.json({
      candidates: result.rows,
    });
  } catch (error) {
    console.error("Search candidates error:", error);
    res.status(500).json({ message: "Failed to search candidates", error: error.message });
  }
};

// =======================
// CREATE INTERVIEW (Interviewer / Admin)
// =======================
const createInterview = async (req, res) => {
  try {
    const {
      candidate_id,
      title,
      description,
      scheduled_start,
      duration_minutes,
      lockdown_level,
    } = req.body;

    if (!candidate_id || !title || !scheduled_start || !duration_minutes) {
      return res.status(400).json({
        message: "Candidate, Title, Scheduled Start Time, and Duration are required",
      });
    }

    const duration = parseInt(duration_minutes, 10);
    if (isNaN(duration) || duration <= 0) {
      return res.status(400).json({ message: "Duration must be a positive number of minutes" });
    }

    // Verify candidate exists
    const candRes = await pool.query(
      `SELECT c.id, u.name, u.email, u.organization_id
       FROM candidates c
       JOIN users u ON u.id = c.user_id
       WHERE c.id = $1`,
      [candidate_id]
    );

    if (candRes.rows.length === 0) {
      return res.status(404).json({ message: "Selected candidate does not exist" });
    }

    const candidate = candRes.rows[0];

    // Calculate End Time = Start Time + Duration
    const startDate = new Date(scheduled_start);
    if (isNaN(startDate.getTime())) {
      return res.status(400).json({ message: "Invalid scheduled start time format" });
    }

    const endDate = new Date(startDate.getTime() + duration * 60 * 1000);
    const orgId = candidate.organization_id || 1;
    const lockLevel = lockdown_level || "NONE";

    const result = await pool.query(
      `INSERT INTO interviews
      (
        organization_id,
        candidate_id,
        interviewer_id,
        title,
        description,
        scheduled_start,
        scheduled_end,
        duration_minutes,
        lockdown_level,
        status
      )
      VALUES
      ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'SCHEDULED')
      RETURNING *`,
      [
        orgId,
        candidate_id,
        req.user.id,
        title.trim(),
        description ? description.trim() : null,
        startDate.toISOString(),
        endDate.toISOString(),
        duration,
        lockLevel,
      ]
    );

    const newInterview = result.rows[0];

    // Create corresponding interview session placeholder
    const launchToken = lockLevel === "STRICT" ? crypto.randomBytes(32).toString("hex") : null;
    await pool.query(
      `INSERT INTO interview_sessions
       (interview_id, candidate_id, interviewer_id, status, lockdown_verified, launch_token)
       VALUES ($1, $2, $3, 'NOT_STARTED', $4, $5)
       ON CONFLICT (interview_id) DO NOTHING`,
      [newInterview.id, candidate_id, req.user.id, lockLevel !== "STRICT", launchToken]
    );

    // Audit log
    await pool.query(
      `INSERT INTO audit_logs (user_id, action, description, ip_address)
       VALUES ($1, $2, $3, $4)`,
      [
        req.user.id,
        "CREATE_INTERVIEW",
        `Created interview "${title}" with candidate ${candidate.name} (${candidate.email})`,
        req.ip || "127.0.0.1",
      ]
    );

    res.status(201).json({
      message: "Interview scheduled successfully",
      interview: {
        ...newInterview,
        candidate_name: candidate.name,
        candidate_email: candidate.email,
        calculated_end_time: endDate.toISOString(),
      },
    });
  } catch (error) {
    console.error("Create interview error:", error);
    res.status(500).json({ message: "Failed to create interview", error: error.message });
  }
};

// =======================
// GET INTERVIEWS LIST
// =======================
const getInterviews = async (req, res) => {
  try {
    let query;
    let params = [];

    if (req.user.role === "CANDIDATE") {
      query = `
        SELECT i.*,
               u_cand.name as candidate_name, u_cand.email as candidate_email, c.candidate_code,
               u_int.name as interviewer_name, u_int.email as interviewer_email,
               ise.status as session_status, ise.face_verified, ise.lockdown_verified,
               ie.recommendation, ie.overall_rating
        FROM interviews i
        JOIN candidates c ON c.id = i.candidate_id
        JOIN users u_cand ON u_cand.id = c.user_id
        LEFT JOIN users u_int ON u_int.id = i.interviewer_id
        LEFT JOIN interview_sessions ise ON ise.interview_id = i.id
        LEFT JOIN interview_evaluations ie ON ie.interview_session_id = ise.id
        WHERE u_cand.id = $1
        ORDER BY i.scheduled_start ASC`;
      params = [req.user.id];
    } else if (req.user.role === "INTERVIEWER") {
      query = `
        SELECT i.*,
               u_cand.name as candidate_name, u_cand.email as candidate_email, c.candidate_code,
               u_cand.photo_data as candidate_photo,
               (u_cand.face_embedding IS NOT NULL) as candidate_face_registered,
               u_int.name as interviewer_name,
               ise.status as session_status, ise.face_verified, ise.lockdown_verified,
               ie.recommendation, ie.overall_rating
        FROM interviews i
        JOIN candidates c ON c.id = i.candidate_id
        JOIN users u_cand ON u_cand.id = c.user_id
        LEFT JOIN users u_int ON u_int.id = i.interviewer_id
        LEFT JOIN interview_sessions ise ON ise.interview_id = i.id
        LEFT JOIN interview_evaluations ie ON ie.interview_session_id = ise.id
        WHERE i.interviewer_id = $1 OR i.interviewer_id IS NULL
        ORDER BY i.scheduled_start ASC`;
      params = [req.user.id];
    } else {
      // Admin sees all
      query = `
        SELECT i.*,
               u_cand.name as candidate_name, u_cand.email as candidate_email, c.candidate_code,
               u_int.name as interviewer_name, u_int.email as interviewer_email,
               ise.status as session_status, ise.face_verified, ise.lockdown_verified,
               ie.recommendation, ie.overall_rating
        FROM interviews i
        JOIN candidates c ON c.id = i.candidate_id
        JOIN users u_cand ON u_cand.id = c.user_id
        LEFT JOIN users u_int ON u_int.id = i.interviewer_id
        LEFT JOIN interview_sessions ise ON ise.interview_id = i.id
        LEFT JOIN interview_evaluations ie ON ie.interview_session_id = ise.id
        ORDER BY i.scheduled_start DESC`;
    }

    const result = await pool.query(query, params);

    res.json({
      interviews: result.rows,
      server_time: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Get interviews error:", error);
    res.status(500).json({ message: "Failed to fetch interviews", error: error.message });
  }
};

// =======================
// GET SINGLE INTERVIEW DETAILS
// =======================
const getInterviewById = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `SELECT i.*,
              u_cand.id as candidate_user_id, u_cand.name as candidate_name, u_cand.email as candidate_email,
              u_cand.photo_data as candidate_photo, (u_cand.face_embedding IS NOT NULL) as candidate_face_registered,
              c.id as candidate_id, c.candidate_code,
              u_int.id as interviewer_user_id, u_int.name as interviewer_name, u_int.email as interviewer_email,
              ise.id as session_id, ise.status as session_status, ise.face_verified, ise.lockdown_verified,
              ise.launch_token,
              ie.technical_score, ie.communication_score, ie.problem_solving_score,
              ie.confidence_score, ie.overall_rating, ie.recommendation, ie.strengths,
              ie.weaknesses, ie.comments
       FROM interviews i
       JOIN candidates c ON c.id = i.candidate_id
       JOIN users u_cand ON u_cand.id = c.user_id
       LEFT JOIN users u_int ON u_int.id = i.interviewer_id
       LEFT JOIN interview_sessions ise ON ise.interview_id = i.id
       LEFT JOIN interview_evaluations ie ON ie.interview_session_id = ise.id
       WHERE i.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Interview not found" });
    }

    res.json({
      interview: result.rows[0],
      server_time: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Get interview by id error:", error);
    res.status(500).json({ message: "Failed to fetch interview", error: error.message });
  }
};

// =======================
// CANDIDATE INTERVIEW FACE VERIFICATION & ENTRY
// =======================
const verifyInterviewCandidate = async (req, res) => {
  try {
    const { id } = req.params;
    const { photo_data } = req.body;

    if (!photo_data) {
      return res.status(400).json({ message: "Live camera photo data is required for verification" });
    }

    // Verify interview and candidate
    const intRes = await pool.query(
      `SELECT i.*, c.user_id as cand_user_id, ise.id as session_id
       FROM interviews i
       JOIN candidates c ON c.id = i.candidate_id
       LEFT JOIN interview_sessions ise ON ise.interview_id = i.id
       WHERE i.id = $1`,
      [id]
    );

    if (intRes.rows.length === 0) {
      return res.status(404).json({ message: "Interview not found" });
    }

    const interview = intRes.rows[0];
    if (interview.cand_user_id !== req.user.id) {
      return res.status(403).json({ message: "Unauthorized for this interview" });
    }

    // Run real mathematical facial verification
    const verification = await faceService.verifyFace(req.user.id, photo_data, false);

    if (!verification.verified) {
      // Log failed proctoring event
      if (interview.session_id) {
        await pool.query(
          `INSERT INTO proctoring_events (interview_session_id, event_type, severity, description, metadata)
           VALUES ($1, 'FACE_MISMATCH', 'HIGH', $2, $3)`,
          [
            interview.session_id,
            `Candidate face verification failed during interview entry: ${verification.message}`,
            JSON.stringify({ similarity: verification.similarity, confidence: verification.confidence }),
          ]
        );
      }
      return res.status(401).json({
        verified: false,
        message: verification.message,
        confidence: verification.confidence,
      });
    }

    // Face verified! Update interview session
    await pool.query(
      `UPDATE interview_sessions
       SET face_verified = true,
           status = CASE WHEN status = 'NOT_STARTED' THEN 'LIVE' ELSE status END,
           started_at = COALESCE(started_at, CURRENT_TIMESTAMP)
       WHERE interview_id = $1`,
      [id]
    );

    // Update interview status
    await pool.query(
      `UPDATE interviews SET status = 'LIVE' WHERE id = $1 AND status = 'SCHEDULED'`,
      [id]
    );

    // Log success
    if (interview.session_id) {
      await pool.query(
        `INSERT INTO proctoring_events (interview_session_id, event_type, severity, description, metadata)
         VALUES ($1, 'FACE_VERIFIED', 'INFO', $2, $3)`,
        [
          interview.session_id,
          `Candidate identity verified with ${verification.confidence}% confidence`,
          JSON.stringify({ similarity: verification.similarity, confidence: verification.confidence }),
        ]
      );
    }

    res.json({
      verified: true,
      message: `Identity verified successfully (${verification.confidence}% confidence)`,
      confidence: verification.confidence,
      interview_id: id,
    });
  } catch (error) {
    console.error("Interview face verification error:", error);
    res.status(500).json({ message: "Face verification failed", error: error.message });
  }
};

// =======================
// SUBMIT INTERVIEW EVALUATION (Interviewer)
// =======================
const submitEvaluation = async (req, res) => {
  const client = await pool.connect();
  try {
    const { id: interviewId } = req.params;
    const {
      technical_score,
      communication_score,
      problem_solving_score,
      confidence_score,
      overall_rating,
      recommendation,
      strengths,
      weaknesses,
      comments,
    } = req.body;

    if (!recommendation) {
      return res.status(400).json({ message: "Recommendation (SELECT, REJECT, HOLD) is required" });
    }

    const validRecs = ["SELECT", "REJECT", "HOLD"];
    if (!validRecs.includes(recommendation.toUpperCase())) {
      return res.status(400).json({ message: "Recommendation must be SELECT, REJECT, or HOLD" });
    }

    await client.query("BEGIN");

    // Fetch interview session
    let sessRes = await client.query(
      "SELECT id FROM interview_sessions WHERE interview_id = $1",
      [interviewId]
    );

    let sessionId;
    if (sessRes.rows.length === 0) {
      const insSess = await client.query(
        "INSERT INTO interview_sessions (interview_id, status) VALUES ($1, 'COMPLETED') RETURNING id",
        [interviewId]
      );
      sessionId = insSess.rows[0].id;
    } else {
      sessionId = sessRes.rows[0].id;
      await client.query(
        "UPDATE interview_sessions SET status = 'COMPLETED', ended_at = CURRENT_TIMESTAMP WHERE id = $1",
        [sessionId]
      );
    }

    // Upsert Evaluation
    const evalRes = await client.query(
      `INSERT INTO interview_evaluations
      (
        interview_session_id,
        technical_score,
        communication_score,
        problem_solving_score,
        confidence_score,
        overall_rating,
        recommendation,
        strengths,
        weaknesses,
        comments
      )
      VALUES
      ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      ON CONFLICT (interview_session_id)
      DO UPDATE SET
        technical_score = EXCLUDED.technical_score,
        communication_score = EXCLUDED.communication_score,
        problem_solving_score = EXCLUDED.problem_solving_score,
        confidence_score = EXCLUDED.confidence_score,
        overall_rating = EXCLUDED.overall_rating,
        recommendation = EXCLUDED.recommendation,
        strengths = EXCLUDED.strengths,
        weaknesses = EXCLUDED.weaknesses,
        comments = EXCLUDED.comments
      RETURNING *`,
      [
        sessionId,
        parseFloat(technical_score || 0),
        parseFloat(communication_score || 0),
        parseFloat(problem_solving_score || 0),
        parseFloat(confidence_score || 0),
        parseFloat(overall_rating || 0),
        recommendation.toUpperCase(),
        strengths ? strengths.trim() : null,
        weaknesses ? weaknesses.trim() : null,
        comments ? comments.trim() : null,
      ]
    );

    // Update interview status to COMPLETED
    await client.query(
      "UPDATE interviews SET status = 'COMPLETED' WHERE id = $1",
      [interviewId]
    );

    // Audit log
    await client.query(
      `INSERT INTO audit_logs (user_id, action, description, ip_address)
       VALUES ($1, $2, $3, $4)`,
      [
        req.user.id,
        "SUBMIT_INTERVIEW_EVALUATION",
        `Submitted evaluation for interview ID ${interviewId} (Recommendation: ${recommendation.toUpperCase()})`,
        req.ip || "127.0.0.1",
      ]
    );

    await client.query("COMMIT");

    res.json({
      message: "Interview evaluation submitted successfully",
      evaluation: evalRes.rows[0],
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Submit evaluation error:", error);
    res.status(500).json({ message: "Failed to submit evaluation", error: error.message });
  } finally {
    client.release();
  }
};

module.exports = {
  searchCandidates,
  createInterview,
  getInterviews,
  getInterviewById,
  verifyInterviewCandidate,
  submitEvaluation,
};
