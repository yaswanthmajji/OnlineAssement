import React, { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import * as tf from "@tensorflow/tfjs";
import * as cocoSsd from "@tensorflow-models/coco-ssd";
import { candidateAPI, lockdownAPI, proctoringAPI } from "../../services/api";
import Toast from "../../components/common/Toast";
import Modal from "../../components/common/Modal";
import {
  Clock,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  ChevronLeft,
  ChevronRight,
  Send,
  Camera,
  ShieldAlert,
  ShieldCheck,
  RotateCcw,
  Sparkles,
  Smartphone,
  AlertOctagon,
  Activity,
  XCircle,
  BookOpen,
} from "lucide-react";

const ExamInterface = () => {
  const { sessionId } = useParams();
  const navigate = useNavigate();

  // Session & Questions
  const [session, setSession] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({}); // { [question_id]: "A" | "B" | "C" | "D" }
  const [visitedQuestions, setVisitedQuestions] = useState(new Set());
  const [currentIndex, setCurrentIndex] = useState(0);

  // Server Timing
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [timerWarningShown, setTimerWarningShown] = useState({ ten: false, five: false, one: false });

  // Status & Modals
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [proctoringAlert, setProctoringAlert] = useState(null); // { count, max, type, reason, detectedObject, time }

  // 3-Strike Warning Policy & Violation Ledger
  const MAX_WARNINGS = 3;
  const [warningCount, setWarningCount] = useState(0);
  const warningCountRef = useRef(0);
  const lastViolationTimeRef = useRef({});
  const lastGlobalStrikeTimeRef = useRef(0);

  const [isAborted, setIsAborted] = useState(false);
  const isAbortedRef = useRef(false);
  const submittingRef = useRef(false);
  const [abortReason, setAbortReason] = useState("");
  const [abortType, setAbortType] = useState("");
  const [violationLedger, setViolationLedger] = useState([
    {
      type: "INFO",
      time: new Date().toLocaleTimeString(),
      message: "ProctorGuard Monitoring Initialized. 3 warning alerts allowed before automatic exam termination.",
    },
  ]);

  // Webcam stream & AI Object Detection UI state
  const videoRef = useRef(null);
  const overlayCanvasRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const [aiStatus, setAiStatus] = useState("LOADING"); // LOADING | ACTIVE | ERROR
  const [detectedObjectAlerts, setDetectedObjectAlerts] = useState([]); // Array of active labeled objects e.g. ["CELL PHONE (86%)"]
  const [loadError, setLoadError] = useState(null);
  const isPageUnloadingRef = useRef(false);
  const isInitialGracePeriodRef = useRef(true);

  // 0. Grace period & reload safety
  useEffect(() => {
    const handleBeforeUnload = () => {
      isPageUnloadingRef.current = true;
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, []);

  // Activate strict focus/blur guard only 4 seconds AFTER session finishes loading
  useEffect(() => {
    if (loading || !session) return;
    isInitialGracePeriodRef.current = true;
    const graceTimer = setTimeout(() => {
      isInitialGracePeriodRef.current = false;
    }, 4000);
    return () => clearTimeout(graceTimer);
  }, [loading, session]);

  // 1. Fetch Session & Questions
  const fetchSession = async () => {
    try {
      setLoading(true);
      setLoadError(null);
      const res = await candidateAPI.getExamSession(sessionId);
      const data = res.data;

      setSession(data.session);
      setQuestions(data.questions || []);

      // Offline-first merge: combine server saved_answers with local storage answers
      let localAnswers = {};
      try {
        const stored = localStorage.getItem(`proctorguard_answers_${sessionId}`);
        if (stored) localAnswers = JSON.parse(stored);
      } catch (e) {}

      const mergedAnswers = { ...(data.saved_answers || {}), ...localAnswers };
      setAnswers(mergedAnswers);
      setRemainingSeconds(data.session.remaining_seconds || 0);

      // Mark first question as visited
      if (data.questions && data.questions.length > 0) {
        setVisitedQuestions(new Set([data.questions[0].id]));
      }
    } catch (err) {
      console.error("Fetch exam session error:", err);
      const errMsg = err.response?.data?.message || err.message || "Failed to load exam session";
      setLoadError(errMsg);
      if (err.response?.status === 403 && (err.response.data?.session_status === "TERMINATED" || err.response.data?.session_status === "ABORTED")) {
        isAbortedRef.current = true;
        setIsAborted(true);
        setAbortType("SESSION_DISQUALIFIED");
        setAbortReason(errMsg);
      } else if (err.response?.status === 410) {
        setToast({ type: "warning", message: "Exam duration has expired. Submitting session." });
        handleAutoSubmit();
      } else {
        setToast({ type: "error", message: errMsg });
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSession();
  }, [sessionId]);

  // Immediate Exam Abortion & Disqualification Handler (called after 3 warning alerts are exhausted)
  const handleImmediateAbort = async (type, reason) => {
    if (isAbortedRef.current || submittingRef.current) return;
    isAbortedRef.current = true;
    submittingRef.current = true;
    setIsAborted(true);
    setAbortReason(reason);
    setAbortType(type);
    setSubmitting(true);

    const nowStr = new Date().toLocaleTimeString();
    setViolationLedger((prev) => [
      {
        type: "VIOLATION",
        time: nowStr,
        message: `🚨 EXAM ABORTED (Alert Limit Exceeded): ${reason}`,
      },
      ...prev,
    ]);

    try {
      await candidateAPI.abortExam(sessionId, {
        violation_type: type,
        reason,
        metadata: {
          aborted_at: new Date().toISOString(),
          warnings_issued: warningCountRef.current,
          screen: { width: window.innerWidth, height: window.innerHeight },
          url: window.location.href,
        },
      });
    } catch (err) {
      console.error("Abort exam API call error:", err);
    }

    try {
      localStorage.removeItem(`proctorguard_answers_${sessionId}`);
    } catch (e) {}
  };

  // Unified 3-Strike Proctoring Violation Handler:
  // Issues alerts 1/3, 2/3, 3/3 with clear violation reason; aborts exam on 4th violation.
  const handleProctoringViolation = (type, reason, metadata = {}) => {
    if (isAbortedRef.current || submittingRef.current) return;

    const now = Date.now();
    // Deduplicate rapid double-events (e.g., visibilitychange + blur firing together)
    const cooldownKey =
      type === "TAB_SWITCH_MALPRACTICE" || type === "WINDOW_BLUR_MALPRACTICE"
        ? "FOCUS_LOSS"
        : type === "OBJECT_SCAN_MALPRACTICE"
        ? `OBJECT_${metadata.detectedObject || "ANY"}`
        : type;

    const categoryCooldownMs =
      cooldownKey === "PROHIBITED_PROCESS_MALPRACTICE"
        ? 10000
        : cooldownKey.startsWith("OBJECT_")
        ? 6000
        : 3000;

    if (now - lastGlobalStrikeTimeRef.current < 1200) return;
    if (lastViolationTimeRef.current[cooldownKey] && now - lastViolationTimeRef.current[cooldownKey] < categoryCooldownMs) {
      return;
    }

    lastGlobalStrikeTimeRef.current = now;
    lastViolationTimeRef.current[cooldownKey] = now;

    const nextCount = warningCountRef.current + 1;
    warningCountRef.current = nextCount;
    setWarningCount(nextCount);

    const nowStr = new Date().toLocaleTimeString();

    if (nextCount <= MAX_WARNINGS) {
      const remainingWarnings = MAX_WARNINGS - nextCount;
      const alertTitle =
        nextCount === MAX_WARNINGS
          ? `FINAL WARNING (${nextCount}/${MAX_WARNINGS})`
          : `SECURITY ALERT (${nextCount}/${MAX_WARNINGS})`;

      setViolationLedger((prev) => [
        {
          type: "WARNING",
          time: nowStr,
          message: `⚠️ Alert ${nextCount}/${MAX_WARNINGS}: ${reason}`,
        },
        ...prev,
      ]);

      setProctoringAlert({
        count: nextCount,
        max: MAX_WARNINGS,
        type,
        reason,
        detectedObject: metadata.detectedObject || null,
        time: nowStr,
        title: alertTitle,
      });

      setToast({
        type: nextCount === MAX_WARNINGS ? "error" : "warning",
        message: `${alertTitle}: ${reason} (${remainingWarnings === 0 ? "Next violation will abort the exam!" : `${remainingWarnings} warning(s) left before exam abort.`})`,
      });

      // Record warning event in backend audit/proctoring log without terminating session
      proctoringAPI
        .logEvent({
          session_id: sessionId,
          event_type: type,
          severity: nextCount === MAX_WARNINGS ? "HIGH" : "MEDIUM",
          description: `Alert ${nextCount}/${MAX_WARNINGS}: ${reason}`,
          metadata: {
            warning_number: nextCount,
            max_warnings: MAX_WARNINGS,
            ...metadata,
          },
        })
        .catch(() => {});
    } else {
      handleImmediateAbort(
        type,
        `Exceeded ${MAX_WARNINGS} warning alerts. Final violation: ${reason}`
      );
    }
  };

  // 2. Server-Authoritative Timer Countdown
  useEffect(() => {
    if (!session || remainingSeconds <= 0 || isAborted) return;

    const timer = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleAutoSubmit();
          return 0;
        }

        // Warnings check
        if (prev === 600 && !timerWarningShown.ten) {
          setToast({ type: "warning", message: "⚠️ 10 minutes remaining in assessment!" });
          setTimerWarningShown((w) => ({ ...w, ten: true }));
        } else if (prev === 300 && !timerWarningShown.five) {
          setToast({ type: "warning", message: "⚠️ 5 minutes remaining in assessment!" });
          setTimerWarningShown((w) => ({ ...w, five: true }));
        } else if (prev === 60 && !timerWarningShown.one) {
          setToast({ type: "error", message: "⚠️ Final 1 minute remaining! Your answers will be submitted automatically." });
          setTimerWarningShown((w) => ({ ...w, one: true }));
        }

        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [session, remainingSeconds, timerWarningShown, isAborted]);

  // 3. Proctoring: Tab Switch / Window Blur (3-Strike Policy) & Webcam Setup
  useEffect(() => {
    if (!session || isAborted) return;
    const proctoringEnabled = session.proctoring_level !== "NONE";

    let blurCheckTimeout = null;

    const handleVisibilityChange = () => {
      if (!proctoringEnabled || isPageUnloadingRef.current || isInitialGracePeriodRef.current || isAbortedRef.current || submittingRef.current) return;
      if (document.hidden) {
        handleProctoringViolation(
          "TAB_SWITCH_MALPRACTICE",
          "Candidate switched browser tabs, minimized the exam window, or opened another program."
        );
      }
    };

    const handleWindowBlur = () => {
      if (!proctoringEnabled || isPageUnloadingRef.current || isInitialGracePeriodRef.current || isAbortedRef.current || submittingRef.current) return;
      // Wait 250ms to confirm focus did not immediately snap back (avoids fullscreen/OS micro-focus false positives)
      if (blurCheckTimeout) clearTimeout(blurCheckTimeout);
      blurCheckTimeout = setTimeout(() => {
        if (!document.hasFocus() && !isPageUnloadingRef.current && !isInitialGracePeriodRef.current && !isAbortedRef.current && !submittingRef.current) {
          handleProctoringViolation(
            "WINDOW_BLUR_MALPRACTICE",
            "Exam window lost focus (clicked outside exam window, taskbar, or switched applications)."
          );
        }
      }, 250);
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleWindowBlur);

    // Initialize high-clarity webcam stream for AI object detection
    let mediaStream = null;
    if (proctoringEnabled && navigator.mediaDevices?.getUserMedia) {
      navigator.mediaDevices
        .getUserMedia({
          video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: "user" },
          audio: false,
        })
        .then((stream) => {
          mediaStream = stream;
          mediaStreamRef.current = stream;
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
          }
          setViolationLedger((prev) => [
            {
              type: "INFO",
              time: new Date().toLocaleTimeString(),
              message: "Webcam visual proctoring & AI object detector connected.",
            },
            ...prev,
          ]);
        })
        .catch((err) => {
          console.warn("Camera stream notice:", err.message);
          setAiStatus("ERROR");
        });
    }

    return () => {
      if (blurCheckTimeout) clearTimeout(blurCheckTimeout);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleWindowBlur);
      if (mediaStream) {
        mediaStream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [session, sessionId, isAborted]);

  // 4. Background Prohibited Process Polling (3-Strike Policy)
  useEffect(() => {
    if (!session || isAborted) return;

    const isElectronApp = /electron|proctorguard/i.test(navigator.userAgent || "");
    const ignoreDevSetting = sessionStorage.getItem("proctorguard_ignore_dev") === "true";
    const bypassMode = sessionStorage.getItem("proctorguard_bypass_mode") === "true";

    // If user explicitly entered via "Bypass & Test Exam", skip background process polling
    if (bypassMode) return;

    const procInterval = setInterval(async () => {
      if (isInitialGracePeriodRef.current || isAbortedRef.current || submittingRef.current) return;
      try {
        const res = await lockdownAPI.checkEnvironment({
          strict: isElectronApp ? "true" : "false",
          include_browsers: isElectronApp ? "true" : "false",
          ignore_dev: ignoreDevSetting ? "true" : "false",
          _t: Date.now(),
        });
        if (res.data?.openApps && res.data.openApps.length > 0) {
          const appNames = res.data.openApps.map((a) => a.name).join(", ");
          handleProctoringViolation(
            "PROHIBITED_PROCESS_MALPRACTICE",
            `Prohibited application detected running: ${appNames}. Close it immediately.`
          );
        }
      } catch (err) {
        // network glitch, ignore
      }
    }, 3000);

    return () => clearInterval(procInterval);
  }, [session, isAborted]);

  // 5. Strict Keyboard & Shortcut Protection (PrintScreen, Win, Alt+Tab, DevTools) - 3-Strike Policy
  useEffect(() => {
    if (!session || isAborted) return;

    const handleKeyDown = (e) => {
      if (isInitialGracePeriodRef.current || isAbortedRef.current || submittingRef.current) return;
      // PrintScreen / Screenshot
      if (e.key === "PrintScreen" || e.keyCode === 44) {
        e.preventDefault();
        handleProctoringViolation(
          "SCREENSHOT_ATTEMPT_MALPRACTICE",
          "Screenshot attempt detected: PrintScreen key pressed."
        );
        return;
      }
      // Windows Key (Meta)
      if (e.key === "Meta" || e.metaKey) {
        e.preventDefault();
        handleProctoringViolation(
          "SYSTEM_KEY_MALPRACTICE",
          "Windows system key pressed while exam lockdown is active."
        );
        return;
      }
      // Alt + Tab
      if (e.altKey && (e.key === "Tab" || e.keyCode === 9)) {
        e.preventDefault();
        handleProctoringViolation(
          "ALT_TAB_MALPRACTICE",
          "Alt+Tab application switch attempt detected."
        );
        return;
      }
      // DevTools (F12, Ctrl+Shift+I, etc.)
      if (
        e.key === "F12" ||
        (e.ctrlKey && e.shiftKey && ["I", "i", "J", "j", "C", "c"].includes(e.key)) ||
        (e.ctrlKey && (e.key === "U" || e.key === "u" || e.key === "P" || e.key === "p" || e.key === "S" || e.key === "s"))
      ) {
        e.preventDefault();
        handleProctoringViolation(
          "DEVTOOLS_INSPECTION_MALPRACTICE",
          "Unauthorized shortcut attempt (Developer Tools / Source / Print) detected."
        );
        return;
      }
    };

    const handleContextMenu = (e) => {
      e.preventDefault();
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("contextmenu", handleContextMenu);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("contextmenu", handleContextMenu);
    };
  }, [session, isAborted]);

  // 6. Systematic High-Accuracy Local AI Object Detection & Live Webcam Labeling (COCO-SSD MobileNetV2)
  useEffect(() => {
    if (!session || session.proctoring_level === "NONE" || isAborted) return;

    let isCancelled = false;
    let cocoModel = null;
    let scanTimer = null;

    // Class-specific accuracy thresholds and readable labels
    const PROHIBITED_OBJECT_RULES = {
      "cell phone": { minScore: 0.42, label: "CELL PHONE" },
      book: { minScore: 0.45, label: "BOOK / NOTES" },
      laptop: { minScore: 0.58, label: "SECONDARY LAPTOP" },
      remote: { minScore: 0.55, label: "HANDHELD DEVICE" },
    };

    // Tracks consecutive frames per object label to eliminate false-positive flickers
    const consecutiveFramesByObject = {};

    const drawDetectionOverlay = (predictions, confirmedObjects) => {
      const video = videoRef.current;
      const canvas = overlayCanvasRef.current;
      if (!video || !canvas) return;

      const displayW = video.clientWidth || 320;
      const displayH = video.clientHeight || 180;
      if (canvas.width !== displayW || canvas.height !== displayH) {
        canvas.width = displayW;
        canvas.height = displayH;
      }

      const ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const scaleX = canvas.width / (video.videoWidth || 640);
      const scaleY = canvas.height / (video.videoHeight || 480);

      for (const pred of predictions) {
        const cls = pred.class.toLowerCase();
        const rule = PROHIBITED_OBJECT_RULES[cls];
        const isPerson = cls === "person" && pred.score >= 0.5;
        const isProhibited = rule && pred.score >= rule.minScore;

        if (!isPerson && !isProhibited) continue;

        const [rawX, rawY, rawW, rawH] = pred.bbox;
        // Mirror X coordinate to match the CSS `-scale-x-100` mirrored <video> element
        const boxW = rawW * scaleX;
        const boxH = rawH * scaleY;
        const boxX = canvas.width - (rawX * scaleX + boxW);
        const boxY = rawY * scaleY;
        const confPct = Math.round(pred.score * 100);

        if (isProhibited) {
          const isConfirmed = confirmedObjects.has(rule.label);
          const strokeColor = isConfirmed ? "#ef4444" : "#f59e0b";
          const labelText = `ALERT: ${rule.label} (${confPct}%)`;

          ctx.strokeStyle = strokeColor;
          ctx.lineWidth = 3;
          ctx.strokeRect(boxX, boxY, boxW, boxH);

          // Label pill background (kept un-mirrored so text is crisp and readable)
          ctx.font = "bold 11px ui-monospace, SFMono-Regular, Menlo, monospace";
          const textMetrics = ctx.measureText(labelText);
          const pillW = textMetrics.width + 10;
          const pillH = 18;
          const pillX = Math.max(0, Math.min(canvas.width - pillW, boxX));
          const pillY = boxY > pillH + 2 ? boxY - pillH - 2 : boxY + 2;

          ctx.fillStyle = strokeColor;
          ctx.fillRect(pillX, pillY, pillW, pillH);

          ctx.fillStyle = "#ffffff";
          ctx.fillText(labelText, pillX + 5, pillY + 13);
        } else if (isPerson) {
          const personCount = predictions.filter((p) => p.class.toLowerCase() === "person" && p.score >= 0.5).length;
          const isMulti = personCount > 1;
          ctx.strokeStyle = isMulti ? "#ef4444" : "#10b981";
          ctx.lineWidth = isMulti ? 2.5 : 1.5;
          ctx.strokeRect(boxX, boxY, boxW, boxH);

          const labelText = isMulti ? `ALERT: EXTRA PERSON (${confPct}%)` : `CANDIDATE (${confPct}%)`;
          ctx.font = "bold 10px ui-monospace, SFMono-Regular, Menlo, monospace";
          const pillW = ctx.measureText(labelText).width + 8;
          const pillX = Math.max(0, Math.min(canvas.width - pillW, boxX));
          const pillY = boxY > 18 ? boxY - 17 : boxY + 2;
          ctx.fillStyle = isMulti ? "rgba(239, 68, 68, 0.9)" : "rgba(16, 185, 129, 0.85)";
          ctx.fillRect(pillX, pillY, pillW, 15);
          ctx.fillStyle = "#ffffff";
          ctx.fillText(labelText, pillX + 4, pillY + 11);
        }
      }
    };

    const scheduleNextScan = () => {
      if (isCancelled || isAbortedRef.current) return;
      scanTimer = setTimeout(runDetectionCycle, 550);
    };

    const runDetectionCycle = async () => {
      if (isCancelled || isAbortedRef.current) return;

      const video = videoRef.current;
      // Ensure stream is bound if element mounted slightly after getUserMedia resolved
      if (video && !video.srcObject && mediaStreamRef.current) {
        video.srcObject = mediaStreamRef.current;
      }

      if (!video || video.readyState < 2 || video.videoWidth === 0 || !cocoModel) {
        scheduleNextScan();
        return;
      }

      try {
        const predictions = await cocoModel.detect(video, 10, 0.38);
        if (isCancelled || isAbortedRef.current) return;

        const seenLabelsThisFrame = new Set();
        const activeBannerLabels = [];
        const confirmedObjects = new Set();
        let topViolation = null;

        // 1. Check prohibited objects (cell phone, book, laptop, handheld device)
        for (const pred of predictions) {
          const cls = pred.class.toLowerCase();
          const rule = PROHIBITED_OBJECT_RULES[cls];
          if (rule && pred.score >= rule.minScore) {
            seenLabelsThisFrame.add(rule.label);
            const count = (consecutiveFramesByObject[rule.label] || 0) + 1;
            consecutiveFramesByObject[rule.label] = count;

            const pct = Math.round(pred.score * 100);
            activeBannerLabels.push(`${rule.label} (${pct}%)`);

            // Require 2 consecutive frames (~0.6s-1.1s) for high-accuracy confirmation
            if (count >= 2) {
              confirmedObjects.add(rule.label);
              if (!topViolation || pred.score > topViolation.score) {
                topViolation = {
                  label: rule.label,
                  score: pred.score,
                  reason: `Detected Prohibited Object [${rule.label}] in webcam feed (${pct}% confidence).`,
                };
              }
            }
          }
        }

        // 2. Check for multiple people in camera frame
        const people = predictions.filter((p) => p.class.toLowerCase() === "person" && p.score >= 0.52);
        if (people.length > 1) {
          seenLabelsThisFrame.add("MULTIPLE PERSONS");
          const count = (consecutiveFramesByObject["MULTIPLE PERSONS"] || 0) + 1;
          consecutiveFramesByObject["MULTIPLE PERSONS"] = count;
          activeBannerLabels.push(`MULTIPLE PERSONS (${people.length})`);

          if (count >= 2) {
            confirmedObjects.add("MULTIPLE PERSONS");
            if (!topViolation) {
              topViolation = {
                label: "MULTIPLE PERSONS",
                score: 0.9,
                reason: `Detected ${people.length} people in webcam frame [MULTIPLE PERSONS]. Only candidate is permitted.`,
              };
            }
          }
        }

        // Reset consecutive counter for any object no longer in frame
        for (const key of Object.keys(consecutiveFramesByObject)) {
          if (!seenLabelsThisFrame.has(key)) {
            consecutiveFramesByObject[key] = 0;
          }
        }

        setDetectedObjectAlerts(activeBannerLabels);
        drawDetectionOverlay(predictions, confirmedObjects);

        if (topViolation && !isInitialGracePeriodRef.current) {
          handleProctoringViolation("OBJECT_SCAN_MALPRACTICE", topViolation.reason, {
            detectedObject: topViolation.label,
            confidence: Math.round(topViolation.score * 100),
          });
        }
      } catch (err) {
        console.warn("[AI Proctoring] Frame scan warning:", err.message);
      }

      scheduleNextScan();
    };

    const initCocoSsd = async () => {
      try {
        setAiStatus("LOADING");
        await tf.ready();
        try {
          cocoModel = await cocoSsd.load({
            base: "mobilenet_v2",
            modelUrl: "/models/coco-ssd/model.json",
          });
        } catch (localErr) {
          console.warn("[AI Proctoring] Local model load note, falling back to CDN:", localErr.message);
          cocoModel = await cocoSsd.load({ base: "lite_mobilenet_v2" });
        }

        if (!isCancelled) {
          setAiStatus("ACTIVE");
          console.log("[AI Proctoring] Local COCO-SSD MobileNetV2 engine active.");
          scheduleNextScan();
        }
      } catch (e) {
        console.error("[AI Proctoring] Failed to initialize COCO-SSD:", e.message);
        if (!isCancelled) {
          setAiStatus("ERROR");
        }
      }
    };

    initCocoSsd();

    return () => {
      isCancelled = true;
      if (scanTimer) clearTimeout(scanTimer);
    };
  }, [session, isAborted]);

  // Handle Option Click with Real-time Backend Autosave + Local Offline Storage
  const handleSelectOption = async (optionKey) => {
    if (isAborted) return;
    const currentQ = questions[currentIndex];
    if (!currentQ) return;

    // Optimistic UI state update
    const updatedAnswers = { ...answers, [currentQ.id]: optionKey };
    setAnswers(updatedAnswers);

    // Save to local offline storage immediately
    try {
      localStorage.setItem(`proctorguard_answers_${sessionId}`, JSON.stringify(updatedAnswers));
    } catch (e) {}

    // Save to backend database
    try {
      await candidateAPI.saveAnswer(sessionId, currentQ.id, optionKey);
    } catch (err) {
      console.warn("Autosave offline notice:", err.message);
      // Seamlessly keep going - answer is stored locally and will be synced upon final submit
    }
  };

  // Clear current response
  const handleClearResponse = async () => {
    const currentQ = questions[currentIndex];
    if (!currentQ) return;

    const updatedAnswers = { ...answers };
    delete updatedAnswers[currentQ.id];
    setAnswers(updatedAnswers);

    try {
      localStorage.setItem(`proctorguard_answers_${sessionId}`, JSON.stringify(updatedAnswers));
      await candidateAPI.saveAnswer(sessionId, currentQ.id, null);
      setToast({ type: "info", message: "Answer cleared" });
    } catch (err) {
      console.warn("Clear answer error:", err);
    }
  };

  const handleNavigate = (index) => {
    if (index < 0 || index >= questions.length) return;
    setCurrentIndex(index);
    const targetQ = questions[index];
    if (targetQ) {
      setVisitedQuestions((prev) => new Set([...prev, targetQ.id]));
    }
  };

  const handleAutoSubmit = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      const res = await candidateAPI.submitExam(sessionId, { answers });
      localStorage.removeItem(`proctorguard_answers_${sessionId}`);
      navigate(`/candidate/results/${sessionId}`);
    } catch (err) {
      console.error("Auto-submit error:", err);
      navigate("/candidate");
    }
  };

  const handleConfirmSubmit = async () => {
    setSubmitting(true);
    try {
      const res = await candidateAPI.submitExam(sessionId, { answers });
      localStorage.removeItem(`proctorguard_answers_${sessionId}`);
      setToast({ type: "success", message: "Exam submitted successfully! Calculating results..." });
      setSubmitModalOpen(false);
      navigate(`/candidate/results/${sessionId}`);
    } catch (err) {
      setSubmitting(false);
      console.error("Submit error:", err);
      setToast({
        type: "error",
        message: err.response?.data?.message || "Failed to submit exam. All answers are safe in local storage. Retrying...",
      });
    }
  };

  // Format seconds into HH:MM:SS
  const formatTime = (secs) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    if (h > 0) {
      return `${h}:${m < 10 ? "0" : ""}${m}:${s < 10 ? "0" : ""}${s}`;
    }
    return `${m < 10 ? "0" : ""}${m}:${s < 10 ? "0" : ""}${s}`;
  };

  if (loading) {
    return (
      <div className="py-24 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-600 mx-auto flex items-center justify-center animate-spin">
          <Clock className="w-6 h-6 text-indigo-600" />
        </div>
        <div className="text-sm font-bold text-slate-700">Initializing secure exam session...</div>
        <p className="text-xs text-slate-500">Decrypting assessment questions and preparing proctoring ledger.</p>
      </div>
    );
  }

  if (!loading && (!questions || questions.length === 0) && !isAborted) {
    return (
      <div className="py-20 max-w-lg mx-auto text-center space-y-6 p-8 rounded-3xl bg-white border border-slate-200 shadow-xl">
        <div className="w-16 h-16 rounded-2xl bg-indigo-100 border border-indigo-300 text-indigo-700 mx-auto flex items-center justify-center shadow-md">
          <BookOpen className="w-8 h-8 text-indigo-600" />
        </div>
        <div className="space-y-2">
          <h2 className="text-xl font-black text-slate-900">Synchronizing Assessment Session...</h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            {loadError || "Retrieving questions and reconnecting your secure examination session. Click the button below to resume."}
          </p>
        </div>
        <button
          type="button"
          onClick={fetchSession}
          className="px-6 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-600/25 active:scale-95 transition-all inline-flex items-center gap-2"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Reload Exam Questions</span>
        </button>
      </div>
    );
  }

  const currentQ = questions[currentIndex];
  const attemptedCount = Object.keys(answers).length;
  const unansweredCount = questions.length - attemptedCount;
  const visitedCount = visitedQuestions.size;
  const notVisitedCount = Math.max(0, questions.length - visitedCount);

  const isLowTime = remainingSeconds < 300; // < 5 mins

  return (
    <div className="space-y-4 max-w-7xl mx-auto pb-8 text-slate-800">
      {/* Top Streamlined Status & Countdown Header */}
      <div className="py-2.5 px-4 sm:px-6 rounded-2xl bg-white/95 border border-slate-200/90 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3 sticky top-0 z-30 backdrop-blur-xl">
        <div className="flex items-center gap-3 min-w-0 w-full sm:w-auto">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-purple-600 to-indigo-600 text-white flex items-center justify-center font-black text-xs shadow-xs shrink-0">
            Q{currentIndex + 1}
          </div>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-bold text-slate-900 truncate">{session?.exam_title}</h2>
            <div className="flex items-center gap-2 text-[11px] text-slate-500 font-medium">
              <span>Question {currentIndex + 1} of {questions.length}</span>
              <span>•</span>
              <span className="text-indigo-600 font-bold">{currentQ?.marks || 1} Marks</span>
              {parseFloat(currentQ?.negative_marks) > 0 && (
                <span className="text-rose-600 font-bold">(-{currentQ?.negative_marks} Penalty)</span>
              )}
            </div>
          </div>
        </div>

        {/* Server Countdown Display & Alerts Counter */}
        <div className="flex items-center gap-3 shrink-0 w-full sm:w-auto justify-end">
          <div
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-black ${
              warningCount === 0
                ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                : warningCount < MAX_WARNINGS
                ? "bg-amber-50 border-amber-300 text-amber-800"
                : "bg-rose-50 border-rose-400 text-rose-700 animate-pulse"
            }`}
            title="Proctoring Alerts Issued (Exam aborts after 3 alerts)"
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Alerts: {Math.min(warningCount, MAX_WARNINGS)} / {MAX_WARNINGS}</span>
          </div>

          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border shadow-inner ${
            isLowTime
              ? "bg-rose-50 border-rose-300 text-rose-700 animate-pulse"
              : "bg-slate-50 border-slate-200 text-slate-900"
          }`}>
            <Clock className={`w-3.5 h-3.5 ${isLowTime ? "text-rose-600" : "text-indigo-600"}`} />
            <div>
              <span className="text-[9px] uppercase font-bold text-slate-400 block -mb-0.5">Remaining</span>
              <span className="text-base sm:text-lg font-black font-mono tracking-wider">{formatTime(remainingSeconds)}</span>
            </div>
          </div>

          <button
            onClick={() => setSubmitModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-bold shadow-xs active:scale-95 transition-all flex items-center gap-1.5"
          >
            <Send className="w-3.5 h-3.5" /> Submit Exam
          </button>
        </div>
      </div>

      {/* Proctoring Alert Banner (Shows Alert 1/3, 2/3, 3/3 with exact Violation Reason & Object Label) */}
      {proctoringAlert && (
        <div
          className={`p-3.5 rounded-2xl border-2 text-xs flex items-center justify-between gap-3 shadow-md animate-in fade-in duration-200 ${
            proctoringAlert.count >= MAX_WARNINGS
              ? "bg-rose-50 border-rose-400 text-rose-900"
              : "bg-amber-50 border-amber-400 text-amber-950"
          }`}
        >
          <div className="flex items-start gap-2.5">
            <ShieldAlert
              className={`w-5 h-5 shrink-0 mt-0.5 ${
                proctoringAlert.count >= MAX_WARNINGS ? "text-rose-600 animate-bounce" : "text-amber-600"
              }`}
            />
            <div className="space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider ${
                    proctoringAlert.count >= MAX_WARNINGS
                      ? "bg-rose-600 text-white"
                      : "bg-amber-600 text-white"
                  }`}
                >
                  {proctoringAlert.title}
                </span>
                {proctoringAlert.detectedObject && (
                  <span className="px-2 py-0.5 rounded-md bg-rose-100 border border-rose-300 text-rose-800 text-[10px] font-black uppercase">
                    OBJECT LABELED: {proctoringAlert.detectedObject}
                  </span>
                )}
                <span className="text-[10px] text-slate-500 font-mono">{proctoringAlert.time}</span>
              </div>
              <p className="font-bold leading-snug">{proctoringAlert.reason}</p>
              <p className="text-[11px] font-semibold opacity-80">
                {proctoringAlert.count >= MAX_WARNINGS
                  ? "Final warning reached (3/3). Any further violation will immediately abort the exam!"
                  : `Warning ${proctoringAlert.count} of ${MAX_WARNINGS}. ${MAX_WARNINGS - proctoringAlert.count} warning(s) remaining before automatic exam termination.`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setProctoringAlert(null)}
            className="px-3 py-1 rounded-lg bg-white/80 hover:bg-white border border-current/20 text-[11px] font-bold shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main Examination Grid: Question Area (Left) + Question Palette (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Active Question Area */}
        <div className="lg:col-span-8 space-y-4">
          <div className="p-5 sm:p-6 rounded-3xl bg-white border border-slate-200 shadow-md space-y-5 flex flex-col justify-between">
            {/* Dedicated High-Visibility Question Heading Card */}
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-bold border-b border-slate-100 pb-2.5">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-[11px] font-black uppercase tracking-wider">
                    Question {currentIndex + 1} of {questions.length}
                  </span>
                  <span className="text-slate-600 font-bold text-xs">
                    • {currentQ?.marks || 1} Mark{currentQ?.marks > 1 ? "s" : ""}
                  </span>
                  {parseFloat(currentQ?.negative_marks) > 0 && (
                    <span className="text-rose-600 font-bold text-[11px]">(-{currentQ?.negative_marks} Negative)</span>
                  )}
                </div>
                <span className="text-[11px] text-slate-400 uppercase font-mono font-semibold">Multiple Choice</span>
              </div>

              {/* Full Question Text - 100% visible, no cutting off, best fit typography */}
              <div className="p-4 sm:p-5 rounded-2xl bg-indigo-50/60 border border-indigo-100 shadow-xs">
                <h3 className="text-base sm:text-lg lg:text-xl font-bold text-slate-900 leading-relaxed whitespace-pre-line break-words">
                  {currentQ?.question_text}
                </h3>
              </div>
            </div>

            {/* Options List */}
            <div className="space-y-2.5 pt-1">
              {[
                { key: "A", text: currentQ?.option_a },
                { key: "B", text: currentQ?.option_b },
                { key: "C", text: currentQ?.option_c },
                { key: "D", text: currentQ?.option_d },
              ].map((opt) => {
                if (!opt.text) return null;
                const isSelected = answers[currentQ?.id] === opt.key;

                return (
                  <div
                    key={opt.key}
                    onClick={() => handleSelectOption(opt.key)}
                    className={`p-3.5 sm:p-4 rounded-2xl border cursor-pointer transition-all duration-150 flex items-center gap-3.5 ${
                      isSelected
                        ? "bg-gradient-to-r from-purple-50 to-indigo-50 border-indigo-500 shadow-sm text-indigo-900 font-bold"
                        : "bg-slate-50/80 border-slate-200 hover:border-indigo-300 hover:bg-white text-slate-800"
                    }`}
                  >
                    <div className={`w-7 h-7 rounded-lg text-xs font-bold flex items-center justify-center shrink-0 transition-colors ${
                      isSelected ? "bg-indigo-600 text-white shadow-xs" : "bg-slate-200 text-slate-600"
                    }`}>
                      {opt.key}
                    </div>
                    <span className="text-xs sm:text-sm leading-snug break-words">{opt.text}</span>
                  </div>
                );
              })}
            </div>

            {/* Navigation & Controls Footer */}
            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleNavigate(currentIndex - 1)}
                  disabled={currentIndex === 0}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold text-slate-700 border border-slate-200 flex items-center gap-1 transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" /> Previous
                </button>
                <button
                  type="button"
                  onClick={() => handleNavigate(currentIndex + 1)}
                  disabled={currentIndex === questions.length - 1}
                  className="px-4 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold text-indigo-700 border border-indigo-200 flex items-center gap-1 transition-colors"
                >
                  Next <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {answers[currentQ?.id] && (
                <button
                  type="button"
                  onClick={handleClearResponse}
                  className="px-3 py-1.5 text-xs text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg flex items-center gap-1 transition-colors font-semibold"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Clear Response
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Question Palette & Proctoring Status */}
        <div className="lg:col-span-4 space-y-6">
          {/* Question Palette (Section 14: Answered, Not Answered, Not Visited, Current) */}
          <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-md space-y-4">
            <h4 className="text-sm font-black text-slate-900 uppercase tracking-wider">Question Navigation Palette</h4>

            {/* Status Legend */}
            <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-700 p-3 rounded-2xl bg-slate-50 border border-slate-200 font-medium">
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-md bg-emerald-500 shrink-0" />
                <span>Answered ({attemptedCount})</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-md bg-rose-500 shrink-0" />
                <span>Not Answered ({unansweredCount})</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-md bg-slate-200 border border-slate-300 shrink-0" />
                <span>Not Visited ({notVisitedCount})</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-md border-2 border-indigo-600 shrink-0" />
                <span>Current</span>
              </div>
            </div>

            {/* Palette Buttons Grid */}
            <div className="grid grid-cols-5 gap-2 max-h-64 overflow-y-auto p-1">
              {questions.map((q, idx) => {
                const isAnswered = !!answers[q.id];
                const isCurrent = idx === currentIndex;
                const isVisited = visitedQuestions.has(q.id);

                let badgeStyle = "bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200";
                if (isAnswered) {
                  badgeStyle = "bg-emerald-600 text-white font-bold border-emerald-600 shadow-xs";
                } else if (isVisited) {
                  badgeStyle = "bg-rose-500 text-white font-bold border-rose-500 shadow-xs";
                }

                if (isCurrent) {
                  badgeStyle += " ring-2 ring-indigo-600 ring-offset-2 ring-offset-white";
                }

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => handleNavigate(idx)}
                    className={`h-10 rounded-xl text-xs font-bold border transition-all flex items-center justify-center ${badgeStyle}`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Proctoring Stream Widget (Camera PIP) */}
          {session?.proctoring_level !== "NONE" && (
            <div className="p-4 rounded-3xl bg-white border border-slate-200 shadow-md space-y-3">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5 text-indigo-700 font-bold">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span>PROCTORING ACTIVE</span>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 uppercase font-mono">
                  {session?.proctoring_level}
                </span>
              </div>

              <div className="relative w-full aspect-video bg-slate-900 rounded-2xl overflow-hidden border border-slate-200 flex items-center justify-center shadow-inner">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover transform -scale-x-100"
                />
                <canvas
                  ref={overlayCanvasRef}
                  className="absolute inset-0 w-full h-full pointer-events-none"
                />
                <div className="absolute top-2 left-2 px-2 py-0.5 bg-black/70 backdrop-blur-sm rounded-md text-[9px] text-white font-mono font-bold flex items-center gap-1.5">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      aiStatus === "ACTIVE"
                        ? "bg-emerald-400 animate-pulse"
                        : aiStatus === "LOADING"
                        ? "bg-amber-400 animate-ping"
                        : "bg-rose-400"
                    }`}
                  />
                  <span>
                    {aiStatus === "ACTIVE"
                      ? "AI OBJECT DETECTOR READY"
                      : aiStatus === "LOADING"
                      ? "LOADING AI DETECTOR..."
                      : "CAMERA UNAVAILABLE"}
                  </span>
                </div>
                {detectedObjectAlerts.length > 0 ? (
                  <div className="absolute bottom-2 left-2 right-2 px-2.5 py-1 bg-rose-600/95 backdrop-blur-sm rounded-lg text-[10px] text-white font-black uppercase tracking-wide flex items-center justify-between shadow-lg">
                    <span className="truncate">ALERT: {detectedObjectAlerts.join(" • ")}</span>
                    <span className="ml-2 shrink-0 px-1.5 py-0.5 bg-white/20 rounded text-[9px]">DETECTED</span>
                  </div>
                ) : (
                  <div className="absolute bottom-1.5 right-1.5 px-2 py-0.5 bg-black/60 backdrop-blur-sm rounded text-[9px] text-white font-mono font-bold">
                    FEED MONITORED
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Dedicated Real-Time Security & Violations Ledger Box */}
          <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-md space-y-3">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 text-slate-800 font-bold">
                <Activity className="w-4 h-4 text-indigo-600" />
                <span>Live Security Event Ledger</span>
              </div>
              <span
                className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${
                  warningCount === 0
                    ? "bg-emerald-50 text-emerald-700 border-emerald-300"
                    : warningCount < MAX_WARNINGS
                    ? "bg-amber-50 text-amber-800 border-amber-300"
                    : "bg-rose-50 text-rose-700 border-rose-300 animate-pulse"
                }`}
              >
                {Math.min(warningCount, MAX_WARNINGS)} / {MAX_WARNINGS} Alerts
              </span>
            </div>

            <div className="p-2.5 rounded-2xl bg-slate-50 border border-slate-200 max-h-48 overflow-y-auto space-y-2 text-[11px] font-mono">
              {violationLedger.map((evt, idx) => (
                <div
                  key={idx}
                  className={`p-2 rounded-xl border text-[11px] leading-tight flex items-start gap-2 ${
                    evt.type === "VIOLATION"
                      ? "bg-rose-50 border-rose-200 text-rose-800 font-semibold"
                      : evt.type === "WARNING"
                      ? "bg-amber-50 border-amber-200 text-amber-800 font-semibold"
                      : "bg-white border-slate-200 text-slate-700"
                  }`}
                >
                  <span className="shrink-0 text-[10px] font-bold text-slate-400 font-mono">
                    {evt.time}
                  </span>
                  <span>{evt.message}</span>
                </div>
              ))}
            </div>

            <div className="text-[10px] text-slate-400 text-center font-medium">
              3-Strike Proctoring Active • 3 alerts shown before automatic termination
            </div>
          </div>
        </div>
      </div>

      {/* Final Submit Confirmation Modal */}
      <Modal
        isOpen={submitModalOpen}
        onClose={() => setSubmitModalOpen(false)}
        title="Confirm Assessment Submission"
        maxWidth="max-w-md"
      >
        <div className="space-y-4 text-slate-800">
          <p className="text-xs text-slate-600 leading-relaxed font-medium">
            Are you sure you want to submit your assessment? Once submitted, your answers will be finalized and evaluated.
          </p>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Total Questions:</span>
              <strong className="text-slate-900">{questions.length}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-emerald-700 font-semibold">Attempted / Answered:</span>
              <strong className="text-emerald-700">{attemptedCount}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-rose-700 font-semibold">Unanswered Questions:</span>
              <strong className="text-rose-700">{unansweredCount}</strong>
            </div>
          </div>

          <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setSubmitModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
            >
              Resume Test
            </button>
            <button
              type="button"
              onClick={handleConfirmSubmit}
              disabled={submitting || isAborted}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-bold shadow-md shadow-emerald-600/20 active:scale-95"
            >
              {submitting ? "Submitting..." : "Yes, Submit Exam"}
            </button>
          </div>
        </div>
      </Modal>

      {/* Immediate Exam Disqualification & Abortion Overlay (Zero Strikes) */}
      {isAborted && (
        <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-xl flex items-center justify-center p-4">
          <div className="max-w-xl w-full p-8 rounded-3xl bg-white border-2 border-rose-500 shadow-2xl text-center space-y-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="w-20 h-20 rounded-3xl bg-rose-100 border-2 border-rose-300 text-rose-600 mx-auto flex items-center justify-center shadow-lg shadow-rose-500/20">
              <ShieldAlert className="w-12 h-12 text-rose-600 animate-bounce" />
            </div>

            <div className="space-y-1.5">
              <span className="text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full bg-rose-100 border border-rose-300 text-rose-800">
                TCS iON Strict Anti-Cheating Protocol Enforced
              </span>
              <h2 className="text-2xl font-black text-slate-900 pt-1">
                EXAM TERMINATED - MALPRACTICE DETECTED
              </h2>
              <p className="text-xs text-rose-700 font-semibold leading-relaxed">
                Your examination has been automatically aborted and marked as disqualified.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-left space-y-2.5 text-xs text-slate-800">
              <div className="flex justify-between items-start pb-2 border-b border-rose-200">
                <span className="text-slate-500 font-medium">Violation Reason:</span>
                <span className="font-bold text-rose-800 text-right max-w-xs">{abortReason}</span>
              </div>
              <div className="flex justify-between items-center pb-2 border-b border-rose-200">
                <span className="text-slate-500 font-medium">Violation Category:</span>
                <span className="font-mono font-bold text-slate-900">{abortType}</span>
              </div>
              <div className="flex justify-between items-center pb-2 border-b border-rose-200">
                <span className="text-slate-500 font-medium">Penalty Assessment:</span>
                <span className="font-bold text-rose-700">DISQUALIFIED (Score: 0.00 / 0%)</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">Incident Timestamp:</span>
                <span className="font-bold text-slate-700">{new Date().toLocaleString()}</span>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 text-left space-y-1">
              <div>• 3 warning alerts were permitted for violations; exceeding 3 alerts triggers automatic exam termination.</div>
              <div>• This security incident has been permanently recorded in the institutional audit ledger.</div>
              <div>• Re-entry into this exam session is strictly prohibited.</div>
            </div>

            <button
              type="button"
              onClick={() => navigate("/candidate")}
              className="w-full py-3.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-md transition-all flex items-center justify-center gap-2"
            >
              <span>Return to Candidate Dashboard</span>
            </button>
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

export default ExamInterface;
