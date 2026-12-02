import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { adminAPI } from "../../services/api";
import StatCard from "../../components/common/StatCard";
import {
  FileText,
  Clock,
  CheckCircle2,
  Users,
  Video,
  Activity,
  PlusCircle,
  BarChart3,
  ShieldAlert,
  ArrowUpRight,
  Sparkles
} from "lucide-react";

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [recentExams, setRecentExams] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [statsRes, examsRes] = await Promise.all([
        adminAPI.getStats(),
        adminAPI.getExams(),
      ]);
      setStats(statsRes.data);
      setRecentExams(examsRes.data.exams?.slice(0, 5) || []);
    } catch (err) {
      console.error("Fetch dashboard data error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  return (
    <div className="space-y-8">
      {/* Header & Quick Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold mb-2">
            <Sparkles className="w-3.5 h-3.5" /> Operations Center
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">Admin Overview</h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage assessments, proctored examinations, question banks, and live interview pipelines.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/admin/exams/create"
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-xs font-bold shadow-md shadow-indigo-200 flex items-center gap-2 transition-all active:scale-95"
          >
            <PlusCircle className="w-4 h-4" /> Create New Exam
          </Link>
          <Link
            to="/admin/results"
            className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold border border-slate-200 shadow-sm flex items-center gap-2 transition-all"
          >
            <BarChart3 className="w-4 h-4 text-indigo-600" /> View Results
          </Link>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Exams"
          value={stats?.exams?.total_exams || 0}
          icon={FileText}
          color="purple"
          description="Configured in system"
        />
        <StatCard
          title="Upcoming Exams"
          value={stats?.exams?.upcoming_exams || 0}
          icon={Clock}
          color="blue"
        />
        <StatCard
          title="Completed Sessions"
          value={stats?.sessions?.completed_sessions || 0}
          icon={CheckCircle2}
          color="emerald"
          description="Graded & evaluated"
        />
        <StatCard
          title="Registered Candidates"
          value={stats?.candidates?.total_candidates || 0}
          icon={Users}
          color="amber"
          description="With facial embeddings"
        />
      </div>

      {/* Secondary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <StatCard
          title="Interviews Conducted"
          value={stats?.interviews?.total_interviews || 0}
          icon={Video}
          color="rose"
          description={`${stats?.interviews?.upcoming_interviews || 0} upcoming sessions`}
        />
        <StatCard
          title="Active Live Sessions"
          value={stats?.sessions?.active_sessions || 0}
          icon={Activity}
          color="purple"
          description="Real-time ongoing tests"
        />
      </div>

      {/* Recent Exams Table */}
      <div className="rounded-3xl bg-white border border-slate-200/90 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Recent Exams</h3>
            <p className="text-xs text-slate-500">Latest assessments created and scheduled</p>
          </div>
          <Link
            to="/admin/exams"
            className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 transition-colors"
          >
            View All Exams <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="py-12 text-center text-sm font-semibold text-slate-500">Loading exams...</div>
        ) : recentExams.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">No exams created yet. Click "Create New Exam" above to start.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-bold text-slate-500 uppercase bg-slate-50/70">
                  <th className="py-3 px-4 rounded-l-xl">Exam Title</th>
                  <th className="py-3 px-4">Duration</th>
                  <th className="py-3 px-4">Questions</th>
                  <th className="py-3 px-4">Proctoring</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right rounded-r-xl">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentExams.map((exam) => (
                  <tr key={exam.id} className="hover:bg-indigo-50/30 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-slate-900">
                      <div>{exam.title}</div>
                      {exam.description && (
                        <div className="text-xs text-slate-500 font-normal truncate max-w-xs">{exam.description}</div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 font-medium">{exam.duration_minutes} mins</td>
                    <td className="py-3.5 px-4 text-slate-600 font-medium">
                      {exam.actual_question_count} / {exam.total_questions || "—"}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                        exam.proctoring_level === "STRICT"
                          ? "bg-rose-50 text-rose-700 border-rose-200"
                          : exam.proctoring_level === "NORMAL"
                          ? "bg-amber-50 text-amber-700 border-amber-200"
                          : "bg-slate-100 text-slate-600 border-slate-200"
                      }`}>
                        {exam.proctoring_level}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                        exam.status === "PUBLISHED" || exam.status === "SCHEDULED"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : exam.status === "DRAFT"
                          ? "bg-indigo-50 text-indigo-700 border-indigo-200"
                          : "bg-slate-100 text-slate-600 border-slate-200"
                      }`}>
                        {exam.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <Link
                        to={`/admin/exams/${exam.id}/questions`}
                        className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold border border-indigo-200 shadow-2xs transition-colors"
                      >
                        Manage Questions
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
