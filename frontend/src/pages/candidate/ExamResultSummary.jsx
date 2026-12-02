import React, { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { candidateAPI, adminAPI } from "../../services/api";
import Toast from "../../components/common/Toast";
import {
  CheckCircle2,
  XCircle,
  Award,
  ArrowRight,
  Clock,
  Sparkles,
  BookOpen
} from "lucide-react";

const ExamResultSummary = () => {
  const { sessionId } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const fetchResult = async () => {
      try {
        setLoading(true);
        const res = await adminAPI.getDetailedResult(sessionId);
        setData(res.data);
      } catch (err) {
        console.error("Fetch result error:", err);
        setToast({ type: "error", message: "Failed to load submission results" });
      } finally {
        setLoading(false);
      }
    };
    fetchResult();
  }, [sessionId]);

  if (loading) {
    return (
      <div className="py-24 text-center">
        <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mx-auto mb-3" />
        <p className="text-sm font-semibold text-slate-500">Calculating assessment results...</p>
      </div>
    );
  }

  const session = data?.session;
  const pct = parseFloat(session?.percentage || 0);
  const isPass = pct >= 50;

  return (
    <div className="max-w-2xl mx-auto space-y-6 pt-6">
      <div className="p-8 sm:p-10 rounded-3xl bg-white border border-slate-200/90 shadow-xl text-center space-y-6 relative overflow-hidden">
        {/* Colorful Glow Accent Icon */}
        <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-emerald-100 to-teal-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto shadow-md shadow-emerald-100">
          <Award className="w-10 h-10" />
        </div>

        <div>
          <span className="text-xs font-bold uppercase tracking-wider px-3.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1.5 shadow-xs">
            <CheckCircle2 className="w-3.5 h-3.5" /> Assessment Completed
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 mt-3">{session?.exam_title}</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-md mx-auto">
            Your answers have been securely recorded and evaluated against official answer keys.
          </p>
        </div>

        {/* Score Card with Colorful Classic Stat Boxes */}
        <div className="p-6 rounded-2xl bg-gradient-to-br from-slate-50 to-indigo-50/40 border border-slate-200/80 grid grid-cols-3 gap-4 shadow-xs">
          <div className="p-3 rounded-xl bg-white border border-slate-100 shadow-xs">
            <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider block">Score</span>
            <span className="text-2xl font-black text-indigo-700">{session?.score}</span>
            <span className="text-xs text-slate-500 block">/ {session?.exam_total_marks || "—"}</span>
          </div>
          <div className="p-3 rounded-xl bg-white border border-slate-100 shadow-xs">
            <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider block">Percentage</span>
            <span className={`text-2xl font-black ${isPass ? "text-emerald-600" : "text-rose-600"}`}>
              {pct}%
            </span>
            <span className={`text-xs font-semibold block ${isPass ? "text-emerald-600" : "text-rose-500"}`}>
              {isPass ? "Passed" : "Needs Review"}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-white border border-slate-100 shadow-xs">
            <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider block">Accuracy</span>
            <span className="text-2xl font-black text-purple-700">
              {session?.correct_count} / {session?.total_questions}
            </span>
            <span className="text-xs text-slate-500 font-medium block">Questions Correct</span>
          </div>
        </div>

        <div className="pt-2">
          <Link
            to="/candidate"
            className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-xs sm:text-sm font-bold shadow-lg shadow-indigo-200 inline-flex items-center justify-center gap-2 transition-all active:scale-95"
          >
            <BookOpen className="w-4 h-4" /> Return to Candidate Dashboard
          </Link>
        </div>
      </div>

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

export default ExamResultSummary;
