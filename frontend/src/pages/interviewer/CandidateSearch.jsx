import React, { useState, useEffect } from "react";
import { interviewAPI } from "../../services/api";
import Toast from "../../components/common/Toast";
import { Search, User, CheckCircle2, AlertTriangle, Calendar, Sparkles } from "lucide-react";

const CandidateSearch = () => {
  const [candidates, setCandidates] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const fetchCandidates = async (query = "") => {
    try {
      setLoading(true);
      const res = await interviewAPI.searchCandidates(query);
      setCandidates(res.data.candidates || []);
    } catch (err) {
      console.error("Search error:", err);
      setToast({ type: "error", message: "Failed to search candidates" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCandidates();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchCandidates(searchTerm);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold mb-2">
            <Sparkles className="w-3.5 h-3.5" /> Identity Registry
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">Candidate Directory</h1>
          <p className="text-sm text-slate-500 mt-1">
            Browse registered candidate profiles and biometric verification status.
          </p>
        </div>

        <form onSubmit={handleSearch} className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by name, email, or code..."
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-indigo-500 shadow-xs"
          />
        </form>
      </div>

      <div className="rounded-3xl bg-white border border-slate-200/90 p-6 shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-20 text-center text-sm font-semibold text-slate-500">Searching candidate directory...</div>
        ) : candidates.length === 0 ? (
          <div className="py-16 text-center text-sm text-slate-500">No candidates found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-bold text-slate-500 uppercase bg-slate-50/70">
                  <th className="py-3 px-4 rounded-l-xl">Candidate</th>
                  <th className="py-3 px-4">Candidate Code</th>
                  <th className="py-3 px-4">Biometric Status</th>
                  <th className="py-3 px-4 text-right rounded-r-xl">Registered Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {candidates.map((cand) => (
                  <tr key={cand.candidate_id} className="hover:bg-indigo-50/30 transition-colors">
                    <td className="py-4 px-4 font-bold text-slate-900">
                      <div>{cand.name}</div>
                      <div className="text-xs text-slate-500 font-mono font-normal">{cand.email}</div>
                    </td>
                    <td className="py-4 px-4 font-mono text-xs text-indigo-700 font-bold">
                      {cand.candidate_code}
                    </td>
                    <td className="py-4 px-4">
                      {cand.has_face_registered ? (
                        <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200 flex items-center gap-1.5 w-fit">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Face Profile Registered
                        </span>
                      ) : (
                        <span className="text-[11px] font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200 flex items-center gap-1.5 w-fit">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-600" /> Pending Registration
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-4 text-xs text-slate-500 text-right font-mono">
                      {new Date(cand.created_at).toLocaleDateString()}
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

export default CandidateSearch;
