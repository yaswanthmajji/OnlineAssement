import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { Loader2 } from "lucide-react";

export const ProtectedRoute = ({ children, allowedRoles = [] }) => {
  const { user, isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50/40 to-purple-50/20 flex flex-col items-center justify-center">
        <Loader2 className="w-10 h-10 text-indigo-600 animate-spin mb-4" />
        <p className="text-sm font-semibold text-slate-600">Verifying session credentials...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user?.role)) {
    // Redirect to proper role dashboard
    if (user?.role === "ADMIN") return <Navigate to="/admin" replace />;
    if (user?.role === "CANDIDATE") return <Navigate to="/candidate" replace />;
    if (user?.role === "INTERVIEWER") return <Navigate to="/interviewer" replace />;
    return <Navigate to="/" replace />;
  }

  return children;
};

export default ProtectedRoute;
