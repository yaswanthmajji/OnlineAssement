import React, { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { adminAPI } from "../../services/api";
import Modal from "../../components/common/Modal";
import Toast from "../../components/common/Toast";
import {
  ArrowLeft,
  PlusCircle,
  Pencil,
  Trash2,
  Eye,
  ArrowUpDown,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Send,
  FileCheck2,
  Sparkles
} from "lucide-react";

const ExamQuestionsEditor = () => {
  const { id: examId } = useParams();
  const navigate = useNavigate();

  const [exam, setExam] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  // Question Form Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState(null);
  const [formData, setFormData] = useState({
    question_text: "",
    question_type: "MCQ",
    option_a: "",
    option_b: "",
    option_c: "",
    option_d: "",
    correct_answer: "A",
    marks: "2",
    negative_marks: "0",
    explanation: "",
  });

  // Preview Modal
  const [previewQuestion, setPreviewQuestion] = useState(null);

  const fetchExamAndQuestions = async () => {
    try {
      setLoading(true);
      const [examRes, qRes] = await Promise.all([
        adminAPI.getExam(examId),
        adminAPI.getExamQuestions(examId),
      ]);
      setExam(examRes.data.exam);
      setQuestions(qRes.data.questions || []);
    } catch (err) {
      console.error("Fetch questions error:", err);
      setToast({ type: "error", message: "Failed to load exam questions" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExamAndQuestions();
  }, [examId]);

  const targetQuota = exam?.total_questions || 0;
  const isTargetMet = targetQuota > 0 && questions.length >= targetQuota;
  const isQuotaReached = targetQuota > 0 && questions.length >= targetQuota;

  const [editingTargetQuota, setEditingTargetQuota] = useState(false);
  const [newQuotaValue, setNewQuotaValue] = useState("");

  const handleUpdateTargetQuota = async (e) => {
    e.preventDefault();
    const val = parseInt(newQuotaValue, 10);
    if (isNaN(val) || val <= 0) {
      setToast({ type: "error", message: "Target questions must be at least 1" });
      return;
    }
    try {
      await adminAPI.updateExam(examId, { total_questions: val });
      setToast({ type: "success", message: `Exam target updated to ${val} questions!` });
      setEditingTargetQuota(false);
      fetchExamAndQuestions();
    } catch (err) {
      console.error("Update quota error:", err);
      setToast({ type: "error", message: "Failed to update target question quota" });
    }
  };

  const openAddModal = () => {
    if (isQuotaReached) {
      setToast({
        type: "warning",
        message: `Target question quota reached (${questions.length}/${targetQuota})! To add more questions, please increase the Target Questions quota.`,
      });
      return;
    }
    setEditingQuestion(null);
    setFormData({
      question_text: "",
      question_type: "MCQ",
      option_a: "",
      option_b: "",
      option_c: "",
      option_d: "",
      correct_answer: "A",
      marks: exam?.marks_per_question?.toString() || "2",
      negative_marks: exam?.negative_marking ? (exam?.negative_marks?.toString() || "0.5") : "0",
      explanation: "",
    });
    setModalOpen(true);
  };

  const openEditModal = (q) => {
    setEditingQuestion(q);
    setFormData({
      question_text: q.question_text || "",
      question_type: q.question_type || "MCQ",
      option_a: q.option_a || "",
      option_b: q.option_b || "",
      option_c: q.option_c || "",
      option_d: q.option_d || "",
      correct_answer: q.correct_answer || "A",
      marks: q.marks?.toString() || "2",
      negative_marks: q.negative_marks?.toString() || "0",
      explanation: q.explanation || "",
    });
    setModalOpen(true);
  };

  const handleSaveQuestion = async (e) => {
    e.preventDefault();

    if (!formData.question_text.trim()) {
      setToast({ type: "error", message: "Question text is required" });
      return;
    }
    if (!formData.option_a.trim() || !formData.option_b.trim()) {
      setToast({ type: "error", message: "Options A and B are required" });
      return;
    }
    if (!["A", "B", "C", "D"].includes(formData.correct_answer)) {
      setToast({ type: "error", message: "Please select a valid correct answer option (A, B, C, or D)" });
      return;
    }

    try {
      if (editingQuestion) {
        // Update
        await adminAPI.updateQuestion(editingQuestion.id, {
          ...formData,
          marks: parseFloat(formData.marks || 1),
          negative_marks: parseFloat(formData.negative_marks || 0),
        });
        setToast({ type: "success", message: "Question updated successfully" });
      } else {
        // Create under exam
        await adminAPI.createQuestion(examId, {
          ...formData,
          marks: parseFloat(formData.marks || 1),
          negative_marks: parseFloat(formData.negative_marks || 0),
        });
        setToast({ type: "success", message: "Question added to exam" });
      }
      setModalOpen(false);
      fetchExamAndQuestions();
    } catch (err) {
      console.error("Save question error:", err);
      setToast({ type: "error", message: err.response?.data?.message || "Failed to save question" });
    }
  };

  const handleDeleteQuestion = async (qId) => {
    if (!window.confirm("Are you sure you want to delete this question?")) return;

    try {
      await adminAPI.deleteQuestion(qId);
      setToast({ type: "success", message: "Question removed" });
      fetchExamAndQuestions();
    } catch (err) {
      console.error("Delete question error:", err);
      setToast({ type: "error", message: "Failed to delete question" });
    }
  };

  const handlePublish = async () => {
    try {
      const res = await adminAPI.publishExam(examId);
      setToast({ type: "success", message: res.data.message });
      fetchExamAndQuestions();
    } catch (err) {
      console.error("Publish error:", err);
      setToast({ type: "error", message: err.response?.data?.message || "Publish validation failed" });
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link
            to="/admin/exams"
            className="p-2.5 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-slate-900 shadow-xs hover:bg-slate-50 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200">
                Step 2 of 2
              </span>
              <h1 className="text-2xl font-black text-slate-900">{exam?.title || "Exam Questions"}</h1>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Duration: {exam?.duration_minutes}m | Proctoring: {exam?.proctoring_level} | Target: {targetQuota} Questions
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={openAddModal}
            disabled={isQuotaReached}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold shadow-md flex items-center gap-2 transition-all ${
              isQuotaReached
                ? "bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed shadow-none"
                : "bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white shadow-indigo-200 active:scale-95"
            }`}
            title={
              isQuotaReached
                ? `Target Quota Reached (${questions.length}/${targetQuota}). Edit Target Quota to add more questions.`
                : "Add Question"
            }
          >
            <PlusCircle className="w-4 h-4" />
            {isQuotaReached ? `Quota Reached (${questions.length}/${targetQuota})` : `Add Question (${questions.length}/${targetQuota})`}
          </button>
          <button
            onClick={handlePublish}
            disabled={!isTargetMet}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all shadow-md ${
              isTargetMet
                ? "bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-200 active:scale-95"
                : "bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200 shadow-none"
            }`}
            title={
              !isTargetMet
                ? `Requires all ${targetQuota} questions to be created. Currently ${questions.length}/${targetQuota} added.`
                : "Publish Exam"
            }
          >
            <FileCheck2 className="w-4 h-4" />
            {isTargetMet ? "Publish Exam" : `Add ${Math.max(0, targetQuota - questions.length)} More to Publish`}
          </button>
        </div>
      </div>

      {/* Progress & Target Status Bar with inline Quota Edit */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/90 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className={`w-4 h-4 rounded-full ${isTargetMet ? "bg-emerald-500" : "bg-amber-500 animate-pulse"}`} />
          <div>
            <div className="flex items-center gap-2.5">
              <span className="text-sm font-bold text-slate-900">
                Questions Added: {questions.length} / {targetQuota}
              </span>
              {!editingTargetQuota ? (
                <button
                  type="button"
                  onClick={() => {
                    setNewQuotaValue(targetQuota.toString());
                    setEditingTargetQuota(true);
                  }}
                  className="px-2 py-0.5 rounded text-[11px] font-semibold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 transition-colors"
                  title="Change required total questions for this exam"
                >
                  Edit Target ({targetQuota})
                </button>
              ) : (
                <form onSubmit={handleUpdateTargetQuota} className="flex items-center gap-1.5 inline-flex">
                  <input
                    type="number"
                    min="1"
                    value={newQuotaValue}
                    onChange={(e) => setNewQuotaValue(e.target.value)}
                    className="w-16 px-2 py-0.5 text-xs bg-slate-50 border border-indigo-400 rounded focus:outline-none"
                    autoFocus
                  />
                  <button
                    type="submit"
                    className="px-2 py-0.5 rounded text-[11px] font-bold bg-indigo-600 text-white hover:bg-indigo-700"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingTargetQuota(false)}
                    className="px-2 py-0.5 rounded text-[11px] text-slate-500 hover:text-slate-700"
                  >
                    Cancel
                  </button>
                </form>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {isTargetMet
                ? "All required questions have been added. You can now publish this exam for candidate attempts."
                : `Exam requires exactly ${targetQuota} questions. Add ${Math.max(0, targetQuota - questions.length)} more question(s) before publishing.`}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span className="font-medium">Status:</span>
          <span className={`px-2.5 py-0.5 rounded-full font-bold text-[11px] border ${
            exam?.status === "PUBLISHED" || exam?.status === "SCHEDULED"
              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
              : "bg-indigo-50 text-indigo-700 border-indigo-200"
          }`}>
            {exam?.status}
          </span>
        </div>
      </div>

      {/* Questions List */}
      {loading ? (
        <div className="py-16 text-center text-sm font-semibold text-slate-500">Loading questions...</div>
      ) : questions.length === 0 ? (
        <div className="p-12 rounded-3xl bg-white border border-slate-200/90 text-center space-y-4 shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-200 flex items-center justify-center mx-auto shadow-xs">
            <HelpCircle className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-slate-900">No Questions Added Yet</h3>
          <p className="text-xs sm:text-sm text-slate-500 max-w-sm mx-auto">
            Start adding questions with options and designated correct answers to build this assessment.
          </p>
          <button
            onClick={openAddModal}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-xs font-bold inline-flex items-center gap-2 shadow-md shadow-indigo-200 transition-all"
          >
            <PlusCircle className="w-4 h-4" /> Add First Question
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {questions.map((q, idx) => (
            <div
              key={q.id}
              className="p-5 rounded-2xl bg-white border border-slate-200/90 hover:border-indigo-300 transition-all shadow-sm space-y-3"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <span className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-700 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5 border border-indigo-200">
                    {idx + 1}
                  </span>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 whitespace-pre-line leading-relaxed">
                      {q.question_text}
                    </h4>
                    <div className="flex items-center gap-3 mt-2 text-xs text-slate-500 font-medium">
                      <span>Marks: <strong className="text-indigo-700">{q.marks}</strong></span>
                      {parseFloat(q.negative_marks) > 0 && (
                        <span>Penalty: <strong className="text-rose-600">-{q.negative_marks}</strong></span>
                      )}
                      <span>Correct: <strong className="text-emerald-700">Option {q.correct_answer}</strong></span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => setPreviewQuestion(q)}
                    className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                    title="Preview Question"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => openEditModal(q)}
                    className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                    title="Edit Question"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDeleteQuestion(q.id)}
                    className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                    title="Delete Question"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Options Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                {[
                  { key: "A", text: q.option_a },
                  { key: "B", text: q.option_b },
                  { key: "C", text: q.option_c },
                  { key: "D", text: q.option_d },
                ].map((opt) => (
                  opt.text && (
                    <div
                      key={opt.key}
                      className={`p-2.5 rounded-xl border text-xs flex items-center gap-2.5 ${
                        q.correct_answer === opt.key
                          ? "bg-emerald-50 border-emerald-300 text-emerald-800 font-bold"
                          : "bg-slate-50 border-slate-200 text-slate-700 font-medium"
                      }`}
                    >
                      <span className={`w-5 h-5 rounded-md text-[11px] font-bold flex items-center justify-center shrink-0 ${
                        q.correct_answer === opt.key ? "bg-emerald-600 text-white" : "bg-slate-200 text-slate-700"
                      }`}>
                        {opt.key}
                      </span>
                      <span className="truncate">{opt.text}</span>
                    </div>
                  )
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Question Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingQuestion ? "Edit Assessment Question" : "Add Question to Assessment"}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSaveQuestion} className="space-y-4">
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1.5">Question Text *</label>
            <textarea
              rows={3}
              value={formData.question_text}
              onChange={(e) => setFormData({ ...formData, question_text: e.target.value })}
              placeholder="e.g. What is the time complexity of searching in a balanced Binary Search Tree (AVL / Red-Black)?"
              required
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">Option A *</label>
              <input
                type="text"
                value={formData.option_a}
                onChange={(e) => setFormData({ ...formData, option_a: e.target.value })}
                placeholder="Option A text"
                required
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">Option B *</label>
              <input
                type="text"
                value={formData.option_b}
                onChange={(e) => setFormData({ ...formData, option_b: e.target.value })}
                placeholder="Option B text"
                required
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">Option C</label>
              <input
                type="text"
                value={formData.option_c}
                onChange={(e) => setFormData({ ...formData, option_c: e.target.value })}
                placeholder="Option C text"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">Option D</label>
              <input
                type="text"
                value={formData.option_d}
                onChange={(e) => setFormData({ ...formData, option_d: e.target.value })}
                placeholder="Option D text"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">Designated Correct Answer *</label>
              <select
                value={formData.correct_answer}
                onChange={(e) => setFormData({ ...formData, correct_answer: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-indigo-300 rounded-xl text-sm text-indigo-700 font-bold focus:bg-white focus:outline-none"
              >
                <option value="A">Option A</option>
                <option value="B">Option B</option>
                <option value="C">Option C</option>
                <option value="D">Option D</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">Marks Awarded</label>
              <input
                type="number"
                min="0.5"
                step="0.5"
                value={formData.marks}
                onChange={(e) => setFormData({ ...formData, marks: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">Negative Marks</label>
              <input
                type="number"
                min="0"
                step="0.25"
                value={formData.negative_marks}
                onChange={(e) => setFormData({ ...formData, negative_marks: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1.5">Explanation / Rationale (Optional)</label>
            <textarea
              rows={2}
              value={formData.explanation}
              onChange={(e) => setFormData({ ...formData, explanation: e.target.value })}
              placeholder="Provide solution rationale shown in candidate detailed results if enabled."
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-xs font-bold shadow-md shadow-indigo-200 active:scale-95 transition-all"
            >
              {editingQuestion ? "Update Question" : "Save Question"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Preview Modal */}
      {previewQuestion && (
        <Modal
          isOpen={!!previewQuestion}
          onClose={() => setPreviewQuestion(null)}
          title="Question Candidate Preview"
          maxWidth="max-w-xl"
        >
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-xs font-bold text-indigo-700 uppercase tracking-wider block mb-1">
                Marks: {previewQuestion.marks} | Penalty: -{previewQuestion.negative_marks}
              </span>
              <p className="text-sm font-semibold text-slate-900 whitespace-pre-line">{previewQuestion.question_text}</p>
            </div>

            <div className="space-y-2">
              {[
                { key: "A", text: previewQuestion.option_a },
                { key: "B", text: previewQuestion.option_b },
                { key: "C", text: previewQuestion.option_c },
                { key: "D", text: previewQuestion.option_d },
              ].map((opt) => (
                opt.text && (
                  <div
                    key={opt.key}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-3 text-xs text-slate-800"
                  >
                    <span className="w-5 h-5 rounded-md bg-white border border-slate-300 text-slate-700 font-bold flex items-center justify-center shrink-0">
                      {opt.key}
                    </span>
                    <span className="font-medium">{opt.text}</span>
                  </div>
                )
              ))}
            </div>

            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>Correct Answer: <strong>Option {previewQuestion.correct_answer}</strong> (Visible to Admin only)</span>
            </div>
          </div>
        </Modal>
      )}

      {toast && (
        <Toast
          type={toast.type}
          message={toast.message}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
};

export default ExamQuestionsEditor;
