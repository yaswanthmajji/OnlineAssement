import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { adminAPI } from "../../services/api";
import Modal from "../../components/common/Modal";
import Toast from "../../components/common/Toast";
import {
  FileText,
  PlusCircle,
  Calendar,
  Clock,
  Trash2,
  FileCheck2,
  Eye,
  Settings2,
  Shield,
  Layers,
  ArrowRight,
  Search,
  X
} from "lucide-react";

const ExamManagement = () => {
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");

  // Scheduling Modal State
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [selectedExam, setSelectedExam] = useState(null);
  const [startTime, setStartTime] = useState("");
  const [calculatedEndTime, setCalculatedEndTime] = useState("");

  const fetchExams = async () => {
    try {
      setLoading(true);
      const res = await adminAPI.getExams();
      setExams(res.data.exams || []);
    } catch (err) {
      console.error("Fetch exams error:", err);
      setToast({ type: "error", message: "Failed to load exams" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExams();
  }, []);

  const openScheduleModal = (exam) => {
    setSelectedExam(exam);
    // Default start time: current time + 1 hour in local format YYYY-MM-DDTHH:MM
    const defaultStart = new Date(Date.now() + 60 * 60 * 1000);
    const localIso = new Date(defaultStart.getTime() - defaultStart.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);
    setStartTime(localIso);
    updateCalculatedEnd(localIso, exam.duration_minutes);
    setScheduleModalOpen(true);
  };

  const updateCalculatedEnd = (startIso, durationMinutes) => {
    if (!startIso) {
      setCalculatedEndTime("");
      return;
    }
    const start = new Date(startIso);
    if (isNaN(start.getTime())) return;
    const end = new Date(start.getTime() + (durationMinutes || 60) * 60 * 1000);
    setCalculatedEndTime(end.toLocaleString());
  };

  const handleStartTimeChange = (e) => {
    const val = e.target.value;
    setStartTime(val);
    if (selectedExam) {
      updateCalculatedEnd(val, selectedExam.duration_minutes);
    }
  };

  const handleSaveSchedule = async (e) => {
    e.preventDefault();
    if (!startTime) {
      setToast({ type: "error", message: "Start time is required" });
      return;
    }

    try {
      const res = await adminAPI.scheduleExam(selectedExam.id, new Date(startTime).toISOString());
      setToast({ type: "success", message: "Exam scheduled successfully!" });
      setScheduleModalOpen(false);
      fetchExams();
    } catch (err) {
      console.error("Schedule error:", err);
      setToast({ type: "error", message: err.response?.data?.message || "Failed to schedule exam" });
    }
  };

  const handlePublish = async (examId) => {
    try {
      await adminAPI.publishExam(examId);
      setToast({ type: "success", message: "Exam published to candidates successfully!" });
      fetchExams();
    } catch (err) {
      console.error("Publish error:", err);
      setToast({
        type: "error",
        message: err.response?.data?.message || "Failed to publish exam. Ensure questions meet target quota.",
      });
    }
  };

  const handleDelete = async (examId) => {
    if (!window.confirm("Are you sure you want to delete this exam? All candidate sessions will be deleted.")) {
      return;
    }
    try {
      await adminAPI.deleteExam(examId);
      setToast({ type: "success", message: "Exam deleted successfully" });
      fetchExams();
    } catch (err) {
      console.error("Delete error:", err);
      setToast({ type: "error", message: err.response?.data?.message || "Failed to delete exam" });
    }
  };

  const searchLower = searchTerm.toLowerCase().trim();
  const filteredExams = exams.filter((exam) =>
    searchLower === "" ||
    (exam.title && exam.title.toLowerCase().includes(searchLower)) ||
    (exam.description && exam.description.toLowerCase().includes(searchLower)) ||
    (exam.status && exam.status.toLowerCase().includes(searchLower))
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">Manage Assessments</h1>
          <p className="text-sm text-slate-500 mt-1">
            Create, schedule, configure proctoring, and publish assessment modules.
          </p>
        </div>
        <Link
          to="/admin/exams/create"
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-xs font-bold shadow-md shadow-indigo-200 flex items-center gap-2 transition-all active:scale-95"
        >
          <PlusCircle className="w-4 h-4" /> Create New Exam
        </Link>
      </div>

      {/* Exam Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-3xl bg-white border border-slate-200/90 shadow-sm">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search exams by title, description, or status..."
            className="w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-indigo-500 transition-colors"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
              title="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-indigo-700 font-bold px-3 py-1.5 rounded-xl bg-indigo-50 border border-indigo-200">
            {filteredExams.length} of {exams.length} exam{exams.length !== 1 ? "s" : ""}
          </span>
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm("")}
              className="text-xs text-slate-500 hover:text-slate-800 px-2 py-1 rounded-lg hover:bg-slate-100 transition-colors"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Exam Cards Grid */}
      {loading ? (
        <div className="py-20 text-center text-sm font-semibold text-slate-500">Loading exams...</div>
      ) : exams.length === 0 ? (
        <div className="p-12 rounded-3xl bg-white border border-slate-200/90 text-center space-y-4 shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-200 flex items-center justify-center mx-auto shadow-xs">
            <FileText className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-slate-900">No Exams Configured</h3>
          <p className="text-xs sm:text-sm text-slate-500 max-w-sm mx-auto">
            Get started by creating an assessment, adding questions, and configuring your scheduling and proctoring level.
          </p>
          <Link
            to="/admin/exams/create"
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-xs font-bold inline-flex items-center gap-2 shadow-md shadow-indigo-200 transition-all"
          >
            <PlusCircle className="w-4 h-4" /> Create First Exam
          </Link>
        </div>
      ) : filteredExams.length === 0 ? (
        <div className="p-12 rounded-3xl bg-white border border-slate-200/90 text-center space-y-3 shadow-sm">
          <p className="text-xs sm:text-sm text-slate-500">
            No exams match your search "<span className="text-indigo-600 font-semibold">{searchTerm}</span>".
          </p>
          <button
            type="button"
            onClick={() => setSearchTerm("")}
            className="text-xs text-indigo-600 hover:text-indigo-800 font-bold underline underline-offset-4"
          >
            Clear Search Filter
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredExams.map((exam) => {
            const hasRequiredQ = exam.actual_question_count >= (exam.total_questions || 1);
            return (
              <div
                key={exam.id}
                className="p-5 rounded-3xl bg-white border border-slate-200/90 hover:border-indigo-300 hover:shadow-md transition-all shadow-sm flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                      exam.status === "PUBLISHED" || exam.status === "SCHEDULED"
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : exam.status === "DRAFT"
                        ? "bg-indigo-50 text-indigo-700 border-indigo-200"
                        : "bg-slate-100 text-slate-600 border-slate-200"
                    }`}>
                      {exam.status}
                    </span>

                    <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                      exam.proctoring_level === "STRICT"
                        ? "bg-rose-50 text-rose-700 border-rose-200"
                        : exam.proctoring_level === "NORMAL"
                        ? "bg-amber-50 text-amber-700 border-amber-200"
                        : "bg-slate-100 text-slate-600 border-slate-200"
                    }`}>
                      {exam.proctoring_level} LOCKDOWN
                    </span>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-slate-900 line-clamp-1">{exam.title}</h3>
                    <p className="text-xs text-slate-500 line-clamp-2 mt-1 min-h-[32px]">
                      {exam.description || "No description provided."}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 p-3 rounded-2xl bg-slate-50 border border-slate-100 text-xs">
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-wider">Duration</span>
                      <span className="font-bold text-slate-800">{exam.duration_minutes} mins</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-wider">Questions</span>
                      <span className={`font-bold ${hasRequiredQ ? "text-emerald-600" : "text-amber-600"}`}>
                        {exam.actual_question_count} / {exam.total_questions || 0}
                      </span>
                    </div>
                  </div>

                  {exam.start_time && (
                    <div className="p-2.5 rounded-xl bg-indigo-50/70 border border-indigo-200 text-[11px] text-indigo-900 space-y-0.5">
                      <div className="flex items-center gap-1 font-bold">
                        <Clock className="w-3.5 h-3.5 text-indigo-600" /> Start: {new Date(exam.start_time).toLocaleString()}
                      </div>
                      <div className="text-slate-500 text-[10px]">
                        End: {new Date(exam.end_time).toLocaleString()}
                      </div>
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      to={`/admin/exams/${exam.id}/questions`}
                      className="py-2 px-3 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold border border-indigo-200 text-center transition-colors shadow-2xs"
                    >
                      Questions ({exam.actual_question_count})
                    </Link>

                    <button
                      onClick={() => openScheduleModal(exam)}
                      className="py-2 px-3 rounded-xl bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold border border-slate-200 text-center transition-colors flex items-center justify-center gap-1.5 shadow-2xs"
                    >
                      <Calendar className="w-3.5 h-3.5 text-indigo-600" /> Schedule
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    {exam.status === "DRAFT" && (
                      <button
                        onClick={() => handlePublish(exam.id)}
                        disabled={exam.actual_question_count < (exam.total_questions || 1)}
                        className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold border transition-colors flex items-center justify-center gap-1.5 ${
                          exam.actual_question_count >= (exam.total_questions || 1)
                            ? "bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200"
                            : "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed"
                        }`}
                        title={
                          exam.actual_question_count < (exam.total_questions || 1)
                            ? `Requires all ${exam.total_questions || 1} questions to be added. Currently ${exam.actual_question_count} added.`
                            : "Publish Exam"
                        }
                      >
                        <FileCheck2 className="w-3.5 h-3.5" />
                        {exam.actual_question_count >= (exam.total_questions || 1)
                          ? "Publish"
                          : `Publish (${exam.actual_question_count}/${exam.total_questions || 1})`}
                      </button>
                    )}
                    <button
                      onClick={() => handleDelete(exam.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors border border-transparent hover:border-rose-100"
                      title="Delete Exam"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Schedule Exam Modal */}
      {selectedExam && (
        <Modal
          isOpen={scheduleModalOpen}
          onClose={() => setScheduleModalOpen(false)}
          title={`Schedule Exam: ${selectedExam.title}`}
          maxWidth="max-w-lg"
        >
          <form onSubmit={handleSaveSchedule} className="space-y-4">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700">
              <div className="flex items-center justify-between">
                <span className="font-medium text-slate-500">Configured Duration:</span>
                <strong className="text-slate-900 font-bold">{selectedExam.duration_minutes} minutes</strong>
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">Exam Start Date & Time *</label>
              <input
                type="datetime-local"
                value={startTime}
                onChange={handleStartTimeChange}
                required
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            {/* Automatically Calculated End Time Display */}
            <div className="p-4 rounded-2xl bg-indigo-50/80 border border-indigo-200 space-y-1">
              <span className="text-[11px] font-bold text-indigo-800 uppercase tracking-wider block">
                Automatically Calculated End Date & Time
              </span>
              <p className="text-sm font-black text-slate-900">
                {calculatedEndTime || "Select a valid start time above"}
              </p>
              <p className="text-[10px] text-slate-500">
                Formula: Start Time + {selectedExam.duration_minutes} Minutes Duration. Source of truth enforced by backend.
              </p>
            </div>

            <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setScheduleModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-xs font-bold shadow-md shadow-indigo-200 active:scale-95 transition-all"
              >
                Confirm & Schedule Exam
              </button>
            </div>
          </form>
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

export default ExamManagement;
