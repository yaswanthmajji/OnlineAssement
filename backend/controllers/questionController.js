const pool = require("../db");

// =======================
// GET QUESTIONS FOR SPECIFIC EXAM
// =======================
const getExamQuestions = async (req, res) => {
  try {
    const { examId } = req.params;

    if (req.user.role === "ADMIN") {
      const ownerRes = await pool.query("SELECT created_by FROM exams WHERE id = $1", [examId]);
      if (ownerRes.rows.length === 0) {
        return res.status(404).json({ message: "Exam not found" });
      }
      if (ownerRes.rows[0].created_by !== req.user.id) {
        return res.status(403).json({ message: "Access denied: Exam belongs to another admin account" });
      }
    }

    const result = await pool.query(
      `SELECT q.id, q.question_text, q.question_type, q.option_a, q.option_b, q.option_c, q.option_d,
              q.correct_answer, q.marks, q.negative_marks, q.explanation, eq.question_order, eq.id as exam_question_id
       FROM exam_questions eq
       JOIN questions q ON q.id = eq.question_id
       WHERE eq.exam_id = $1
       ORDER BY eq.question_order ASC, q.id ASC`,
      [examId]
    );

    res.json({
      message: "Questions fetched successfully",
      questions: result.rows,
    });
  } catch (error) {
    console.error("Get exam questions error:", error);
    res.status(500).json({ message: "Failed to fetch questions", error: error.message });
  }
};

// =======================
// CREATE QUESTION FOR EXAM
// =======================
const createQuestionForExam = async (req, res) => {
  const client = await pool.connect();
  try {
    const { examId } = req.params;
    const {
      question_text,
      question_type,
      option_a,
      option_b,
      option_c,
      option_d,
      correct_answer,
      marks,
      negative_marks,
      explanation,
    } = req.body;

    if (!question_text || !question_text.trim()) {
      return res.status(400).json({ message: "Question text is required" });
    }

    if (!correct_answer) {
      return res.status(400).json({ message: "Correct answer selection is required" });
    }

    const type = question_type || "MCQ";
    const normalizedCorrect = correct_answer.toString().trim().toUpperCase();

    // Verify option validation
    if (type === "MCQ") {
      if (!option_a || !option_b) {
        return res.status(400).json({ message: "Options A and B are required for multiple choice questions" });
      }
      if (!["A", "B", "C", "D"].includes(normalizedCorrect)) {
        return res.status(400).json({ message: "Correct option must be A, B, C, or D" });
      }
    }

    await client.query("BEGIN");

    // Check exam
    const examRes = await client.query(
      "SELECT id, organization_id, created_by, marks_per_question, negative_marks, total_questions FROM exams WHERE id = $1",
      [examId]
    );
    if (examRes.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Exam not found" });
    }

    const exam = examRes.rows[0];
    if (req.user.role === "ADMIN" && exam.created_by !== req.user.id) {
      await client.query("ROLLBACK");
      return res.status(403).json({ message: "Access denied: You can only add questions to exams you created" });
    }
    const declaredTotalQ = parseInt(exam.total_questions, 10) || 0;

    // Check if exam question quota has already been reached
    const countRes = await client.query(
      "SELECT COUNT(*)::int as count FROM exam_questions WHERE exam_id = $1",
      [examId]
    );
    const currentQCount = countRes.rows[0].count;

    // Strict Quota Enforcement: Hard stop when declared question limit is reached
    if (declaredTotalQ > 0 && currentQCount >= declaredTotalQ) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        message: `Question limit reached! This exam is configured for a maximum of ${declaredTotalQ} question(s). You already have ${currentQCount}/${declaredTotalQ} questions. To add more questions, please edit the Target Questions quota in exam settings.`,
      });
    }

    const orgId = exam.organization_id || 1;
    const qMarks = marks !== undefined && marks !== "" ? parseFloat(marks) : (exam.marks_per_question || 1);
    const qNegMarks = negative_marks !== undefined && negative_marks !== "" ? parseFloat(negative_marks) : (exam.negative_marks || 0);

    // Get next order
    const orderRes = await client.query(
      "SELECT COALESCE(MAX(question_order), 0) + 1 as next_order FROM exam_questions WHERE exam_id = $1",
      [examId]
    );
    const nextOrder = orderRes.rows[0].next_order;

    // Insert Question
    const questionRes = await client.query(
      `INSERT INTO questions
      (
        organization_id,
        question_text,
        question_type,
        option_a,
        option_b,
        option_c,
        option_d,
        correct_answer,
        marks,
        negative_marks,
        explanation
      )
      VALUES
      ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING *`,
      [
        orgId,
        question_text.trim(),
        type,
        option_a ? option_a.trim() : null,
        option_b ? option_b.trim() : null,
        option_c ? option_c.trim() : null,
        option_d ? option_d.trim() : null,
        normalizedCorrect,
        qMarks,
        qNegMarks,
        explanation ? explanation.trim() : null,
      ]
    );

    const newQuestion = questionRes.rows[0];

    // Link in exam_questions
    await client.query(
      `INSERT INTO exam_questions (exam_id, question_id, question_order, marks, negative_marks)
       VALUES ($1, $2, $3, $4, $5)`,
      [examId, newQuestion.id, nextOrder, qMarks, qNegMarks]
    );

    // Update exam total marks (do not overwrite declared total_questions)
    await client.query(
      `UPDATE exams
       SET total_marks = (SELECT COALESCE(SUM(q.marks), 0) FROM exam_questions eq JOIN questions q ON q.id = eq.question_id WHERE eq.exam_id = $1)
       WHERE id = $1`,
      [examId]
    );

    await client.query("COMMIT");

    res.status(201).json({
      message: "Question added to exam successfully",
      question: {
        ...newQuestion,
        question_order: nextOrder,
      },
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Create question error:", error);
    res.status(500).json({ message: "Failed to create question", error: error.message });
  } finally {
    client.release();
  }
};

// =======================
// UPDATE QUESTION
// =======================
const updateQuestion = async (req, res) => {
  const client = await pool.connect();
  try {
    const { id } = req.params;
    const {
      question_text,
      question_type,
      option_a,
      option_b,
      option_c,
      option_d,
      correct_answer,
      marks,
      negative_marks,
      explanation,
    } = req.body;

    const existing = await client.query("SELECT * FROM questions WHERE id = $1", [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ message: "Question not found" });
    }

    if (req.user.role === "ADMIN") {
      const ownerRes = await client.query(
        `SELECT e.created_by FROM exam_questions eq JOIN exams e ON e.id = eq.exam_id WHERE eq.question_id = $1`,
        [id]
      );
      if (ownerRes.rows.some((r) => r.created_by !== req.user.id)) {
        return res.status(403).json({ message: "Access denied: Question belongs to another admin account" });
      }
    }

    const type = question_type || existing.rows[0].question_type;
    const normalizedCorrect = correct_answer ? correct_answer.toString().trim().toUpperCase() : existing.rows[0].correct_answer;
    const qMarks = marks !== undefined && marks !== "" ? parseFloat(marks) : existing.rows[0].marks;
    const qNegMarks = negative_marks !== undefined && negative_marks !== "" ? parseFloat(negative_marks) : existing.rows[0].negative_marks;

    await client.query("BEGIN");

    const result = await client.query(
      `UPDATE questions
       SET question_text = COALESCE($1, question_text),
           question_type = $2,
           option_a = COALESCE($3, option_a),
           option_b = COALESCE($4, option_b),
           option_c = COALESCE($5, option_c),
           option_d = COALESCE($6, option_d),
           correct_answer = $7,
           marks = $8,
           negative_marks = $9,
           explanation = COALESCE($10, explanation)
       WHERE id = $11
       RETURNING *`,
      [
        question_text ? question_text.trim() : null,
        type,
        option_a !== undefined ? option_a : null,
        option_b !== undefined ? option_b : null,
        option_c !== undefined ? option_c : null,
        option_d !== undefined ? option_d : null,
        normalizedCorrect,
        qMarks,
        qNegMarks,
        explanation !== undefined ? explanation : null,
        id,
      ]
    );

    // Update marks in exam_questions link as well
    await client.query(
      "UPDATE exam_questions SET marks = $1, negative_marks = $2 WHERE question_id = $3",
      [qMarks, qNegMarks, id]
    );

    await client.query("COMMIT");

    res.json({
      message: "Question updated successfully",
      question: result.rows[0],
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Update question error:", error);
    res.status(500).json({ message: "Failed to update question", error: error.message });
  } finally {
    client.release();
  }
};

// =======================
// DELETE QUESTION
// =======================
const deleteQuestion = async (req, res) => {
  const client = await pool.connect();
  try {
    const { id } = req.params;

    await client.query("BEGIN");

    if (req.user.role === "ADMIN") {
      const ownerRes = await client.query(
        `SELECT e.created_by FROM exam_questions eq JOIN exams e ON e.id = eq.exam_id WHERE eq.question_id = $1`,
        [id]
      );
      if (ownerRes.rows.some((r) => r.created_by !== req.user.id)) {
        await client.query("ROLLBACK");
        return res.status(403).json({ message: "Access denied: Question belongs to another admin account" });
      }
    }

    // Find linked exams to recalculate total marks later
    const linkedExams = await client.query("SELECT DISTINCT exam_id FROM exam_questions WHERE question_id = $1", [id]);

    await client.query("DELETE FROM exam_questions WHERE question_id = $1", [id]);
    await client.query("DELETE FROM questions WHERE id = $1", [id]);

    for (const row of linkedExams.rows) {
      await client.query(
        `UPDATE exams
         SET total_questions = (SELECT COUNT(*) FROM exam_questions WHERE exam_id = $1),
             total_marks = (SELECT COALESCE(SUM(q.marks), 0) FROM exam_questions eq JOIN questions q ON q.id = eq.question_id WHERE eq.exam_id = $1)
         WHERE id = $1`,
        [row.exam_id]
      );
    }

    await client.query("COMMIT");

    res.json({ message: "Question deleted successfully" });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Delete question error:", error);
    res.status(500).json({ message: "Failed to delete question", error: error.message });
  } finally {
    client.release();
  }
};

// =======================
// REORDER QUESTIONS
// =======================
const reorderQuestions = async (req, res) => {
  const client = await pool.connect();
  try {
    const { examId } = req.params;
    const { orderList } = req.body; // Array of { questionId, order }

    if (!Array.isArray(orderList)) {
      return res.status(400).json({ message: "orderList array is required" });
    }

    if (req.user.role === "ADMIN") {
      const ownerRes = await client.query("SELECT created_by FROM exams WHERE id = $1", [examId]);
      if (ownerRes.rows.length === 0) {
        return res.status(404).json({ message: "Exam not found" });
      }
      if (ownerRes.rows[0].created_by !== req.user.id) {
        return res.status(403).json({ message: "Access denied: Exam belongs to another admin account" });
      }
    }

    await client.query("BEGIN");

    for (const item of orderList) {
      await client.query(
        "UPDATE exam_questions SET question_order = $1 WHERE exam_id = $2 AND question_id = $3",
        [item.order, examId, item.questionId]
      );
    }

    await client.query("COMMIT");

    res.json({ message: "Questions reordered successfully" });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Reorder questions error:", error);
    res.status(500).json({ message: "Failed to reorder questions", error: error.message });
  } finally {
    client.release();
  }
};

module.exports = {
  getExamQuestions,
  createQuestionForExam,
  updateQuestion,
  deleteQuestion,
  reorderQuestions,
};
