import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { candidateAPI, interviewAPI, lockdownAPI } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import Modal from "../../components/common/Modal";
import Toast from "../../components/common/Toast";
import {
  BookOpen,
  Video,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Play,
  Shield,
  MonitorCheck,
  Lock,
  Copy,
  Calendar,
  User,
  ArrowRight,
  ExternalLink,
  Sparkles,
  Search,
  X,
  Download,
  Rocket,
  RefreshCw,
  Zap,
  Monitor,
  CheckCircle,
} from "lucide-react";

const CandidateDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("EXAMS"); // 'EXAMS' | 'INTERVIEWS'
  const [examsData, setExamsData] = useState({ upcoming: [], attempted: [] });
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [examSearch, setExamSearch] = useState("");

  // TCS iON Environment Readiness Check State
  const [readinessModalOpen, setReadinessModalOpen] = useState(false);
  const [checkingEnvironment, setCheckingEnvironment] = useState(false);
  const [closingApps, setClosingApps] = useState(false);
  const [environmentReport, setEnvironmentReport] = useState(null);
  const [activeExamSession, setActiveExamSession] = useState(null);
  const [devModeBypass, setDevModeBypass] = useState(false);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [examsRes, intRes] = await Promise.all([
        candidateAPI.getExams(),
        interviewAPI.getInterviews(),
      ]);
      setExamsData(examsRes.data);
      setInterviews(intRes.data.interviews || []);
    } catch (err) {
      console.error("Fetch candidate data error:", err);
      setToast({ type: "error", message: "Failed to load candidate portal" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // Run Environment Readiness Check (Checks running background apps)
  const runEnvironmentCheck = async (silent = false, bypass = devModeBypass) => {
    try {
      setCheckingEnvironment(true);
      const res = await lockdownAPI.checkEnvironment({ ignore_dev: bypass, strict: true, _t: Date.now() });
      setEnvironmentReport(res.data);
      if (!silent) {
        if (res.data.passed) {
          setToast({ type: "success", message: "Environment secure: All prohibited applications closed." });
        } else {
          setToast({
            type: "warning",
            message: `Detected ${res.data.totalProhibited} prohibited application(s) running.`,
          });
        }
      }
    } catch (err) {
      console.error("Environment check error:", err);
    } finally {
      setCheckingEnvironment(false);
    }
  };

  // Run initial scan once when TCS iON Readiness Modal opens or bypass changes (No continuous auto-poll loop)
  useEffect(() => {
    if (!readinessModalOpen) return;
    runEnvironmentCheck(true, devModeBypass);
  }, [readinessModalOpen, devModeBypass]);

  // 1-Click Terminate Prohibited Applications
  const handleCloseProhibitedApps = async () => {
    try {
      setClosingApps(true);
      const isElectronApp = /electron|proctorguard/i.test(navigator.userAgent || "");
      const res = await lockdownAPI.closeProhibitedApps({
        closeAll: isElectronApp,
        ignoreDev: devModeBypass,
        skipBrowsers: !isElectronApp,
        _t: Date.now(),
      });

      if (res.data.closed && res.data.closed.length > 0) {
        setToast({
          type: "success",
          message: `Closed: ${res.data.closed.join(", ")}`,
        });
      } else if (res.data.remainingCount === 0 || res.data.passed) {
        setToast({
          type: "success",
          message: "All prohibited applications have been closed successfully.",
        });
      } else {
        setToast({
          type: "warning",
          message:
            res.data.failed && res.data.failed.length > 0
              ? res.data.failed.join(" | ")
              : res.data.message || "Some background applications could not be closed automatically.",
        });
      }

      // Update environment report directly in place from the response without flickering or unmounting
      if (res.data.openApps !== undefined) {
        setEnvironmentReport({
          ...res.data,
          passed: res.data.passed ?? (res.data.openApps.length === 0),
          totalProhibited: res.data.totalProhibited ?? res.data.openApps.length,
          openApps: res.data.openApps,
        });
      } else {
        // Fallback: silent check
        await runEnvironmentCheck(true, devModeBypass);
      }
    } catch (err) {
      console.error("Close apps error:", err);
      setToast({
        type: "error",
        message: err.response?.data?.message || "Failed to automatically close applications. Please ensure backend server is active and close them manually.",
      });
    } finally {
      setClosingApps(false);
    }
  };

  const handleToggleDevBypass = async () => {
    const nextBypass = !devModeBypass;
    setDevModeBypass(nextBypass);
    await runEnvironmentCheck(false, nextBypass);
  };

  // Start Exam: Initialized session + launches TCS iON Environment Readiness Check
  const handleStartExam = async (exam) => {
    try {
      const res = await candidateAPI.startExam(exam.id);
      const data = res.data;
      const sId = data.session_id || data.session?.id;

      setActiveExamSession({
        sessionId: sId,
        examTitle: exam.title,
        examId: exam.id,
        durationMinutes: exam.duration_minutes,
        totalQuestions: exam.total_questions,
        launchToken: data.launch_token,
      });

      setReadinessModalOpen(true);
    } catch (err) {
      console.error("Start exam error:", err);
      setToast({
        type: "error",
        message: err.response?.data?.message || "Unable to start exam at this time.",
      });
    }
  };

  // Candidate enters exam after 0 apps verified
  const handleProceedToExam = () => {
    if (!environmentReport?.passed) {
      setToast({
        type: "error",
        message: "You cannot access the exam while prohibited applications are running.",
      });
      return;
    }

    try {
      sessionStorage.setItem("proctorguard_ignore_dev", devModeBypass ? "true" : "false");
      sessionStorage.setItem("proctorguard_bypass_mode", "false");
      if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
    } catch (e) {}

    setReadinessModalOpen(false);
    navigate(`/candidate/exam/${activeExamSession.sessionId}`);
  };

  const upcomingInterviews = interviews.filter((i) => i.status === "SCHEDULED" || i.status === "LIVE");
  const completedInterviews = interviews.filter((i) => i.status === "COMPLETED");

  const searchLower = examSearch.toLowerCase().trim();

  const filteredUpcomingExams = examsData.upcoming.filter((exam) =>
    searchLower === "" ||
    (exam.title && exam.title.toLowerCase().includes(searchLower)) ||
    (exam.description && exam.description.toLowerCase().includes(searchLower))
  );

  const filteredAttemptedExams = examsData.attempted.filter((exam) =>
    searchLower === "" ||
    (exam.title && exam.title.toLowerCase().includes(searchLower)) ||
    (exam.description && exam.description.toLowerCase().includes(searchLower))
  );

  return (
    <div className="space-y-8 text-slate-800">
      {/* Welcome Header */}
      <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-purple-100/90 via-indigo-50 to-blue-50 border border-indigo-200/80 shadow-md relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-200/60 border border-purple-300 text-purple-800 text-xs font-bold mb-2">
              <Sparkles className="w-3.5 h-3.5" /> Candidate Portal
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900">Welcome, {user?.name}!</h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Access your upcoming scheduled examinations and verified interview rooms.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href="http://localhost:5000/api/lockdown/download"
              download="LockdownClient.exe"
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow-md shadow-indigo-500/25"
              title="Download Windows Exam Lockdown Client (.exe)"
            >
              <Download className="w-4 h-4" />
              <span>Download Lockdown App (.exe)</span>
            </a>

            {user?.has_face_registered ? (
              <div className="px-3.5 py-2 rounded-xl bg-emerald-100 border border-emerald-300 text-emerald-800 text-xs font-bold flex items-center gap-1.5 shadow-xs">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Face ID Registered
              </div>
            ) : (
              <div className="px-3.5 py-2 rounded-xl bg-amber-100 border border-amber-300 text-amber-800 text-xs font-bold flex items-center gap-1.5 shadow-xs">
                <AlertTriangle className="w-4 h-4 text-amber-600" /> Face ID Pending
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Tabs (Section 12: EXAMS vs INTERVIEWS) */}
      <div className="flex border-b border-slate-200">
        <button
          onClick={() => setActiveTab("EXAMS")}
          className={`pb-4 px-6 text-sm font-black flex items-center gap-2 relative transition-colors ${
            activeTab === "EXAMS" ? "text-indigo-600" : "text-slate-500 hover:text-slate-800"
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>Examinations ({examsData.upcoming.length + examsData.attempted.length})</span>
          {activeTab === "EXAMS" && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-purple-500 to-indigo-500 rounded-full" />
          )}
        </button>

        <button
          onClick={() => setActiveTab("INTERVIEWS")}
          className={`pb-4 px-6 text-sm font-black flex items-center gap-2 relative transition-colors ${
            activeTab === "INTERVIEWS" ? "text-indigo-600" : "text-slate-500 hover:text-slate-800"
          }`}
        >
          <Video className="w-4 h-4" />
          <span>Interviews ({interviews.length})</span>
          {activeTab === "INTERVIEWS" && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-purple-500 to-indigo-500 rounded-full" />
          )}
        </button>
      </div>

      {/* TAB CONTENT: EXAMS */}
      {activeTab === "EXAMS" && (
        <div className="space-y-6">
          {/* Exam Search Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-3xl bg-white border border-slate-200 shadow-md">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={examSearch}
                onChange={(e) => setExamSearch(e.target.value)}
                placeholder="Search exams by exam title..."
                className="w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-indigo-500 transition-colors"
              />
              {examSearch && (
                <button
                  type="button"
                  onClick={() => setExamSearch("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition-colors"
                  title="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            {examSearch && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-indigo-700 font-bold px-3 py-1.5 rounded-xl bg-indigo-50 border border-indigo-200">
                  {filteredUpcomingExams.length + filteredAttemptedExams.length} matching result{filteredUpcomingExams.length + filteredAttemptedExams.length !== 1 ? "s" : ""}
                </span>
                <button
                  type="button"
                  onClick={() => setExamSearch("")}
                  className="text-xs text-slate-500 hover:text-slate-800 px-2 py-1 rounded-lg hover:bg-slate-100 transition-colors"
                >
                  Clear
                </button>
              </div>
            )}
          </div>

          {/* Upcoming / Not Attempted Section */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                <span>Upcoming / Available Exams</span>
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 border border-purple-200">
                  {filteredUpcomingExams.length}
                </span>
              </h3>
            </div>

            {loading ? (
              <div className="py-12 text-center text-sm text-slate-500">Loading assessments...</div>
            ) : examsData.upcoming.length === 0 ? (
              <div className="p-8 rounded-3xl bg-white border border-slate-200 text-center text-xs text-slate-500 shadow-sm">
                No upcoming exams scheduled for your profile.
              </div>
            ) : filteredUpcomingExams.length === 0 ? (
              <div className="p-8 rounded-3xl bg-white border border-slate-200 text-center space-y-3 shadow-sm">
                <p className="text-xs text-slate-500">
                  No upcoming exams match "<span className="text-indigo-600 font-semibold">{examSearch}</span>".
                </p>
                <button
                  type="button"
                  onClick={() => setExamSearch("")}
                  className="text-xs text-indigo-600 hover:text-indigo-800 font-bold underline underline-offset-4"
                >
                  Clear Search Filter
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {filteredUpcomingExams.map((exam) => {
                  const isStrict = exam.proctoring_level === "STRICT";
                  const isNormal = exam.proctoring_level === "NORMAL";

                  return (
                    <div
                      key={exam.id}
                      className="p-6 rounded-3xl bg-white border border-slate-200 hover:border-indigo-300 transition-all shadow-md hover:shadow-xl flex flex-col justify-between space-y-4 relative overflow-hidden"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span className={`text-[10px] font-black px-2.5 py-0.5 rounded-full border ${
                            isStrict
                              ? "bg-rose-50 text-rose-700 border-rose-300"
                              : isNormal
                              ? "bg-amber-50 text-amber-700 border-amber-300"
                              : "bg-slate-100 text-slate-600 border-slate-200"
                          }`}>
                            {exam.proctoring_level} PROCTORING
                          </span>

                          <span className="text-xs text-slate-500 font-bold flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-indigo-600" /> {exam.duration_minutes} mins
                          </span>
                        </div>

                        <div>
                          <h4 className="text-base font-bold text-slate-900">{exam.title}</h4>
                          <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                            {exam.description || "Comprehensive evaluation assessment."}
                          </p>
                        </div>

                        <div className="grid grid-cols-2 gap-2 p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-700">
                          <div>
                            <span className="text-slate-400 block text-[10px] uppercase font-bold">Total Marks</span>
                            <span className="font-black text-slate-900">{exam.total_marks || "—"}</span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[10px] uppercase font-bold">Questions</span>
                            <span className="font-black text-slate-900">{exam.total_questions || "—"}</span>
                          </div>
                        </div>

                        {exam.start_time && (
                          <div className="text-[11px] text-slate-500 space-y-0.5 p-2.5 rounded-xl bg-slate-50 border border-slate-100 font-medium">
                            <div>Window Starts: <strong className="text-slate-800">{new Date(exam.start_time).toLocaleString()}</strong></div>
                            <div>Window Closes: <strong className="text-slate-800">{new Date(exam.end_time).toLocaleString()}</strong></div>
                          </div>
                        )}
                      </div>

                      <div className="pt-3 border-t border-slate-100">
                        {exam.can_start ? (
                          <button
                            onClick={() => handleStartExam(exam)}
                            className={`w-full py-3 px-4 rounded-xl text-xs font-bold text-white flex items-center justify-center gap-2 shadow-md active:scale-[0.99] transition-all ${
                              isStrict
                                ? "bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-700 hover:to-pink-700 shadow-rose-500/25"
                                : "bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 shadow-indigo-500/25"
                            }`}
                          >
                            {isStrict ? <Lock className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                            <span>{isStrict ? "Start Exam (Lockdown Required)" : "Start Exam Now"}</span>
                          </button>
                        ) : (
                          <div className="p-2.5 rounded-xl bg-amber-50 text-center text-xs text-amber-800 font-bold border border-amber-200">
                            {exam.start_reason || "Scheduled for future window"}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Attempted / Completed Section */}
          <div className="space-y-4 pt-4 border-t border-slate-200">
            <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <span>Completed / Attempted Exams</span>
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 border border-emerald-200">
                {filteredAttemptedExams.length}
              </span>
            </h3>

            {examsData.attempted.length === 0 ? (
              <div className="p-8 rounded-3xl bg-white border border-slate-200 text-center text-xs text-slate-500 shadow-sm">
                No completed exams yet.
              </div>
            ) : filteredAttemptedExams.length === 0 ? (
              <div className="p-8 rounded-3xl bg-white border border-slate-200 text-center space-y-3 shadow-sm">
                <p className="text-xs text-slate-500">
                  No completed exams match "<span className="text-indigo-600 font-semibold">{examSearch}</span>".
                </p>
                <button
                  type="button"
                  onClick={() => setExamSearch("")}
                  className="text-xs text-indigo-600 hover:text-indigo-800 font-bold underline underline-offset-4"
                >
                  Clear Search Filter
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredAttemptedExams.map((exam) => {
                  const pct = parseFloat(exam.percentage || 0);
                  const isDisqualified =
                    exam.session_status === "TERMINATED" || exam.session_status === "ABORTED";

                  return (
                    <div
                      key={exam.id}
                      className={`p-5 rounded-3xl bg-white border shadow-md hover:shadow-lg transition-all flex items-center justify-between gap-4 ${
                        isDisqualified ? "border-rose-300 bg-rose-50/30" : "border-slate-200"
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          {isDisqualified ? (
                            <AlertTriangle className="w-4 h-4 text-rose-600" />
                          ) : (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          )}
                          <h4 className="text-sm font-bold text-slate-900">{exam.title}</h4>
                        </div>
                        <p className="text-xs text-slate-500">
                          {isDisqualified ? (
                            <span className="text-rose-600 font-bold">Disqualified (Malpractice Violation)</span>
                          ) : (
                            `Submitted: ${exam.submitted_at ? new Date(exam.submitted_at).toLocaleDateString() : "—"}`
                          )}
                        </p>
                      </div>

                      <div className="text-right">
                        <div className={`text-lg font-black ${isDisqualified ? "text-rose-600" : "text-slate-900"}`}>
                          {exam.score} Marks
                        </div>
                        <div className={`text-xs font-black ${isDisqualified ? "text-rose-600" : "text-indigo-600"}`}>
                          {isDisqualified ? "DISQUALIFIED" : `${pct}%`}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB CONTENT: INTERVIEWS */}
      {activeTab === "INTERVIEWS" && (
        <div className="space-y-8">
          <div className="space-y-4">
            <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <span>Scheduled Interviews</span>
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 border border-purple-200">
                {upcomingInterviews.length}
              </span>
            </h3>

            {upcomingInterviews.length === 0 ? (
              <div className="p-8 rounded-3xl bg-white border border-slate-200 text-center text-xs text-slate-500 shadow-sm">
                No live interviews scheduled at the moment.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {upcomingInterviews.map((item) => (
                  <div
                    key={item.id}
                    className="p-6 rounded-3xl bg-white border border-slate-200 hover:border-indigo-300 transition-all shadow-md hover:shadow-xl flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-700 border border-blue-200">
                          LIVE INTERVIEW
                        </span>
                        <span className="text-xs text-slate-500 font-bold">
                          {item.duration_minutes} mins
                        </span>
                      </div>

                      <div>
                        <h4 className="text-base font-bold text-slate-900">{item.title}</h4>
                        <p className="text-xs text-slate-500 mt-1">{item.description || "Video technical assessment."}</p>
                      </div>

                      <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1">
                        <div>Interviewer: <strong className="text-slate-900">{item.interviewer_name || "Assigned Panelist"}</strong></div>
                        <div>Scheduled: <strong className="text-indigo-700">{new Date(item.scheduled_start).toLocaleString()}</strong></div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100">
                      <Link
                        to={`/candidate/interviews/${item.id}`}
                        className="w-full py-3 px-4 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 shadow-md shadow-indigo-500/25 flex items-center justify-center gap-2 transition-all"
                      >
                        <Video className="w-4 h-4" /> Enter Interview (Face Verification)
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TCS iON SECURITY & ENVIRONMENT READINESS CHECK MODAL */}
      {readinessModalOpen && activeExamSession && (
        <Modal
          isOpen={readinessModalOpen}
          onClose={() => setReadinessModalOpen(false)}
          title="🛡️ TCS iON System Security & Process Lockdown"
          maxWidth="max-w-xl"
        >
          <div className="space-y-5 text-slate-800">
            {/* Header info */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div>
                <h4 className="font-bold text-slate-900 text-sm">{activeExamSession.examTitle}</h4>
                <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                  <span>Duration: {activeExamSession.durationMinutes} mins</span>
                  <span>•</span>
                  <span>Questions: {activeExamSession.totalQuestions}</span>
                </div>
              </div>
              <span className="text-[10px] font-black px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-300 uppercase">
                Zero-Tolerance Kiosk
              </span>
            </div>

            {/* Verification Status Banner */}
            {!environmentReport && checkingEnvironment ? (
              <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-center gap-3 text-xs text-indigo-900 font-bold">
                <RefreshCw className="w-4 h-4 text-indigo-600 animate-spin" />
                <span>Scanning active background processes and remote desktop tools...</span>
              </div>
            ) : environmentReport?.passed ? (
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-900 space-y-2">
                <div className="flex items-center justify-between font-black text-xs">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>ENVIRONMENT SECURE: 0 Prohibited Applications Running</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => runEnvironmentCheck(false)}
                    disabled={checkingEnvironment}
                    className="px-2.5 py-1 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-800 text-[11px] font-bold border border-emerald-300 flex items-center gap-1 transition-all"
                  >
                    <RefreshCw className={`w-3 h-3 ${checkingEnvironment ? "animate-spin text-emerald-700" : ""}`} />
                    <span>{checkingEnvironment ? "Scanning..." : "Re-scan"}</span>
                  </button>
                </div>
                <p className="text-[11px] text-emerald-700">
                  Your laptop passes all TCS iON proctoring security criteria. You may now start the locked assessment.
                </p>
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-300 text-rose-900 space-y-2">
                <div className="flex items-center justify-between font-black text-xs">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>
                      SECURITY LOCK: {environmentReport?.totalProhibited || 0} Prohibited Applications Running!
                    </span>
                  </div>
                  {checkingEnvironment && (
                    <span className="flex items-center gap-1 text-[11px] font-bold text-rose-700">
                      <RefreshCw className="w-3 h-3 animate-spin text-rose-600" /> Scanning...
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-rose-800 leading-relaxed">
                  TCS iON policy strictly blocks exam entry while unauthorized apps are open in the taskbar or background. You must close them to unlock the exam.
                </p>
              </div>
            )}

            {/* List of Detected Prohibited Applications (Remains mounted and stable) */}
            {environmentReport && !environmentReport.passed && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                  <span>Detected Running Applications:</span>
                  <span className="text-[10px] text-rose-600 font-mono">Must be closed to proceed</span>
                </div>

                <div className="max-h-48 overflow-y-auto space-y-1.5 p-2 bg-slate-50 border border-slate-200 rounded-2xl">
                  {environmentReport.openApps?.map((app, i) => (
                    <div
                      key={i}
                      className="p-2.5 rounded-xl bg-white border border-rose-200 flex items-center justify-between gap-3 text-xs shadow-xs"
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-rose-500" />
                        <div>
                          <strong className="text-slate-900 block font-semibold">{app.name}</strong>
                          <span className="text-[10px] text-slate-400 font-mono">{app.exe}</span>
                        </div>
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-rose-50 text-rose-700 border border-rose-200">
                        {app.category}
                      </span>
                    </div>
                  ))}
                </div>

                {/* 1-Click Auto Terminate & Manual Re-scan Controls */}
                <div className="pt-2 space-y-2">
                  <div className="flex flex-col sm:flex-row gap-2">
                    <button
                      type="button"
                      onClick={handleCloseProhibitedApps}
                      disabled={closingApps}
                      className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-700 hover:to-pink-700 disabled:opacity-60 text-white font-bold text-xs shadow-md shadow-rose-600/25 active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Zap className={`w-4 h-4 ${closingApps ? "animate-bounce" : ""}`} />
                      <span>{closingApps ? "Terminating Applications..." : "Close All Prohibited Apps Automatically"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => runEnvironmentCheck(false)}
                      disabled={checkingEnvironment}
                      className="py-3 px-5 rounded-xl bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-800 font-bold text-xs border border-slate-200 transition-all flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${checkingEnvironment ? "animate-spin text-indigo-600" : ""}`} />
                      <span>{checkingEnvironment ? "Scanning..." : "Re-scan Now"}</span>
                    </button>
                  </div>

                  <div className="text-[10px] text-slate-500 text-center flex items-center justify-center gap-1.5">
                    <span>Re-scan on demand: Close open applications, then click <strong>Re-scan Now</strong>.</span>
                  </div>
                </div>
              </div>
            )}

            {/* TCS iON Strict Rules Notice */}
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 space-y-1">
              <div className="font-bold text-slate-800 flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-indigo-600" />
                <span>Proctoring & 3-Warning Alert Policy during Examination:</span>
              </div>
              <ul className="list-disc list-inside space-y-0.5 text-[10px] text-slate-500">
                <li>Tab switching, window blur, or prohibited apps trigger a labeled violation alert (up to <strong>3 warnings</strong> allowed).</li>
                <li>AI webcam detection labels unauthorized objects (mobile phone, book, secondary device, multiple persons) as alerts.</li>
                <li>Any violation <strong>after 3 warnings</strong> will immediately abort and disqualify the exam.</li>
              </ul>
            </div>

            {/* Final Action / Launch Exam Button */}
            <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setReadinessModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={handleToggleDevBypass}
                  className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 ${
                    devModeBypass
                      ? "bg-purple-100 text-purple-800 border-purple-300 shadow-xs"
                      : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                  }`}
                  title="Toggle ignoring VS Code and developer editors for local testing"
                >
                  <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                  <span>Dev Mode: {devModeBypass ? "Ignoring IDEs (Active)" : "Ignore IDEs"}</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                {!environmentReport?.passed && (
                  <button
                    type="button"
                    onClick={() => {
                      try {
                        sessionStorage.setItem("proctorguard_ignore_dev", "true");
                        sessionStorage.setItem("proctorguard_bypass_mode", "true");
                        if (document.documentElement.requestFullscreen) {
                          document.documentElement.requestFullscreen().catch(() => {});
                        }
                      } catch (e) {}
                      setReadinessModalOpen(false);
                      navigate(`/candidate/exam/${activeExamSession.sessionId}`);
                    }}
                    className="text-xs text-indigo-600 hover:text-indigo-800 font-bold underline px-2 py-1 cursor-pointer"
                    title="Bypass app lockdown check and enter exam directly for testing"
                  >
                    Bypass & Test Exam →
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleProceedToExam}
                  disabled={!environmentReport?.passed}
                  className={`py-2.5 px-6 rounded-xl font-bold text-xs text-white flex items-center gap-2 shadow-md transition-all ${
                    environmentReport?.passed
                      ? "bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-600 hover:from-emerald-700 hover:to-indigo-700 shadow-emerald-600/25 active:scale-95 cursor-pointer"
                      : "bg-slate-300 text-slate-500 cursor-not-allowed opacity-60"
                  }`}
                >
                  <Rocket className="w-4 h-4" />
                  <span>
                    {environmentReport?.passed
                      ? "Enter Secure Exam (TCS iON Kiosk)"
                      : "Exam Locked (Close Open Apps First)"}
                  </span>
                </button>
              </div>
            </div>
          </div>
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

export default CandidateDashboard;
