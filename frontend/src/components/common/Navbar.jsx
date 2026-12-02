import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { ShieldCheck, LogOut, User, Sparkles } from "lucide-react";

const Navbar = () => {
  const { user, logout, isAdmin, isCandidate, isInterviewer } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  const getDashboardPath = () => {
    if (isAdmin) return "/admin";
    if (isCandidate) return "/candidate";
    if (isInterviewer) return "/interviewer";
    return "/";
  };

  const roleColors = {
    ADMIN: "bg-rose-100 text-rose-700 border-rose-300",
    CANDIDATE: "bg-purple-100 text-purple-700 border-purple-300",
    INTERVIEWER: "bg-blue-100 text-blue-700 border-blue-300",
  }[user?.role] || "bg-slate-100 text-slate-700 border-slate-300";

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 bg-white/95 backdrop-blur-xl shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link to={getDashboardPath()} className="flex items-center gap-2.5 group">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-purple-600 via-indigo-600 to-blue-500 flex items-center justify-center shadow-md shadow-indigo-500/25 group-hover:scale-105 transition-transform">
            <ShieldCheck className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-base text-slate-900 tracking-tight">ProctorGuard</span>
              <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-purple-100 text-purple-700 border border-purple-200">v2.0</span>
            </div>
            <p className="text-[11px] text-slate-500 hidden sm:block">Assessment & Interview System</p>
          </div>
        </Link>

        {/* User Info & Actions */}
        {user ? (
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex flex-col text-right">
              <div className="flex items-center justify-end gap-2">
                <span className="text-sm font-bold text-slate-800">{user.name}</span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${roleColors}`}>
                  {user.role}
                </span>
              </div>
              <span className="text-xs text-slate-500">{user.email}</span>
            </div>

            {user.photo_data ? (
              <img
                src={user.photo_data}
                alt={user.name}
                className="w-9 h-9 rounded-full object-cover border border-purple-400 shadow-sm"
              />
            ) : (
              <div className="w-9 h-9 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600">
                <User className="w-4 h-4" />
              </div>
            )}

            <button
              onClick={handleLogout}
              className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all duration-200"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <Link
            to="/"
            className="px-4 py-2 text-xs font-bold text-white bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 rounded-xl shadow-md shadow-indigo-500/25 transition-all"
          >
            Sign In
          </Link>
        )}
      </div>
    </header>
  );
};

export default Navbar;
