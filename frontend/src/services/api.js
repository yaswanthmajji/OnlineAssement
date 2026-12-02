import axios from "axios";

const API = axios.create({
  baseURL: "http://localhost:5000",
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor to attach JWT token
API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for auth errors
API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Don't auto-redirect if we are checking lockdown token
      if (!error.config.url.includes("/api/lockdown")) {
        console.warn("Unauthorized API call, session may have expired.");
      }
    }
    return Promise.reject(error);
  }
);

// Auth Services
export const authAPI = {
  login: (data) => API.post("/api/auth/login", data),
  register: (data) => API.post("/api/auth/register", data),
  getMe: () => API.get("/api/auth/me"),
  logout: () => API.post("/api/auth/logout"),
  registerFace: (photo_data) => API.post("/api/auth/face/register", { photo_data }),
  verifyFace: (photo_data) => API.post("/api/auth/face/verify", { photo_data }),
};

// Admin Services
export const adminAPI = {
  getStats: () => API.get("/api/exams/stats"),
  getExams: (search) => API.get(search ? `/api/exams?search=${encodeURIComponent(search)}` : "/api/exams"),
  getExam: (id) => API.get(`/api/exams/${id}`),
  createExam: (data) => API.post("/api/exams", data),
  updateExam: (id, data) => API.put(`/api/exams/${id}`, data),
  deleteExam: (id) => API.delete(`/api/exams/${id}`),
  scheduleExam: (id, start_time) => API.put(`/api/exams/${id}/schedule`, { start_time }),
  publishExam: (id) => API.post(`/api/exams/${id}/publish`),
  
  // Questions
  getExamQuestions: (examId) => API.get(`/api/exams/${examId}/questions`),
  createQuestion: (examId, data) => API.post(`/api/exams/${examId}/questions`, data),
  updateQuestion: (id, data) => API.put(`/api/questions/${id}`, data),
  deleteQuestion: (id) => API.delete(`/api/questions/${id}`),
  reorderQuestions: (examId, orderList) => API.put(`/api/exams/${examId}/questions/reorder`, { orderList }),

  // Results & Logs
  getResults: () => API.get("/api/results"),
  getDetailedResult: (sessionId) => API.get(`/api/results/${sessionId}`),
  getProctoringEvents: () => API.get("/api/proctoring/events"),
  getAuditLogs: () => API.get("/api/proctoring/audit-logs"),
};

// Candidate Services
export const candidateAPI = {
  getExams: (search) => API.get(search ? `/api/candidate/exams?search=${encodeURIComponent(search)}` : "/api/candidate/exams"),
  startExam: (examId) => API.post(`/api/candidate/exams/${examId}/start`),
  getExamSession: (sessionId) => API.get(`/api/candidate/exam-sessions/${sessionId}`),
  saveAnswer: (sessionId, questionId, answer) =>
    API.post(`/api/candidate/exam-sessions/${sessionId}/answers`, { question_id: questionId, answer }),
  submitExam: (sessionId, data) => API.post(`/api/candidate/exam-sessions/${sessionId}/submit`, data || {}),
  abortExam: (sessionId, data) => API.post(`/api/candidate/exam-sessions/${sessionId}/abort`, data || {}),
};

// Interview Services
export const interviewAPI = {
  searchCandidates: (query) => API.get(`/api/interviews/candidates/search?query=${encodeURIComponent(query || "")}`),
  createInterview: (data) => API.post("/api/interviews", data),
  getInterviews: () => API.get("/api/interviews"),
  getInterview: (id) => API.get(`/api/interviews/${id}`),
  verifyCandidateFace: (id, photo_data) => API.post(`/api/interviews/${id}/verify`, { photo_data }),
  submitEvaluation: (id, data) => API.post(`/api/interviews/${id}/evaluation`, data),
};

// Lockdown & Proctoring Services
export const lockdownAPI = {
  authorize: (token, client_info) => API.post("/api/lockdown/authorize", { token, client_info }),
  heartbeat: (data) => API.post("/api/lockdown/heartbeat", data),
  logEvent: (data) => API.post("/api/lockdown/event", data),
  complete: (data) => API.post("/api/lockdown/complete", data),
  launchLocal: (token, apiUrl) => API.post("/api/lockdown/launch-local", { token, apiUrl }),
  checkEnvironment: (params) => API.get("/api/lockdown/check-environment", { params }),
  closeProhibitedApps: (data) => API.post("/api/lockdown/close-prohibited", data || {}),
  downloadUrl: "/api/lockdown/download",
};

export const proctoringAPI = {
  logEvent: (data) => API.post("/api/proctoring/events", data),
};

export default API;
