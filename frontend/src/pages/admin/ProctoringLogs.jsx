import React, { useState, useEffect } from "react";
import { adminAPI } from "../../services/api";
import Toast from "../../components/common/Toast";
import {
  ShieldAlert,
  AlertTriangle,
  Info,
  Clock,
  Search,
  Filter,
  MonitorCheck,
  Sparkles
} from "lucide-react";

const ProctoringLogs = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedSeverity, setSelectedSeverity] = useState("ALL");
  const [toast, setToast] = useState(null);

  const fetchEvents = async () => {
    try {
      setLoading(true);
      const res = await adminAPI.getProctoringEvents();
      setEvents(res.data.events || []);
    } catch (err) {
      console.error("Fetch proctoring events error:", err);
      setToast({ type: "error", message: "Failed to load proctoring logs" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  const filteredEvents = events.filter((ev) => {
    const matchesSearch =
      ev.candidate_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ev.candidate_email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ev.event_type?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ev.exam_title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ev.interview_title?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesSeverity = selectedSeverity === "ALL" || ev.severity === selectedSeverity;
    return matchesSearch && matchesSeverity;
  });

  const getSeverityBadge = (severity) => {
    switch (severity) {
      case "CRITICAL":
        return "bg-rose-600 text-white font-bold shadow-xs";
      case "HIGH":
        return "bg-rose-50 text-rose-700 border border-rose-200 font-bold";
      case "MEDIUM":
      case "WARNING":
        return "bg-amber-50 text-amber-800 border border-amber-200 font-bold";
      default:
        return "bg-indigo-50 text-indigo-700 border border-indigo-200 font-bold";
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold mb-2">
            <ShieldAlert className="w-3.5 h-3.5" /> Security & Integrity Watch
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">Proctoring & Security Logs</h1>
          <p className="text-sm text-slate-500 mt-1">
            Real-time feed of browser alerts, unauthorized processes, face mismatches, and Windows lockdown events.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search events or candidate..."
              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-indigo-500 shadow-xs"
            />
          </div>

          <select
            value={selectedSeverity}
            onChange={(e) => setSelectedSeverity(e.target.value)}
            className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-700 font-semibold focus:outline-none shadow-xs"
          >
            <option value="ALL">All Severities</option>
            <option value="CRITICAL">Critical</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="INFO">Info</option>
          </select>
        </div>
      </div>

      {/* Events Table Card */}
      <div className="rounded-3xl bg-white border border-slate-200/90 p-6 shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-20 text-center text-sm font-semibold text-slate-500">Loading proctoring events...</div>
        ) : filteredEvents.length === 0 ? (
          <div className="py-16 text-center text-sm text-slate-500">No proctoring events recorded.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-bold text-slate-500 uppercase bg-slate-50/70">
                  <th className="py-3 px-4 rounded-l-xl">Severity</th>
                  <th className="py-3 px-4">Event Type</th>
                  <th className="py-3 px-4">Candidate</th>
                  <th className="py-3 px-4">Assessment / Interview</th>
                  <th className="py-3 px-4">Description & Metadata</th>
                  <th className="py-3 px-4 text-right rounded-r-xl">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredEvents.map((ev) => (
                  <tr key={ev.id} className="hover:bg-indigo-50/30 transition-colors">
                    <td className="py-3.5 px-4">
                      <span className={`text-[10px] uppercase font-bold px-2.5 py-0.5 rounded-full ${getSeverityBadge(ev.severity)}`}>
                        {ev.severity}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-bold text-slate-900 text-xs">
                      {ev.event_type}
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      <div className="font-bold text-slate-900">{ev.candidate_name || "—"}</div>
                      <div className="text-[11px] text-slate-500 font-mono">{ev.candidate_email}</div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-indigo-700 font-semibold">
                      {ev.exam_title || ev.interview_title || `Session #${ev.exam_session_id || ev.interview_session_id}`}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-700 max-w-md">
                      <div>{ev.description}</div>
                      {ev.metadata && (
                        <div className="text-[10px] text-slate-400 font-mono mt-0.5 truncate">
                          {typeof ev.metadata === "object" ? JSON.stringify(ev.metadata) : ev.metadata}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-500 text-right font-mono">
                      {new Date(ev.event_time).toLocaleString()}
                    </td>
                  </tr>
                ))}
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

export default ProctoringLogs;
