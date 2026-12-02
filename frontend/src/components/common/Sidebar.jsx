import React from "react";
import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  FilePlus2,
  FileText,
  HelpCircle,
  Calendar,
  BarChart3,
  ShieldAlert,
  History,
  Video,
  Users,
  CheckSquare
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";

const Sidebar = () => {
  const { user, isAdmin, isCandidate, isInterviewer } = useAuth();
  const location = useLocation();

  const isActive = (path) => location.pathname === path;

  const adminLinks = [
    { name: "Overview", path: "/admin", icon: LayoutDashboard },
    { name: "Manage Exams", path: "/admin/exams", icon: FileText },
    { name: "Create Exam", path: "/admin/exams/create", icon: FilePlus2 },
    { name: "Exam Results", path: "/admin/results", icon: BarChart3 },
    { name: "Proctoring Logs", path: "/admin/proctoring", icon: ShieldAlert },
    { name: "Audit Trail", path: "/admin/audit-logs", icon: History },
  ];

  const candidateLinks = [
    { name: "My Dashboard", path: "/candidate", icon: LayoutDashboard },
  ];

  const interviewerLinks = [
    { name: "Interviews", path: "/interviewer", icon: Video },
    { name: "Candidate Search", path: "/interviewer/candidates", icon: Users },
  ];

  let links = [];
  if (isAdmin) links = adminLinks;
  else if (isCandidate) links = candidateLinks;
  else if (isInterviewer) links = interviewerLinks;

  return (
    <aside className="w-64 border-r border-slate-200/80 bg-white/95 min-h-[calc(100vh-4rem)] p-4 flex flex-col justify-between hidden md:flex shadow-xs">
      <div className="space-y-6">
        <div className="px-3">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">Navigation</p>
        </div>
        <nav className="space-y-1.5">
          {links.map((link) => {
            const Icon = link.icon;
            const active = isActive(link.path);
            return (
              <Link
                key={link.path}
                to={link.path}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${
                  active
                    ? "bg-gradient-to-r from-purple-50 to-indigo-50 text-indigo-700 border border-indigo-200 shadow-xs"
                    : "text-slate-600 hover:text-indigo-600 hover:bg-slate-50"
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? "text-indigo-600" : "text-slate-400"}`} />
                {link.name}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* System Status Footnote */}
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-indigo-50/60 to-purple-50/40 border border-indigo-100">
        <div className="flex items-center gap-2 mb-1">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-xs font-bold text-slate-800">Lockdown Server</span>
        </div>
        <p className="text-[11px] text-slate-500 font-medium">Windows Kiosk Protocol Active</p>
      </div>
    </aside>
  );
};

export default Sidebar;
