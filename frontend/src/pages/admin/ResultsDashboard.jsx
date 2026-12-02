import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { adminAPI } from "../../services/api";
import Toast from "../../components/common/Toast";
import {
  BarChart3,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  ShieldAlert,
  ArrowRight,
  Eye,
  Percent,
  Award,
  Sparkles
} from "lucide-react";

const ResultsDashboard = () => {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [toast, setToast] = useState(null);

  const fetchResults = async () => {
    try {
      setLoading(true);
      const res = await adminAPI.getResults();
      setResults(res.data.results || []);
    } catch (err) {
      console.error("Fetch results error:", err);
      setToast({ type: "error", message: "Failed to load candidate results" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResults();
  }, []);

  const filteredResults = results.filter((r) => {
    const q = searchTerm.toLowerCase();
    return (
      r.candidate_name?.toLowerCase().includes(q) ||
      r.candidate_email?.toLowerCase().includes(q) ||
      r.exam_title?.toLowerCase().includes(q) ||
      r.candidate_code?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold mb-2">
            <Sparkles className="w-3.5 h-3.5" /> Analytics & Grades
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">Assessment Results</h1>
          <p className="text-sm text-slate-500 mt-1">
            Review completed candidate submissions, scores, question breakdowns, and proctoring events.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search candidate or exam..."
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500 shadow-xs"
          />
        </div>
      </div>

      {/* Results Table Card */}
      <div className="rounded-3xl bg-white border border-slate-200/90 p-6 shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-20 text-center text-sm font-semibold text-slate-500">Loading results...</div>
        ) : filteredResults.length === 0 ? (
          <div className="py-16 text-center text-sm text-slate-500">
            {searchTerm ? "No results match your search query." : "No exam submissions recorded yet."}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-bold text-slate-500 uppercase bg-slate-50/70">
                  <th className="py-3 px-4 rounded-l-xl">Candidate</th>
                  <th className="py-3 px-4">Assessment</th>
                  <th className="py-3 px-4">Submitted At</th>
                  <th className="py-3 px-4">Score</th>
                  <th className="py-3 px-4">Correct / Total</th>
                  <th className="py-3 px-4">Percentage</th>
                  <th className="py-3 px-4">Proctoring Status</th>
                  <th className="py-3 px-4 text-right rounded-r-xl">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredResults.map((res) => {
                  const pct = parseFloat(res.percentage || 0);
                  const isPass = pct >= 50;
                  return (
                    <tr key={res.session_id} className="hover:bg-indigo-50/30 transition-colors">
                      <td className="py-4 px-4">
                        <div className="font-bold text-slate-900">{res.candidate_name}</div>
                        <div className="text-xs text-slate-500 font-mono">{res.candidate_email}</div>
                      </td>
                      <td className="py-4 px-4">
                        <div className="font-semibold text-slate-800">{res.exam_title}</div>
                        <div className="text-[11px] text-slate-400">Max Marks: {res.exam_total_marks || "—"}</div>
                      </td>
                      <td className="py-4 px-4 text-xs text-slate-600 font-medium">
                        {res.submitted_at ? new Date(res.submitted_at).toLocaleString() : "—"}
                      </td>
                      <td className="py-4 px-4">
                        <span className="font-black text-indigo-700 text-base">{res.score}</span>
                      </td>
                      <td className="py-4 px-4 text-xs">
                        <span className="text-emerald-700 font-bold">{res.correct_count}</span>
                        <span className="text-slate-400"> / {res.total_questions}</span>
                        <span className="text-rose-600 font-medium ml-2">({res.wrong_count} wrong)</span>
                      </td>
                      <td className="py-4 px-4">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                          isPass
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-rose-50 text-rose-700 border-rose-200"
                        }`}>
                          {pct}%
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-1.5">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                            res.security_status === "SECURE"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-rose-50 text-rose-700 border-rose-200"
                          }`}>
                            {res.security_status || "SECURE"}
                          </span>
                          {res.proctoring_violations_count > 0 && (
                            <span className="text-[10px] text-rose-600 flex items-center gap-0.5 font-bold" title="Proctoring Violations">
                              <ShieldAlert className="w-3.5 h-3.5" /> {res.proctoring_violations_count}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-4 text-right">
                        <Link
                          to={`/admin/results/${res.session_id}`}
                          className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold border border-indigo-200 inline-flex items-center gap-1 transition-colors shadow-2xs"
                        >
                          Review <Eye className="w-3.5 h-3.5" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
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

export default ResultsDashboard;
