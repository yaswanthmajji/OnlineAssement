import React, { useRef, useState, useEffect } from "react";
import { Camera, RefreshCw, CheckCircle, AlertTriangle } from "lucide-react";

const CameraCapture = ({ onCapture, initialPhoto = null, title = "Live Face Photo Capture" }) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [capturedPhoto, setCapturedPhoto] = useState(initialPhoto);
  const [error, setError] = useState("");
  const [cameraActive, setCameraActive] = useState(false);

  const startCamera = async () => {
    setError("");
    try {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }

      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: "user",
        },
        audio: false,
      });

      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
      setCameraActive(true);
      setCapturedPhoto(null);
    } catch (err) {
      console.error("Camera access error:", err);
      setError("Unable to access camera. Please allow camera permissions in your browser.");
      setCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }
    setCameraActive(false);
  };

  useEffect(() => {
    if (!capturedPhoto) {
      startCamera();
    }
    return () => {
      stopCamera();
    };
  }, []);

  const takeSnapshot = () => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;

    const ctx = canvas.getContext("2d");
    // Draw mirrored
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const base64Image = canvas.toDataURL("image/jpeg", 0.85);
    setCapturedPhoto(base64Image);
    stopCamera();

    if (onCapture) {
      onCapture(base64Image);
    }
  };

  const retake = () => {
    setCapturedPhoto(null);
    startCamera();
    if (onCapture) {
      onCapture(null);
    }
  };

  return (
    <div className="flex flex-col items-center">
      <div className="text-center mb-3">
        <h4 className="text-sm font-bold text-slate-800">{title}</h4>
        <p className="text-xs text-slate-500">Position your face clearly within the frame with good lighting</p>
      </div>

      <div className="relative w-full max-w-[360px] aspect-[4/3] bg-slate-950 rounded-2xl overflow-hidden border-2 border-indigo-200 shadow-md flex items-center justify-center">
        {error ? (
          <div className="p-4 text-center">
            <AlertTriangle className="w-8 h-8 text-amber-500 mx-auto mb-2" />
            <p className="text-xs text-rose-600 mb-3 font-semibold">{error}</p>
            <button
              type="button"
              onClick={startCamera}
              className="px-3.5 py-1.5 text-xs bg-indigo-600 hover:bg-indigo-500 rounded-lg text-white font-bold inline-flex items-center gap-1.5 transition-colors shadow-xs"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Retry Camera
            </button>
          </div>
        ) : capturedPhoto ? (
          <div className="relative w-full h-full">
            <img
              src={capturedPhoto}
              alt="Captured Candidate Face"
              className="w-full h-full object-cover"
            />
            <div className="absolute top-2 right-2 px-2.5 py-1 bg-emerald-600/90 backdrop-blur-md rounded-lg text-[11px] font-bold text-white flex items-center gap-1 shadow-xs">
              <CheckCircle className="w-3.5 h-3.5" /> Captured
            </div>
          </div>
        ) : (
          <div className="relative w-full h-full flex items-center justify-center">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover transform -scale-x-100"
            />
            {/* Oval Face Guide Overlay */}
            <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
              <div className="w-44 h-56 rounded-[50%] border-2 border-dashed border-indigo-400 shadow-[0_0_20px_rgba(99,102,241,0.4)] animate-pulse" />
            </div>
            <div className="absolute bottom-2 left-2 px-2.5 py-0.5 bg-black/70 backdrop-blur-sm rounded text-[10px] text-emerald-300 font-bold font-mono">
              LIVE CAMERA ACTIVE
            </div>
          </div>
        )}
      </div>

      <canvas ref={canvasRef} className="hidden" />

      {/* Control Buttons */}
      <div className="mt-3.5 flex items-center gap-2">
        {capturedPhoto ? (
          <button
            type="button"
            onClick={retake}
            className="px-4 py-2 text-xs font-bold rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 flex items-center gap-1.5 transition-all shadow-xs"
          >
            <RefreshCw className="w-3.5 h-3.5 text-indigo-600" /> Retake Photo
          </button>
        ) : (
          <button
            type="button"
            onClick={takeSnapshot}
            disabled={!cameraActive}
            className={`px-5 py-2.5 text-xs font-bold rounded-xl text-white flex items-center gap-2 transition-all shadow-md ${
              cameraActive
                ? "bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 hover:from-indigo-500 hover:to-purple-500 shadow-indigo-200 active:scale-95"
                : "bg-slate-200 text-slate-400 cursor-not-allowed shadow-none"
            }`}
          >
            <Camera className="w-4 h-4" /> Capture Photo
          </button>
        )}
      </div>
    </div>
  );
};

export default CameraCapture;
