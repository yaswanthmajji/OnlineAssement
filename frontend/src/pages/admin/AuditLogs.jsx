import React, { useState, useEffect } from "react";
import { adminAPI } from "../../services/api";
import Toast from "../../components/common/Toast";
import { History, Search, User, Shield, Terminal, Sparkles } from "lucide-react";

const AuditLogs = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [toast, setToast] = useState(null);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const res = await adminAPI.getAuditLogs();
      setLogs(res.data.logs || []);
    } catch (err) {
      console.error("Fetch audit logs error:", err);
      setToast({ type: "error", message: "Failed to load audit trail" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const filteredLogs = logs.filter((log) => {
    const q = searchTerm.toLowerCase();
    return (
      log.user_name?.toLowerCase().includes(q) ||
      log.user_email?.toLowerCase().includes(q) ||
      log.action?.toLowerCase().includes(q) ||
      log.description?.toLowerCase().includes(q)
    );
  });

  const getRoleBadge = (role) => {
    switch (role?.toUpperCase()) {
      case "ADMIN":
        return "bg-purple-50 text-purple-700 border-purple-200";
      case "CANDIDATE":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "INTERVIEWER":
        return "bg-blue-50 text-blue-700 border-blue-200";
      default:
        return "bg-slate-100 text-slate-700 border-slate-200";
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold mb-2">
            <History className="w-3.5 h-3.5" /> Immutable Event Ledger
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">System Audit Trail</h1>
          <p className="text-sm text-slate-500 mt-1">
            Immutable log of system authentications, exam publishing, scheduling, and administrative actions.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search audit trail..."
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500 shadow-xs"
          />
        </div>
      </div>

      {/* Logs Table Card */}
      <div className="rounded-3xl bg-white border border-slate-200/90 p-6 shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-20 text-center text-sm font-semibold text-slate-500">Loading audit trail...</div>
        ) : filteredLogs.length === 0 ? (
          <div className="py-16 text-center text-sm text-slate-500">No audit logs recorded yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-bold text-slate-500 uppercase bg-slate-50/70">
                  <th className="py-3 px-4 rounded-l-xl">Action</th>
                  <th className="py-3 px-4">Actor</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4">IP Address</th>
                  <th className="pb-3 px-4 text-right rounded-r-xl">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-indigo-50/30 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-xs text-indigo-700">
                      {log.action}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-bold text-slate-900">
                      {log.user_name || "System"}
                      {log.user_email && (
                        <div className="text-[11px] text-slate-500 font-normal font-mono">{log.user_email}</div>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${getRoleBadge(log.user_role)}`}>
                        {log.user_role || "SYSTEM"}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-700 max-w-sm font-medium">
                      {log.description}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-500 font-mono">
                      {log.ip_address || "127.0.0.1"}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-500 text-right font-mono">
                      {new Date(log.created_at).toLocaleString()}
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

export default AuditLogs;
