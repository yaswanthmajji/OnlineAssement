import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { adminAPI } from "../../services/api";
import Toast from "../../components/common/Toast";
import {
  FilePlus2,
  ArrowLeft,
  Clock,
  HelpCircle,
  Shield,
  Layers,
  Sparkles,
  Info
} from "lucide-react";

const CreateExam = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    duration_minutes: "60",
    total_questions: "5",
    marks_per_question: "2",
    negative_marking: false,
    negative_marks: "0.5",
    randomize_questions: false,
    randomize_options: false,
    proctoring_level: "NONE", // 'NONE' | 'NORMAL' | 'STRICT'
  });

  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === "checkbox" ? checked : value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.title.trim()) {
      setToast({ type: "error", message: "Exam title is required" });
      return;
    }

    const duration = parseInt(formData.duration_minutes, 10);
    if (isNaN(duration) || duration <= 0) {
      setToast({ type: "error", message: "Please provide a valid duration in minutes" });
      return;
    }

    setLoading(true);
    try {
      const payload = {
        ...formData,
        duration_minutes: duration,
        total_questions: parseInt(formData.total_questions || 0, 10),
        marks_per_question: parseFloat(formData.marks_per_question || 1),
        negative_marks: formData.negative_marking ? parseFloat(formData.negative_marks || 0) : 0,
      };

      const res = await adminAPI.createExam(payload);
      setLoading(false);

      const createdExam = res.data.exam;
      setToast({ type: "success", message: "Exam created! Redirecting to add questions..." });

      // Step 3 & 4: Redirect directly to Question Management page for this exam
      setTimeout(() => {
        navigate(`/admin/exams/${createdExam.id}/questions`);
      }, 1000);
    } catch (err) {
      setLoading(false);
      console.error("Create exam error:", err);
      setToast({
        type: "error",
        message: err.response?.data?.message || "Failed to create exam",
      });
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Back link & Header */}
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
              Step 1 of 2
            </span>
            <h1 className="text-2xl font-black text-slate-900">Create Assessment</h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Configure assessment parameters and security level. You will add questions in Step 2.
          </p>
        </div>
      </div>

      {/* Main Form Card */}
      <form onSubmit={handleSubmit} className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/90 shadow-md space-y-6">
        {/* Basic Details */}
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-2 flex items-center gap-2">
            <Layers className="w-4 h-4 text-indigo-600" /> Assessment Details
          </h3>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1.5">Exam Title *</label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="e.g. Advanced Data Structures & Algorithms Evaluation"
              required
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1.5">Description / Candidate Instructions</label>
            <textarea
              name="description"
              rows={3}
              value={formData.description}
              onChange={handleChange}
              placeholder="Provide instructions regarding permitted reference materials, guidelines, and conduct expectations."
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>
        </div>

        {/* Timing and Questions Configuration */}
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-2 flex items-center gap-2">
            <Clock className="w-4 h-4 text-blue-600" /> Timing & Scoring Structure
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">Duration (Minutes) *</label>
              <input
                type="number"
                name="duration_minutes"
                min="1"
                value={formData.duration_minutes}
                onChange={handleChange}
                required
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500 transition-colors"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">Target Total Questions *</label>
              <input
                type="number"
                name="total_questions"
                min="1"
                value={formData.total_questions}
                onChange={handleChange}
                required
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500 transition-colors"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">Marks Per Question</label>
              <input
                type="number"
                name="marks_per_question"
                min="0.5"
                step="0.5"
                value={formData.marks_per_question}
                onChange={handleChange}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500 transition-colors"
              />
            </div>
          </div>

          {/* Negative Marking */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                name="negative_marking"
                checked={formData.negative_marking}
                onChange={handleChange}
                className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span className="text-xs font-bold text-slate-800">Enable Negative Marking Penalty</span>
            </label>

            {formData.negative_marking && (
              <div className="pt-2 pl-7 max-w-xs">
                <label className="text-xs font-bold text-slate-700 block mb-1">Negative Marks Deducted per Wrong Answer</label>
                <input
                  type="number"
                  name="negative_marks"
                  min="0"
                  step="0.25"
                  value={formData.negative_marks}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 focus:outline-none focus:border-indigo-500"
                />
              </div>
            )}
          </div>
        </div>

        {/* Proctoring Level Configuration */}
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-2 flex items-center gap-2">
            <Shield className="w-4 h-4 text-emerald-600" /> Security & Proctoring Level
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* NONE */}
            <div
              onClick={() => setFormData({ ...formData, proctoring_level: "NONE" })}
              className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                formData.proctoring_level === "NONE"
                  ? "bg-indigo-50/80 border-indigo-400 shadow-sm"
                  : "bg-slate-50 border-slate-200 hover:border-slate-300"
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className={`text-xs font-bold ${formData.proctoring_level === "NONE" ? "text-indigo-900" : "text-slate-800"}`}>
                  NONE
                </span>
                <span className="w-3.5 h-3.5 rounded-full border border-slate-400 flex items-center justify-center">
                  {formData.proctoring_level === "NONE" && <span className="w-2 h-2 rounded-full bg-indigo-600" />}
                </span>
              </div>
              <p className="text-xs text-slate-500">Standard web exam without browser or OS lockdown restrictions.</p>
            </div>

            {/* NORMAL */}
            <div
              onClick={() => setFormData({ ...formData, proctoring_level: "NORMAL" })}
              className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                formData.proctoring_level === "NORMAL"
                  ? "bg-amber-50/80 border-amber-400 shadow-sm"
                  : "bg-slate-50 border-slate-200 hover:border-slate-300"
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className={`text-xs font-bold ${formData.proctoring_level === "NORMAL" ? "text-amber-900" : "text-slate-800"}`}>
                  NORMAL
                </span>
                <span className="w-3.5 h-3.5 rounded-full border border-slate-400 flex items-center justify-center">
                  {formData.proctoring_level === "NORMAL" && <span className="w-2 h-2 rounded-full bg-amber-600" />}
                </span>
              </div>
              <p className="text-xs text-slate-500">Browser proctoring with tab switch & blur detection, camera stream monitoring.</p>
            </div>

            {/* STRICT */}
            <div
              onClick={() => setFormData({ ...formData, proctoring_level: "STRICT" })}
              className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                formData.proctoring_level === "STRICT"
                  ? "bg-rose-50/80 border-rose-400 shadow-sm"
                  : "bg-slate-50 border-slate-200 hover:border-slate-300"
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className={`text-xs font-bold ${formData.proctoring_level === "STRICT" ? "text-rose-900" : "text-slate-800"}`}>
                  STRICT LOCKDOWN
                </span>
                <span className="w-3.5 h-3.5 rounded-full border border-slate-400 flex items-center justify-center">
                  {formData.proctoring_level === "STRICT" && <span className="w-2 h-2 rounded-full bg-rose-600" />}
                </span>
              </div>
              <p className="text-xs text-slate-500">Requires dedicated Windows Kiosk Client. Blocks unauthorized apps & Alt+Tab.</p>
            </div>
          </div>
        </div>

        {/* Submit */}
        <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
          <Link
            to="/admin/exams"
            className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-xs font-bold shadow-md shadow-indigo-200 active:scale-95 transition-all flex items-center gap-2"
          >
            {loading ? "Saving Exam..." : "Save & Proceed to Questions (Step 2) →"}
          </button>
        </div>
      </form>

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

export default CreateExam;
