import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import CameraCapture from "../components/common/CameraCapture";
import Toast from "../components/common/Toast";
import {
  ShieldCheck,
  Lock,
  UserCheck,
  Video,
  MonitorCheck,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  User,
  ArrowRight,
  Sparkles,
  Camera,
  CheckCircle2,
  AlertCircle
} from "lucide-react";

const LandingPage = () => {
  const { login, register, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const [selectedRole, setSelectedRole] = useState("CANDIDATE"); // 'ADMIN' | 'CANDIDATE' | 'INTERVIEWER'
  const [authMode, setAuthMode] = useState("login"); // 'login' | 'register'

  // Clean form states (No pre-filled demo credentials)
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [photoData, setPhotoData] = useState(null);
  const [showPassword, setShowPassword] = useState(false);

  // Status & Feedback
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const handleSelectRole = (roleKey) => {
    setSelectedRole(roleKey);
  };

  const handleSwitchAuthMode = (mode) => {
    setAuthMode(mode);
    setName("");
    setEmail("");
    setPassword("");
    setConfirmPassword("");
    setPhotoData(null);
  };

  // If already logged in, redirect
  React.useEffect(() => {
    if (isAuthenticated && user) {
      if (user.role === "ADMIN") navigate("/admin");
      else if (user.role === "CANDIDATE") navigate("/candidate");
      else if (user.role === "INTERVIEWER") navigate("/interviewer");
    }
  }, [isAuthenticated, user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (authMode === "register") {
      if (!name.trim() || !email.trim() || !password) {
        setToast({ type: "error", message: "All fields are required" });
        return;
      }
      if (password !== confirmPassword) {
        setToast({ type: "error", message: "Passwords do not match" });
        return;
      }
      if (password.length < 6) {
        setToast({ type: "error", message: "Password must be at least 6 characters" });
        return;
      }
      if (selectedRole === "CANDIDATE" && !photoData) {
        setToast({
          type: "warning",
          message: "Candidate registration requires live face photo capture for reference verification.",
        });
        return;
      }

      setLoading(true);
      const res = await register({
        name: name.trim(),
        email: email.trim(),
        password,
        role: selectedRole,
        photo_data: photoData,
      });
      setLoading(false);

      if (res.success) {
        setToast({ type: "success", message: "Registration successful! Redirecting..." });
        if (selectedRole === "ADMIN") navigate("/admin");
        else if (selectedRole === "CANDIDATE") navigate("/candidate");
        else if (selectedRole === "INTERVIEWER") navigate("/interviewer");
      } else {
        setToast({ type: "error", message: res.message });
      }
    } else {
      // Login
      const cleanEmail = email.trim();
      const cleanPassword = password.trim();

      if (!cleanEmail || !cleanPassword) {
        setToast({ type: "error", message: "Please enter your email and password" });
        return;
      }

      setLoading(true);
      const res = await login(cleanEmail, cleanPassword);
      setLoading(false);

      if (res.success) {
        setToast({ type: "success", message: `Welcome back, ${res.user.name}!` });
        if (res.user.role === "ADMIN") navigate("/admin");
        else if (res.user.role === "CANDIDATE") navigate("/candidate");
        else if (res.user.role === "INTERVIEWER") navigate("/interviewer");
      } else {
        setToast({ type: "error", message: res.message });
      }
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50/40 to-purple-50/30 text-slate-800 flex flex-col justify-between selection:bg-purple-500 selection:text-white relative overflow-hidden">
      {/* Background glowing pastel accents */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-purple-300/25 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 right-1/4 w-96 h-96 bg-blue-300/25 rounded-full blur-3xl pointer-events-none" />

      {/* Header */}
      <header className="max-w-7xl mx-auto w-full px-6 py-6 flex items-center justify-between z-10 border-b border-slate-200/60 bg-white/70 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-purple-600 via-indigo-600 to-blue-500 flex items-center justify-center shadow-lg shadow-indigo-500/25">
            <ShieldCheck className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-black text-xl text-slate-900 tracking-tight">ProctorGuard</span>
              <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 border border-purple-200">
                PROCTORING & LOCKDOWN
              </span>
            </div>
            <p className="text-xs text-slate-500">Enterprise Assessment & Interview Platform</p>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto w-full px-6 py-8 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center z-10">
        {/* Left Column: Platform Overview & Feature Showcase */}
        <div className="lg:col-span-6 space-y-8">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-purple-100/90 border border-purple-200 text-purple-700 text-xs font-bold backdrop-blur-md">
            <Sparkles className="w-3.5 h-3.5 text-purple-600" />
            <span>Next-Generation Kiosk & Native OS Lockdown</span>
          </div>

          <div className="space-y-4">
            <h1 className="text-4xl sm:text-5xl font-black text-slate-900 tracking-tight leading-tight">
              Secure Online Assessments & <span className="gradient-text">Proctored Interviews</span>
            </h1>
            <p className="text-base text-slate-600 leading-relaxed max-w-xl">
              A unified assessment engine featuring server-authoritative timers, automated mathematical face verification, live AI proctoring, and native Windows OS Lockdown for strict cheating prevention.
            </p>
          </div>

          {/* Feature highlights */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="p-4 rounded-2xl bg-white/95 border border-slate-200 shadow-md shadow-indigo-100/20 hover:border-purple-300 hover:shadow-lg transition-all">
              <div className="w-8 h-8 rounded-lg bg-purple-100 flex items-center justify-center text-purple-600 mb-2.5">
                <MonitorCheck className="w-4 h-4" />
              </div>
              <h4 className="text-sm font-bold text-slate-900 mb-1">Windows Lockdown Client</h4>
              <p className="text-xs text-slate-500">Restricts unauthorized apps, task switching, and remote screen sharing tools natively.</p>
            </div>

            <div className="p-4 rounded-2xl bg-white/95 border border-slate-200 shadow-md shadow-indigo-100/20 hover:border-blue-300 hover:shadow-lg transition-all">
              <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600 mb-2.5">
                <UserCheck className="w-4 h-4" />
              </div>
              <h4 className="text-sm font-bold text-slate-900 mb-1">Face Verification</h4>
              <p className="text-xs text-slate-500">Cosine similarity feature vectors matching live camera candidates to registration face.</p>
            </div>

            <div className="p-4 rounded-2xl bg-white/95 border border-slate-200 shadow-md shadow-indigo-100/20 hover:border-emerald-300 hover:shadow-lg transition-all">
              <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-600 mb-2.5">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <h4 className="text-sm font-bold text-slate-900 mb-1">3 Proctoring Levels</h4>
              <p className="text-xs text-slate-500">Configurable NONE, NORMAL (browser tab & camera), and STRICT (native OS lockdown).</p>
            </div>

            <div className="p-4 rounded-2xl bg-white/95 border border-slate-200 shadow-md shadow-indigo-100/20 hover:border-amber-300 hover:shadow-lg transition-all">
              <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center text-amber-600 mb-2.5">
                <Video className="w-4 h-4" />
              </div>
              <h4 className="text-sm font-bold text-slate-900 mb-1">Live Interview Evaluation</h4>
              <p className="text-xs text-slate-500">Real-time candidate ratings, recommendation scoring, and PostgreSQL audit logging.</p>
            </div>
          </div>
        </div>

        {/* Right Column: Interactive Role Selector & Authentication Card */}
        <div className="lg:col-span-6 flex justify-center">
          <div className="w-full max-w-md p-6 sm:p-8 rounded-3xl bg-white/95 border border-slate-200/90 shadow-2xl shadow-indigo-100/50 backdrop-blur-xl relative">
            {/* Role Switcher Tabs */}
            <div className="mb-6">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-2">
                Select Your Portal Role
              </label>
              <div className="grid grid-cols-3 gap-2 p-1.5 rounded-2xl bg-slate-100 border border-slate-200">
                {[
                  { key: "CANDIDATE", label: "Candidate" },
                  { key: "ADMIN", label: "Admin" },
                  { key: "INTERVIEWER", label: "Interviewer" },
                ].map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => handleSelectRole(item.key)}
                    className={`py-2 px-3 rounded-xl text-xs font-bold transition-all ${
                      selectedRole === item.key
                        ? "bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md shadow-indigo-500/25"
                        : "text-slate-600 hover:text-slate-900 hover:bg-white"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Auth Mode Toggle (Login vs Register) */}
            <div className="flex border-b border-slate-200 mb-6">
              <button
                type="button"
                onClick={() => handleSwitchAuthMode("login")}
                className={`flex-1 pb-3 text-sm font-bold transition-colors text-center relative ${
                  authMode === "login" ? "text-indigo-600" : "text-slate-500 hover:text-slate-700"
                }`}
              >
                Sign In
                {authMode === "login" && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-purple-500 to-indigo-500 rounded-full" />
                )}
              </button>
              <button
                type="button"
                onClick={() => handleSwitchAuthMode("register")}
                className={`flex-1 pb-3 text-sm font-bold transition-colors text-center relative ${
                  authMode === "register" ? "text-indigo-600" : "text-slate-500 hover:text-slate-700"
                }`}
              >
                Register New Account
                {authMode === "register" && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-purple-500 to-indigo-500 rounded-full" />
                )}
              </button>
            </div>

            {/* Auth Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              {authMode === "register" && (
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1.5">Full Name</label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Alex Morgan"
                      required
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-colors"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">Email Address or Username</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type={authMode === "register" ? "email" : "text"}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={
                      authMode === "login"
                        ? `Enter ${selectedRole.toLowerCase()} email or username`
                        : "name@example.com"
                    }
                    required
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">Password</label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      authMode === "login"
                        ? "Enter your password"
                        : "Create a password (min 6 characters)"
                    }
                    required
                    className="w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-3 text-slate-400 hover:text-slate-700 transition-colors"
                    tabIndex={-1}
                    title={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {authMode === "register" && (
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1.5">Confirm Password</label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirm your password"
                      required
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-colors"
                    />
                  </div>
                </div>
              )}

              {/* Candidate Face Registration Camera Widget */}
              {authMode === "register" && selectedRole === "CANDIDATE" && (
                <div className="p-3.5 rounded-2xl bg-purple-50/60 border border-purple-200">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-1.5">
                      <Camera className="w-4 h-4 text-purple-600" />
                      <span className="text-xs font-bold text-slate-800">Registration Face Capture</span>
                    </div>
                    {photoData ? (
                      <span className="text-[11px] font-bold text-emerald-600 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Attached
                      </span>
                    ) : (
                      <span className="text-[11px] font-bold text-amber-600 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5" /> Required
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 mb-3">
                    A live camera photo is required to establish your reference face embedding for proctored exams and interviews.
                  </p>
                  <CameraCapture onCapture={(photo) => setPhotoData(photo)} initialPhoto={photoData} />
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 py-3 px-4 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 shadow-lg shadow-indigo-500/25 active:scale-[0.99] transition-all flex items-center justify-center gap-2"
              >
                {loading ? (
                  <span>Signing In...</span>
                ) : (
                  <>
                    <span>
                      {authMode === "register"
                        ? `Register as ${selectedRole}`
                        : `Sign In to ${selectedRole === "ADMIN" ? "Admin" : selectedRole === "INTERVIEWER" ? "Interviewer" : "Candidate"} Dashboard`}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="max-w-7xl mx-auto w-full px-6 py-6 border-t border-slate-200/80 text-center text-xs text-slate-500 z-10">
        <p>© 2026 ProctorGuard Assessment & Interview System. Secure Windows Native Lockdown Kiosk Engine.</p>
      </footer>

      {/* Toast Alert */}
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

export default LandingPage;
