import React, { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { adminAPI } from "../../services/api";
import Toast from "../../components/common/Toast";
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  HelpCircle,
  ShieldAlert,
  Calendar,
  Clock,
  Award,
  AlertTriangle,
  User,
  Sparkles
} from "lucide-react";

const DetailedResultView = () => {
  const { sessionId } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const fetchDetails = async () => {
    try {
      setLoading(true);
      const res = await adminAPI.getDetailedResult(sessionId);
      setData(res.data);
    } catch (err) {
      console.error("Fetch detailed result error:", err);
      setToast({ type: "error", message: "Failed to load candidate submission details" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetails();
  }, [sessionId]);

  if (loading) {
    return (
      <div className="py-24 text-center">
        <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mx-auto mb-3" />
        <p className="text-sm font-semibold text-slate-500">Loading detailed submission...</p>
      </div>
    );
  }

  if (!data || !data.session) {
    return (
      <div className="py-24 text-center space-y-4">
        <p className="text-slate-500">Submission not found.</p>
        <Link to="/admin/results" className="text-indigo-600 font-bold text-sm hover:underline">
          ← Back to Results
        </Link>
      </div>
    );
  }

  const { session, questions, proctoring_events } = data;
  const pct = parseFloat(session.percentage || 0);

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      {/* Back button & Header */}
      <div className="flex items-center gap-4">
        <Link
          to="/admin/results"
          className="p-2.5 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-slate-900 shadow-xs hover:bg-slate-50 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200">
            Candidate Submission Review
          </span>
          <h1 className="text-2xl font-black text-slate-900 mt-1">{session.exam_title}</h1>
        </div>
      </div>

      {/* Candidate & Score Summary Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-indigo-50/70 via-purple-50/40 to-blue-50/60 border border-indigo-200/90 shadow-md grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Candidate Info */}
        <div className="space-y-2 border-b md:border-b-0 md:border-r border-indigo-100 pb-4 md:pb-0 md:pr-6">
          <div className="flex items-center gap-2 text-xs text-indigo-700 font-bold uppercase tracking-wider">
            <User className="w-4 h-4" /> Candidate Details
          </div>
          <h3 className="text-lg font-black text-slate-900">{session.candidate_name}</h3>
          <p className="text-xs text-slate-600 font-mono font-medium">{session.candidate_email}</p>
          <p className="text-xs text-slate-500">ID Code: <strong className="text-indigo-700">{session.candidate_code || "—"}</strong></p>
        </div>

        {/* Timing */}
        <div className="space-y-2 border-b md:border-b-0 md:border-r border-indigo-100 pb-4 md:pb-0 md:pr-6">
          <div className="flex items-center gap-2 text-xs text-blue-700 font-bold uppercase tracking-wider">
            <Clock className="w-4 h-4" /> Session Timing
          </div>
          <div className="text-xs text-slate-700 space-y-1">
            <div>Started: <strong>{session.start_time ? new Date(session.start_time).toLocaleString() : "—"}</strong></div>
            <div>Submitted: <strong>{session.submitted_at ? new Date(session.submitted_at).toLocaleString() : "—"}</strong></div>
            <div>Duration: <strong>{session.duration_minutes} mins</strong></div>
          </div>
        </div>

        {/* Score & Performance */}
        <div className="space-y-2 flex flex-col justify-center">
          <div className="flex items-center gap-2 text-xs text-emerald-700 font-bold uppercase tracking-wider">
            <Award className="w-4 h-4" /> Final Assessment Result
          </div>
          <div className="flex items-baseline gap-3">
            <span className="text-3xl font-black text-indigo-700">{session.score}</span>
            <span className="text-sm text-slate-500 font-medium">/ {session.exam_total_marks || "—"} Marks</span>
            <span className={`ml-auto px-3 py-1 rounded-full text-xs font-black border ${
              pct >= 50
                ? "bg-emerald-100 text-emerald-800 border-emerald-300"
                : "bg-rose-100 text-rose-800 border-rose-300"
            }`}>
              {pct}%
            </span>
          </div>
          <div className="flex items-center gap-4 text-xs pt-1">
            <span className="text-emerald-700 font-bold flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> {session.correct_count || 0} Correct
            </span>
            <span className="text-rose-600 font-bold flex items-center gap-1">
              <XCircle className="w-3.5 h-3.5" /> {session.wrong_count || 0} Wrong
            </span>
            <span className="text-slate-500 font-bold flex items-center gap-1">
              <HelpCircle className="w-3.5 h-3.5" /> {session.unanswered_count || 0} Unanswered
            </span>
          </div>
        </div>
      </div>

      {/* Proctoring Violations Log (if any) */}
      {proctoring_events && proctoring_events.length > 0 && (
        <div className="p-5 rounded-3xl bg-rose-50 border border-rose-200 space-y-3 shadow-xs">
          <div className="flex items-center gap-2 text-rose-800 font-bold text-sm">
            <ShieldAlert className="w-5 h-5 text-rose-600" />
            <span>Proctoring & Security Events Recorded ({proctoring_events.length})</span>
          </div>
          <div className="space-y-2">
            {proctoring_events.map((ev, i) => (
              <div key={ev.id || i} className="p-3 rounded-xl bg-white border border-rose-200 flex items-center justify-between text-xs shadow-2xs">
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                    ev.severity === "CRITICAL" ? "bg-rose-600 text-white" : "bg-amber-100 text-amber-800 border border-amber-300"
                  }`}>
                    {ev.event_type}
                  </span>
                  <span className="text-slate-800 font-medium">{ev.description}</span>
                </div>
                <span className="text-slate-400 font-mono">{new Date(ev.event_time).toLocaleTimeString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Question-by-Question Detailed Review */}
      <div className="space-y-4">
        <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <span>Question-by-Question Breakdown</span>
          <span className="text-xs font-normal text-slate-500">({questions?.length} Questions)</span>
        </h3>

        {questions?.map((q, idx) => {
          const isAnswered = q.candidate_answer !== null && q.candidate_answer !== undefined;
          const isCorrect = q.is_correct === true;
          const marksAwarded = parseFloat(q.marks_awarded || 0);

          return (
            <div
              key={q.question_id || idx}
              className={`p-6 rounded-3xl border shadow-sm space-y-4 bg-white ${
                !isAnswered
                  ? "border-slate-200/90"
                  : isCorrect
                  ? "border-emerald-300 bg-emerald-50/15"
                  : "border-rose-300 bg-rose-50/15"
              }`}
            >
              {/* Question Header */}
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <span className={`w-7 h-7 rounded-lg text-xs font-black flex items-center justify-center shrink-0 mt-0.5 ${
                    !isAnswered
                      ? "bg-slate-200 text-slate-700"
                      : isCorrect
                      ? "bg-emerald-600 text-white"
                      : "bg-rose-600 text-white"
                  }`}>
                    {idx + 1}
                  </span>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 whitespace-pre-line leading-relaxed">
                      {q.question_text}
                    </h4>
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <span className={`text-sm font-black ${marksAwarded > 0 ? "text-emerald-600" : marksAwarded < 0 ? "text-rose-600" : "text-slate-400"}`}>
                    {marksAwarded > 0 ? `+${marksAwarded}` : marksAwarded} Marks
                  </span>
                </div>
              </div>

              {/* Options Grid with Answer Highlights */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                {[
                  { key: "A", text: q.option_a },
                  { key: "B", text: q.option_b },
                  { key: "C", text: q.option_c },
                  { key: "D", text: q.option_d },
                ].map((opt) => {
                  if (!opt.text) return null;
                  const isCandChoice = q.candidate_answer === opt.key;
                  const isCorrectChoice = q.correct_answer === opt.key;

                  let optStyles = "bg-slate-50 border-slate-200 text-slate-600";
                  if (isCorrectChoice) {
                    optStyles = "bg-emerald-50 border-2 border-emerald-400 text-emerald-900 font-bold";
                  } else if (isCandChoice && !isCorrectChoice) {
                    optStyles = "bg-rose-50 border-2 border-rose-400 text-rose-800 line-through font-semibold";
                  }

                  return (
                    <div
                      key={opt.key}
                      className={`p-3 rounded-2xl border text-xs flex items-center justify-between gap-3 ${optStyles}`}
                    >
                      <div className="flex items-center gap-2.5 truncate">
                        <span className="w-5 h-5 rounded-md bg-white border border-slate-200 text-slate-700 font-bold text-[11px] flex items-center justify-center shrink-0">
                          {opt.key}
                        </span>
                        <span className="truncate">{opt.text}</span>
                      </div>
                      <div className="shrink-0 flex items-center gap-1 text-[11px]">
                        {isCandChoice && (
                          <span className="px-2 py-0.5 rounded bg-indigo-600 text-white font-bold">Candidate</span>
                        )}
                        {isCorrectChoice && (
                          <span className="px-2 py-0.5 rounded bg-emerald-600 text-white font-bold">Correct</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Explanation (if present) */}
              {q.explanation && (
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700">
                  <span className="font-bold text-slate-900 block mb-0.5">Solution Rationale:</span>
                  {q.explanation}
                </div>
              )}
            </div>
          );
        })}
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

export default DetailedResultView;
