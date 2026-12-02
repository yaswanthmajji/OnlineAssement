import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/layouts/ProtectedRoute";

// Master Layouts
import AdminLayout from "./components/layouts/AdminLayout";
import CandidateLayout from "./components/layouts/CandidateLayout";
import InterviewerLayout from "./components/layouts/InterviewerLayout";

// Landing & Auth
import LandingPage from "./pages/LandingPage";

// Admin Pages
import AdminDashboard from "./pages/admin/AdminDashboard";
import ExamManagement from "./pages/admin/ExamManagement";
import CreateExam from "./pages/admin/CreateExam";
import ExamQuestionsEditor from "./pages/admin/ExamQuestionsEditor";
import ResultsDashboard from "./pages/admin/ResultsDashboard";
import DetailedResultView from "./pages/admin/DetailedResultView";
import ProctoringLogs from "./pages/admin/ProctoringLogs";
import AuditLogs from "./pages/admin/AuditLogs";

// Candidate Pages
import CandidateDashboard from "./pages/candidate/CandidateDashboard";
import ExamInterface from "./pages/candidate/ExamInterface";
import ExamResultSummary from "./pages/candidate/ExamResultSummary";
import InterviewRoom from "./pages/candidate/InterviewRoom";

// Interviewer Pages
import InterviewerDashboard from "./pages/interviewer/InterviewerDashboard";
import InterviewerRoom from "./pages/interviewer/InterviewerRoom";
import CandidateSearch from "./pages/interviewer/CandidateSearch";

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Portal Landing Page */}
          <Route path="/" element={<LandingPage />} />

          {/* Admin Protected Routes */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={["ADMIN"]}>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<AdminDashboard />} />
            <Route path="exams" element={<ExamManagement />} />
            <Route path="exams/create" element={<CreateExam />} />
            <Route path="exams/:id/questions" element={<ExamQuestionsEditor />} />
            <Route path="results" element={<ResultsDashboard />} />
            <Route path="results/:sessionId" element={<DetailedResultView />} />
            <Route path="proctoring" element={<ProctoringLogs />} />
            <Route path="audit-logs" element={<AuditLogs />} />
          </Route>

          {/* Candidate Protected Routes */}
          <Route
            path="/candidate"
            element={
              <ProtectedRoute allowedRoles={["CANDIDATE"]}>
                <CandidateLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<CandidateDashboard />} />
            <Route path="exam/:sessionId" element={<ExamInterface />} />
            <Route path="results/:sessionId" element={<ExamResultSummary />} />
            <Route path="interviews/:id" element={<InterviewRoom />} />
          </Route>

          {/* Interviewer Protected Routes */}
          <Route
            path="/interviewer"
            element={
              <ProtectedRoute allowedRoles={["INTERVIEWER", "ADMIN"]}>
                <InterviewerLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<InterviewerDashboard />} />
            <Route path="room/:id" element={<InterviewerRoom />} />
            <Route path="candidates" element={<CandidateSearch />} />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
