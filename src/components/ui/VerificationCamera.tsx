"use client";

import { useRef, useState, useCallback, useEffect } from "react";
import { Camera, Loader2, RotateCcw } from "lucide-react";

interface Props {
  /** Called once the selfie is captured, before upload */
  onCapture: (blob: Blob, mimeType: "image/jpeg") => void;
  /** Optional reset trigger: if a new value is passed, camera resets to active */
  resetKey?: number;
}

type Phase = "starting" | "active" | "captured";

export function VerificationCamera({ onCapture, resetKey }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  // Generation counter — each startCamera call gets a unique gen.
  // If a newer call supersedes an older one, the older one discards its result.
  const genRef = useRef(0);
  // Prevents the resetKey effect from firing on the initial mount
  const mountedRef = useRef(false);

  const [phase, setPhase] = useState<Phase>("starting");
  const [preview, setPreview] = useState<string | null>(null);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  const startCamera = useCallback(async () => {
    const gen = ++genRef.current;
    stopStream();
    setPermissionDenied(false);
    setPhase("starting");
    setPreview(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 720 }, height: { ideal: 960 } },
        audio: false,
      });
      // Discard if a newer startCamera call has already run
      if (gen !== genRef.current) { stream.getTracks().forEach((t) => t.stop()); return; }
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        // play() can throw if element is detached; swallow it
        await videoRef.current.play().catch(() => {});
      }
      if (gen !== genRef.current) return;
      setPhase("active");
    } catch {
      if (gen !== genRef.current) return;
      setPermissionDenied(true);
    }
  }, [stopStream]);

  useEffect(() => {
    startCamera();
    return stopStream;
  }, [startCamera, stopStream]);

  // Restart camera when resetKey changes — but NOT on the initial mount
  // (the effect above already handles initial start)
  useEffect(() => {
    if (!mountedRef.current) { mountedRef.current = true; return; }
    startCamera();
  }, [resetKey, startCamera]);

  function capture() {
    if (!videoRef.current || !canvasRef.current || phase !== "active") return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    // Draw unmirrored for Yoti (video is mirrored via CSS only)
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0);

    const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
    setPreview(dataUrl);
    setPhase("captured");
    stopStream();

    canvas.toBlob(
      (blob) => { if (blob) onCapture(blob, "image/jpeg"); },
      "image/jpeg",
      0.92
    );
  }

  function retake() {
    setPreview(null);
    startCamera();
  }

  // Countdown auto-capture (optional UX touch)
  function startCountdown() {
    setCountdown(3);
  }
  useEffect(() => {
    if (countdown === null) return;
    if (countdown === 0) { capture(); setCountdown(null); return; }
    const t = setTimeout(() => setCountdown((c) => (c ?? 1) - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown]); // eslint-disable-line react-hooks/exhaustive-deps

  if (permissionDenied) {
    return (
      <div className="flex flex-col items-center gap-4 py-8">
        <div
          className="w-16 h-16 rounded-full flex items-center justify-center"
          style={{ background: "rgba(239,68,68,0.12)" }}
        >
          <Camera size={28} className="text-red-400" />
        </div>
        <div className="text-center">
          <p className="text-white font-medium mb-1">Доступ к камере запрещён</p>
          <p className="text-xs text-gray-500 max-w-xs">
            Разреши доступ к камере в настройках браузера, затем нажми «Повторить».
          </p>
        </div>
        <button
          onClick={startCamera}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium text-white"
          style={{ background: "rgba(217,70,239,0.25)", border: "1px solid rgba(217,70,239,0.4)" }}
        >
          <RotateCcw size={14} />
          Повторить
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-4">
      {/* Camera viewport */}
      <div
        className="relative w-full overflow-hidden rounded-2xl"
        style={{
          aspectRatio: "3/4",
          maxHeight: 420,
          background: "#0A0A14",
          border: "1px solid rgba(217,70,239,0.2)",
        }}
      >
        {/* Live video — mirrored for natural selfie feel */}
        <video
          ref={videoRef}
          playsInline
          muted
          className="absolute inset-0 w-full h-full object-cover"
          style={{ transform: "scaleX(-1)", display: phase === "active" ? "block" : "none" }}
        />

        {/* Captured preview — unmirrored (as sent to Yoti) */}
        {preview && phase === "captured" && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={preview}
            alt="selfie"
            className="absolute inset-0 w-full h-full object-cover"
          />
        )}

        {/* Hidden canvas for capture */}
        <canvas ref={canvasRef} className="hidden" />

        {/* Starting spinner */}
        {phase === "starting" && !permissionDenied && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
            <Loader2 size={28} className="animate-spin text-fuchsia-400" />
            <p className="text-xs text-gray-500">Включаем камеру...</p>
          </div>
        )}

        {/* Oval face guide overlay */}
        {phase === "active" && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            {/* Dark vignette outside the oval */}
            <div className="absolute inset-0" style={{ background: "rgba(0,0,0,0.35)" }} />
            {/* Oval cutout via box-shadow */}
            <div
              className="relative z-10"
              style={{
                width: "58%",
                paddingBottom: "78%",
                borderRadius: "50%",
                boxShadow: "0 0 0 9999px rgba(0,0,0,0.38)",
                border: `3px solid ${countdown !== null ? "rgba(217,70,239,0.9)" : "rgba(217,70,239,0.55)"}`,
              }}
            />
            {/* Countdown */}
            {countdown !== null && (
              <div className="absolute z-20 flex items-center justify-center">
                <span
                  className="text-5xl font-black text-white"
                  style={{ textShadow: "0 0 20px rgba(217,70,239,0.8)" }}
                >
                  {countdown}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Instruction label */}
        {phase === "active" && countdown === null && (
          <div className="absolute bottom-0 left-0 right-0 px-4 pb-3 text-center pointer-events-none">
            <span
              className="text-xs text-white/80 px-3 py-1 rounded-full"
              style={{ background: "rgba(0,0,0,0.5)", backdropFilter: "blur(4px)" }}
            >
              Расположи лицо в овале, смотри прямо в камеру
            </span>
          </div>
        )}
      </div>

      {/* Controls */}
      {phase === "active" && (
        <div className="flex gap-3 w-full">
          <button
            onClick={startCountdown}
            disabled={countdown !== null}
            className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-xl text-white font-semibold text-sm transition-all disabled:opacity-60"
            style={{ background: "linear-gradient(135deg,#D946EF,#8B5CF6)" }}
          >
            {countdown !== null ? (
              <><Loader2 size={15} className="animate-spin" /> Фото через {countdown}...</>
            ) : (
              <><Camera size={15} /> Сделать снимок</>
            )}
          </button>
        </div>
      )}

      {phase === "captured" && (
        <button
          onClick={retake}
          className="flex items-center gap-2 text-sm text-fuchsia-400 hover:text-fuchsia-300 transition-colors"
        >
          <RotateCcw size={14} />
          Переснять
        </button>
      )}
    </div>
  );
}
