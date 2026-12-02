import React, { useState, useEffect, useRef } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { interviewAPI } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import CameraCapture from "../../components/common/CameraCapture";
import Toast from "../../components/common/Toast";
import {
  Video,
  ShieldCheck,
  UserCheck,
  Clock,
  ArrowLeft,
  AlertTriangle,
  CheckCircle2,
  Lock,
  MessageSquare,
  Sparkles,
  PhoneOff
} from "lucide-react";

const InterviewRoom = () => {
  const { id: interviewId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [interview, setInterview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  // Face Verification Step State
  const [isFaceVerified, setIsFaceVerified] = useState(false);
  const [verifyingFace, setVerifyingFace] = useState(false);
  const [verificationError, setVerificationError] = useState("");
  const [verificationSuccess, setVerificationSuccess] = useState("");

  // Live video stream refs
  const candidateVideoRef = useRef(null);
  const [stream, setStream] = useState(null);

  const fetchInterview = async () => {
    try {
      setLoading(true);
      const res = await interviewAPI.getInterview(interviewId);
      setInterview(res.data.interview);
      if (res.data.interview.face_verified) {
        setIsFaceVerified(true);
      }
    } catch (err) {
      console.error("Fetch interview error:", err);
      setToast({ type: "error", message: "Failed to load interview room" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInterview();
  }, [interviewId]);

  // Start live candidate video stream once verified
  useEffect(() => {
    if (isFaceVerified) {
      navigator.mediaDevices?.getUserMedia({ video: true, audio: true })
        .then((mediaStream) => {
          setStream(mediaStream);
          if (candidateVideoRef.current) {
            candidateVideoRef.current.srcObject = mediaStream;
          }
        })
        .catch((err) => {
          console.warn("Interview room media stream error:", err.message);
        });
    }

    return () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [isFaceVerified]);

  const handleVerifyFace = async (capturedBase64) => {
    if (!capturedBase64) return;
    setVerifyingFace(true);
    setVerificationError("");
    setVerificationSuccess("");

    try {
      const res = await interviewAPI.verifyCandidateFace(interviewId, capturedBase64);
      if (res.data.verified) {
        setIsFaceVerified(true);
        setVerificationSuccess(res.data.message || "Face identity verified successfully!");
        setToast({ type: "success", message: res.data.message });
      } else {
        setVerificationError(res.data.message || "Face verification failed. Please try again.");
      }
    } catch (err) {
      console.error("Verification API error:", err);
      const msg = err.response?.data?.message || "Facial comparison failed. Please try again with clear lighting.";
      setVerificationError(msg);
      setToast({ type: "error", message: msg });
    } finally {
      setVerifyingFace(false);
    }
  };

  if (loading) {
    return (
      <div className="py-24 text-center">
        <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mx-auto mb-3" />
        <p className="text-sm font-semibold text-slate-500">Connecting to secure interview room...</p>
      </div>
    );
  }

  if (!interview) {
    return (
      <div className="py-24 text-center space-y-4">
        <p className="text-slate-500">Interview not found or unauthorized.</p>
        <Link to="/candidate" className="text-indigo-600 font-bold text-sm hover:underline">
          ← Back to Candidate Portal
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link
            to="/candidate"
            className="p-2.5 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-slate-900 shadow-xs hover:bg-slate-50 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200">
                Live Technical Interview
              </span>
              <h1 className="text-2xl font-black text-slate-900">{interview.title}</h1>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Interviewer: <strong className="text-slate-800">{interview.interviewer_name || "Assigned Panelist"}</strong> | Duration: {interview.duration_minutes}m
            </p>
          </div>
        </div>

        <div>
          {isFaceVerified ? (
            <div className="px-3.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold flex items-center gap-1.5 shadow-xs">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Identity Verified
            </div>
          ) : (
            <div className="px-3.5 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 text-xs font-bold flex items-center gap-1.5 shadow-xs">
              <UserCheck className="w-4 h-4 text-amber-600" /> Verification Required
            </div>
          )}
        </div>
      </div>

      {/* STEP 1: PRE-INTERVIEW LIVE FACE VERIFICATION */}
      {!isFaceVerified ? (
        <div className="p-8 sm:p-10 rounded-3xl bg-white border border-slate-200/90 shadow-xl space-y-6 max-w-xl mx-auto text-center">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-indigo-100 to-purple-50 text-indigo-600 border border-indigo-200 flex items-center justify-center mx-auto shadow-md shadow-indigo-100">
            <UserCheck className="w-8 h-8" />
          </div>

          <div>
            <h3 className="text-xl font-black text-slate-900">Biometric Face Verification</h3>
            <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-md mx-auto">
              Before entering the live interview room, please capture a live photo to verify your identity against your reference registration profile.
            </p>
          </div>

          {verificationError && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2 text-left">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{verificationError}</span>
            </div>
          )}

          {verifyingFace ? (
            <div className="py-8 text-center space-y-2">
              <div className="w-8 h-8 rounded-full border-2 border-indigo-600 border-t-transparent animate-spin mx-auto" />
              <p className="text-xs text-indigo-600 font-semibold">Comparing live facial features with registration embedding...</p>
            </div>
          ) : (
            <CameraCapture
              title="Live Face Verification"
              onCapture={(photo) => handleVerifyFace(photo)}
            />
          )}
        </div>
      ) : (
        /* STEP 2: VERIFIED INTERVIEW ROOM */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Main Video Screen Area */}
          <div className="lg:col-span-8 space-y-4">
            <div className="relative aspect-video rounded-3xl bg-slate-950 border border-slate-300 shadow-xl overflow-hidden flex items-center justify-center">
              {/* Interviewer stream mockup / avatar placeholder */}
              <div className="text-center space-y-3">
                <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 text-white flex items-center justify-center mx-auto text-2xl font-black shadow-lg shadow-indigo-500/30 animate-pulse">
                  {interview.interviewer_name ? interview.interviewer_name.charAt(0) : "I"}
                </div>
                <div>
                  <h4 className="text-base font-bold text-white">{interview.interviewer_name || "Interviewer Panel"}</h4>
                  <p className="text-xs text-emerald-400 font-semibold flex items-center justify-center gap-1.5 mt-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" /> Connected & Ready
                  </p>
                </div>
              </div>

              {/* Candidate Self PIP stream (bottom right corner) */}
              <div className="absolute bottom-4 right-4 w-44 aspect-video bg-slate-900 rounded-2xl overflow-hidden border-2 border-indigo-400 shadow-2xl">
                <video
                  ref={candidateVideoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover transform -scale-x-100"
                />
                <div className="absolute top-1.5 left-1.5 px-2 py-0.5 bg-black/70 backdrop-blur-sm rounded text-[9px] text-emerald-300 font-bold">
                  ✓ Verified: {user?.name}
                </div>
              </div>
            </div>

            {/* Room Control Bar */}
            <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-sm flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Encrypted WebRTC Session</span>
              </div>

              <button
                onClick={() => {
                  if (stream) stream.getTracks().forEach((t) => t.stop());
                  navigate("/candidate");
                }}
                className="px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold border border-rose-200 flex items-center gap-1.5 transition-colors"
              >
                <PhoneOff className="w-4 h-4" /> Leave Room
              </button>
            </div>
          </div>

          {/* Right Column: Session Info & Notes */}
          <div className="lg:col-span-4 space-y-4">
            <div className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-sm space-y-4">
              <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Interview Details</h4>

              <div className="p-4 rounded-2xl bg-gradient-to-br from-slate-50 to-indigo-50/30 border border-slate-200/80 space-y-2.5 text-xs">
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-wider">Topic</span>
                  <span className="text-slate-900 font-bold text-sm">{interview.title}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-wider">Candidate</span>
                  <span className="text-indigo-700 font-bold">{user?.name}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-wider">Scheduled Window</span>
                  <span className="text-slate-700 font-medium">
                    {new Date(interview.scheduled_start).toLocaleTimeString()} - {new Date(interview.scheduled_end).toLocaleTimeString()}
                  </span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-200 text-xs text-indigo-900">
                <p className="font-bold mb-1 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-600" /> Instructions:
                </p>
                <p className="text-slate-600 text-[11px] leading-relaxed">
                  Please keep your webcam and microphone active. Your interviewer will lead the technical evaluation.
                </p>
              </div>
            </div>
          </div>
        </div>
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

export default InterviewRoom;
