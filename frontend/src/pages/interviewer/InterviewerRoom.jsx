import React, { useState, useEffect, useRef } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { interviewAPI } from "../../services/api";
import Toast from "../../components/common/Toast";
import {
  Video,
  ShieldCheck,
  UserCheck,
  Clock,
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  Award,
  FileCheck2,
  User,
  Star,
  PhoneOff,
  Sparkles
} from "lucide-react";

const InterviewerRoom = () => {
  const { id: interviewId } = useParams();
  const navigate = useNavigate();

  const [interview, setInterview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submittingEval, setSubmittingEval] = useState(false);
  const [toast, setToast] = useState(null);

  // Evaluation Form State (Section 26 Requirements)
  const [evalData, setEvalData] = useState({
    technical_score: "85",
    communication_score: "80",
    problem_solving_score: "90",
    confidence_score: "85",
    overall_rating: "8.5",
    recommendation: "SELECT", // 'SELECT' | 'REJECT' | 'HOLD'
    strengths: "",
    weaknesses: "",
    comments: "",
  });

  const interviewerVideoRef = useRef(null);
  const [stream, setStream] = useState(null);

  const fetchInterview = async () => {
    try {
      setLoading(true);
      const res = await interviewAPI.getInterview(interviewId);
      const data = res.data.interview;
      setInterview(data);

      if (data.recommendation) {
        setEvalData({
          technical_score: data.technical_score?.toString() || "85",
          communication_score: data.communication_score?.toString() || "80",
          problem_solving_score: data.problem_solving_score?.toString() || "90",
          confidence_score: data.confidence_score?.toString() || "85",
          overall_rating: data.overall_rating?.toString() || "8.5",
          recommendation: data.recommendation || "SELECT",
          strengths: data.strengths || "",
          weaknesses: data.weaknesses || "",
          comments: data.comments || "",
        });
      }
    } catch (err) {
      console.error("Fetch interview room error:", err);
      setToast({ type: "error", message: "Failed to load interview room" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInterview();

    navigator.mediaDevices?.getUserMedia({ video: true, audio: true })
      .then((mediaStream) => {
        setStream(mediaStream);
        if (interviewerVideoRef.current) {
          interviewerVideoRef.current.srcObject = mediaStream;
        }
      })
      .catch((err) => console.warn("Interviewer video access:", err.message));

    return () => {
      if (stream) stream.getTracks().forEach((t) => t.stop());
    };
  }, [interviewId]);

  const handleEvalChange = (e) => {
    const { name, value } = e.target;
    setEvalData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmitEvaluation = async (e) => {
    e.preventDefault();
    setSubmittingEval(true);

    try {
      await interviewAPI.submitEvaluation(interviewId, evalData);
      setToast({ type: "success", message: "Candidate evaluation submitted successfully!" });
      fetchInterview();
    } catch (err) {
      console.error("Submit evaluation error:", err);
      setToast({ type: "error", message: err.response?.data?.message || "Failed to submit evaluation" });
    } finally {
      setSubmittingEval(false);
    }
  };

  if (loading) {
    return (
      <div className="py-24 text-center">
        <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mx-auto mb-3" />
        <p className="text-sm font-semibold text-slate-500">Connecting to live interview room...</p>
      </div>
    );
  }

  if (!interview) {
    return (
      <div className="py-24 text-center space-y-4">
        <p className="text-slate-500">Interview session not found.</p>
        <Link to="/interviewer" className="text-indigo-600 font-bold text-sm hover:underline">
          ← Back to Interviewer Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link
            to="/interviewer"
            className="p-2.5 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-slate-900 shadow-xs hover:bg-slate-50 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200">
              Interviewer Panel View
            </span>
            <h1 className="text-2xl font-black text-slate-900 mt-1">{interview.title}</h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {interview.face_verified ? (
            <div className="px-3.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold flex items-center gap-1.5 shadow-xs">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Candidate Face Verified
            </div>
          ) : (
            <div className="px-3.5 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 text-xs font-bold flex items-center gap-1.5 shadow-xs">
              <AlertTriangle className="w-4 h-4 text-amber-600" /> Waiting for Candidate Face Verification
            </div>
          )}
        </div>
      </div>

      {/* Main Grid: Candidate Info & Video (Left) + Evaluation Form (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Video & Candidate Profile */}
        <div className="lg:col-span-6 space-y-6">
          {/* Video Mockup Screen */}
          <div className="relative aspect-video rounded-3xl bg-slate-950 border border-slate-300 shadow-xl overflow-hidden flex items-center justify-center">
            <video
              ref={interviewerVideoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover transform -scale-x-100"
            />
            <div className="absolute top-3 left-3 px-2.5 py-1 bg-black/70 backdrop-blur-md rounded-lg text-xs font-bold text-white flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>LIVE PANEL ROOM</span>
            </div>
          </div>

          {/* Candidate Profile Details Card */}
          <div className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-sm space-y-4">
            <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <User className="w-4 h-4 text-indigo-600" /> Candidate Profile & Verification
            </h4>

            <div className="flex items-start gap-4">
              {interview.candidate_photo ? (
                <img
                  src={interview.candidate_photo}
                  alt={interview.candidate_name}
                  className="w-16 h-16 rounded-2xl object-cover border-2 border-indigo-200 shrink-0 shadow-xs"
                />
              ) : (
                <div className="w-16 h-16 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600 shrink-0">
                  <User className="w-8 h-8" />
                </div>
              )}

              <div className="space-y-1">
                <h3 className="text-base font-bold text-slate-900">{interview.candidate_name}</h3>
                <p className="text-xs text-slate-500 font-mono">{interview.candidate_email}</p>
                <div className="flex items-center gap-2 pt-1 text-[11px]">
                  <span className="text-slate-500">Candidate Code:</span>
                  <span className="font-mono text-indigo-700 font-bold">{interview.candidate_code || "CND-REF"}</span>
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 space-y-2 text-xs text-slate-700">
              <div className="flex justify-between">
                <span className="text-slate-500">Scheduled Time:</span>
                <strong className="text-slate-900">{new Date(interview.scheduled_start).toLocaleString()}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Biometric Verification:</span>
                <strong className={interview.face_verified ? "text-emerald-700 font-bold" : "text-amber-700 font-bold"}>
                  {interview.face_verified ? "✓ Confirmed by AI Facial Match" : "⏳ Pending Entry"}
                </strong>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Formal Candidate Evaluation Form */}
        <div className="lg:col-span-6">
          <form
            onSubmit={handleSubmitEvaluation}
            className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/90 shadow-sm space-y-5"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Award className="w-4 h-4 text-indigo-600" /> Candidate Evaluation Matrix
                </h3>
                <p className="text-xs text-slate-500">Record ratings and final hiring recommendation.</p>
              </div>
            </div>

            {/* Competency Ratings (0 - 100) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Technical Skills (0-100)</label>
                <input
                  type="number"
                  name="technical_score"
                  min="0"
                  max="100"
                  value={evalData.technical_score}
                  onChange={handleEvalChange}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Communication (0-100)</label>
                <input
                  type="number"
                  name="communication_score"
                  min="0"
                  max="100"
                  value={evalData.communication_score}
                  onChange={handleEvalChange}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Problem Solving (0-100)</label>
                <input
                  type="number"
                  name="problem_solving_score"
                  min="0"
                  max="100"
                  value={evalData.problem_solving_score}
                  onChange={handleEvalChange}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Confidence & Presence (0-100)</label>
                <input
                  type="number"
                  name="confidence_score"
                  min="0"
                  max="100"
                  value={evalData.confidence_score}
                  onChange={handleEvalChange}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            {/* Overall Rating & Recommendation */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Overall Rating (1 - 10)</label>
                <input
                  type="number"
                  name="overall_rating"
                  min="1"
                  max="10"
                  step="0.1"
                  value={evalData.overall_rating}
                  onChange={handleEvalChange}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Final Recommendation *</label>
                <select
                  name="recommendation"
                  value={evalData.recommendation}
                  onChange={handleEvalChange}
                  className="w-full px-3 py-2 bg-slate-50 border border-indigo-300 rounded-xl text-xs font-bold text-indigo-700 focus:bg-white focus:outline-none"
                >
                  <option value="SELECT">SELECT (Recommended for Hire)</option>
                  <option value="HOLD">HOLD (Requires Further Review)</option>
                  <option value="REJECT">REJECT</option>
                </select>
              </div>
            </div>

            {/* Strengths & Weaknesses */}
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Key Strengths</label>
              <textarea
                name="strengths"
                rows={2}
                value={evalData.strengths}
                onChange={handleEvalChange}
                placeholder="e.g. Strong grasp of asynchronous programming, clean code structure."
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Areas for Improvement</label>
              <textarea
                name="weaknesses"
                rows={2}
                value={evalData.weaknesses}
                onChange={handleEvalChange}
                placeholder="e.g. Needs deeper familiarity with indexing strategies."
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Interviewer Notes & Comments</label>
              <textarea
                name="comments"
                rows={2}
                value={evalData.comments}
                onChange={handleEvalChange}
                placeholder="Detailed summary notes for hiring committee."
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submittingEval}
              className="w-full py-3 px-4 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 hover:from-indigo-500 hover:to-purple-500 shadow-md shadow-indigo-200 active:scale-95 transition-all flex items-center justify-center gap-2"
            >
              <FileCheck2 className="w-4 h-4" />
              <span>{submittingEval ? "Saving Evaluation..." : "Submit Candidate Evaluation & Complete"}</span>
            </button>
          </form>
        </div>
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

export default InterviewerRoom;
