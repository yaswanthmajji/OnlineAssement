import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { interviewAPI } from "../../services/api";
import Modal from "../../components/common/Modal";
import Toast from "../../components/common/Toast";
import {
  Video,
  PlusCircle,
  Search,
  Calendar,
  Clock,
  UserCheck,
  CheckCircle2,
  AlertTriangle,
  Award,
  ArrowRight,
  User,
  Sparkles
} from "lucide-react";

const InterviewerDashboard = () => {
  const navigate = useNavigate();
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  // Creation Modal State
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [candidateQuery, setCandidateQuery] = useState("");
  const [candidateResults, setCandidateResults] = useState([]);
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [searchingCand, setSearchingCand] = useState(false);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    scheduled_start: "",
    duration_minutes: "45",
    lockdown_level: "NONE",
  });
  const [calculatedEnd, setCalculatedEnd] = useState("");

  const fetchInterviews = async () => {
    try {
      setLoading(true);
      const res = await interviewAPI.getInterviews();
      setInterviews(res.data.interviews || []);
    } catch (err) {
      console.error("Fetch interviews error:", err);
      setToast({ type: "error", message: "Failed to load interviews" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInterviews();
  }, []);

  // Candidate Search
  const handleSearchCandidates = async (query) => {
    setCandidateQuery(query);
    if (!query.trim()) {
      setCandidateResults([]);
      return;
    }
    try {
      setSearchingCand(true);
      const res = await interviewAPI.searchCandidates(query);
      setCandidateResults(res.data.candidates || []);
    } catch (err) {
      console.error("Search error:", err);
    } finally {
      setSearchingCand(false);
    }
  };

  const handleStartTimeChange = (val) => {
    setFormData({ ...formData, scheduled_start: val });
    if (val && formData.duration_minutes) {
      const start = new Date(val);
      if (!isNaN(start.getTime())) {
        const end = new Date(start.getTime() + parseInt(formData.duration_minutes, 10) * 60 * 1000);
        setCalculatedEnd(end.toLocaleString());
      }
    }
  };

  const handleDurationChange = (val) => {
    setFormData({ ...formData, duration_minutes: val });
    if (formData.scheduled_start && val) {
      const start = new Date(formData.scheduled_start);
      if (!isNaN(start.getTime())) {
        const end = new Date(start.getTime() + parseInt(val, 10) * 60 * 1000);
        setCalculatedEnd(end.toLocaleString());
      }
    }
  };

  const handleCreateInterview = async (e) => {
    e.preventDefault();

    if (!selectedCandidate) {
      setToast({ type: "error", message: "Please search and select a candidate" });
      return;
    }
    if (!formData.title.trim() || !formData.scheduled_start) {
      setToast({ type: "error", message: "Title and Scheduled Start Date/Time are required" });
      return;
    }

    try {
      await interviewAPI.createInterview({
        candidate_id: selectedCandidate.candidate_id,
        title: formData.title.trim(),
        description: formData.description.trim(),
        scheduled_start: new Date(formData.scheduled_start).toISOString(),
        duration_minutes: parseInt(formData.duration_minutes, 10),
        lockdown_level: formData.lockdown_level,
      });

      setToast({ type: "success", message: "Interview scheduled successfully!" });
      setCreateModalOpen(false);
      setSelectedCandidate(null);
      setFormData({
        title: "",
        description: "",
        scheduled_start: "",
        duration_minutes: "45",
        lockdown_level: "NONE",
      });
      setCalculatedEnd("");
      fetchInterviews();
    } catch (err) {
      console.error("Create interview error:", err);
      setToast({ type: "error", message: err.response?.data?.message || "Failed to schedule interview" });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold mb-2">
            <Sparkles className="w-3.5 h-3.5" /> Technical Panel
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">Interviewer Portal</h1>
          <p className="text-sm text-slate-500 mt-1">
            Schedule candidate technical interviews, conduct face-verified rooms, and submit formal evaluations.
          </p>
        </div>

        <button
          onClick={() => {
            const defaultStart = new Date(Date.now() + 60 * 60 * 1000);
            const localIso = new Date(defaultStart.getTime() - defaultStart.getTimezoneOffset() * 60000)
              .toISOString()
              .slice(0, 16);
            setFormData((f) => ({ ...f, scheduled_start: localIso }));
            handleStartTimeChange(localIso);
            setCreateModalOpen(true);
          }}
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-xs font-bold shadow-md shadow-indigo-200 flex items-center gap-2 transition-all active:scale-95"
        >
          <PlusCircle className="w-4 h-4" /> Schedule New Interview
        </button>
      </div>

      {/* Interviews Grid */}
      {loading ? (
        <div className="py-20 text-center text-sm font-semibold text-slate-500">Loading interview schedule...</div>
      ) : interviews.length === 0 ? (
        <div className="p-12 rounded-3xl bg-white border border-slate-200/90 text-center space-y-4 shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-200 flex items-center justify-center mx-auto shadow-xs">
            <Video className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-slate-900">No Interviews Scheduled</h3>
          <p className="text-xs sm:text-sm text-slate-500 max-w-sm mx-auto">
            Click "Schedule New Interview" to find registered candidates and establish an interview session.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {interviews.map((item) => {
            const isCompleted = item.status === "COMPLETED";
            return (
              <div
                key={item.id}
                className="p-5 rounded-3xl bg-white border border-slate-200/90 hover:border-indigo-300 hover:shadow-md transition-all shadow-sm flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                      isCompleted
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : "bg-indigo-50 text-indigo-700 border-indigo-200"
                    }`}>
                      {item.status}
                    </span>

                    <span className="text-xs text-slate-500 font-bold flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-indigo-600" /> {item.duration_minutes} mins
                    </span>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-slate-900 line-clamp-1">{item.title}</h3>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                      {item.description || "Technical evaluation interview."}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 space-y-1.5 text-xs text-slate-700">
                    <div className="flex items-center gap-2">
                      <User className="w-3.5 h-3.5 text-indigo-600" />
                      <strong className="text-slate-900">{item.candidate_name}</strong>
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono pl-5">
                      {item.candidate_email}
                    </div>
                    <div className="text-[11px] text-indigo-700 font-bold pl-5 pt-1">
                      Scheduled: {new Date(item.scheduled_start).toLocaleString()}
                    </div>
                  </div>

                  {item.recommendation && (
                    <div className="p-2.5 rounded-xl bg-indigo-50/70 border border-indigo-200 flex items-center justify-between text-xs">
                      <span className="text-slate-600 font-medium">Recommendation:</span>
                      <strong className={`font-bold ${
                        item.recommendation === "SELECT" ? "text-emerald-700" : item.recommendation === "REJECT" ? "text-rose-700" : "text-amber-700"
                      }`}>
                        {item.recommendation} ({item.overall_rating || "—"}/10)
                      </strong>
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 flex gap-2">
                  <Link
                    to={`/interviewer/room/${item.id}`}
                    className="flex-1 py-2 px-3 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold border border-indigo-200 text-center flex items-center justify-center gap-1.5 transition-colors shadow-2xs"
                  >
                    <Video className="w-3.5 h-3.5" /> {isCompleted ? "View Room" : "Join Room & Evaluate"}
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Schedule Interview Modal */}
      <Modal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title="Schedule Technical Candidate Interview"
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleCreateInterview} className="space-y-4">
          {/* Candidate Search & Selection */}
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1.5">Search & Select Candidate *</label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5 pointer-events-none" />
              <input
                type="text"
                value={candidateQuery}
                onChange={(e) => handleSearchCandidates(e.target.value)}
                placeholder="Type candidate name, email, or code..."
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            {/* Candidate Search Dropdown Results */}
            {candidateResults.length > 0 && !selectedCandidate && (
              <div className="mt-2 max-h-40 overflow-y-auto rounded-xl bg-white border border-slate-200 divide-y divide-slate-100 p-1 shadow-lg">
                {candidateResults.map((cand) => (
                  <div
                    key={cand.candidate_id}
                    onClick={() => {
                      setSelectedCandidate(cand);
                      setCandidateResults([]);
                    }}
                    className="p-2.5 hover:bg-indigo-50/70 rounded-lg cursor-pointer flex items-center justify-between text-xs transition-colors"
                  >
                    <div>
                      <span className="font-bold text-slate-900 block">{cand.name}</span>
                      <span className="text-slate-500 text-[11px] font-mono">{cand.email}</span>
                    </div>
                    {cand.has_face_registered && (
                      <span className="text-[10px] text-emerald-700 font-bold flex items-center gap-1 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Face Profile
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Selected Candidate Badge */}
            {selectedCandidate && (
              <div className="mt-2 p-3 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-indigo-600" />
                  <div>
                    <strong className="text-slate-900">{selectedCandidate.name}</strong>
                    <span className="text-slate-500 text-[11px] font-mono ml-2">({selectedCandidate.email})</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedCandidate(null)}
                  className="text-xs font-bold text-rose-600 hover:underline"
                >
                  Change
                </button>
              </div>
            )}
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1.5">Interview Title *</label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="e.g. Senior Frontend / Full-Stack Technical Round"
              required
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1.5">Description / Agenda</label>
            <textarea
              rows={2}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Key evaluation topics, coding challenge focus, architecture."
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">Scheduled Start Date & Time *</label>
              <input
                type="datetime-local"
                value={formData.scheduled_start}
                onChange={(e) => handleStartTimeChange(e.target.value)}
                required
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">Duration (Minutes)</label>
              <input
                type="number"
                min="15"
                step="15"
                value={formData.duration_minutes}
                onChange={(e) => handleDurationChange(e.target.value)}
                required
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Section 21: Auto End Time Calculation Display */}
          <div className="p-3.5 rounded-xl bg-indigo-50/80 border border-indigo-200 text-xs text-indigo-900 space-y-1">
            <span className="font-bold text-[10px] uppercase text-indigo-700 block">Auto-Calculated End Time:</span>
            <p className="font-bold text-slate-900">{calculatedEnd || "Set start date & duration above"}</p>
          </div>

          <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setCreateModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-xs font-bold shadow-md shadow-indigo-200 active:scale-95 transition-all"
            >
              Schedule Interview
            </button>
          </div>
        </form>
      </Modal>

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

export default InterviewerDashboard;
