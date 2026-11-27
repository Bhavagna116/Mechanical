"use client";

import { useEffect, useRef, useState } from "react";

interface FaceTrackingPreviewProps {
  stream: MediaStream | null;
  className?: string;
  compact?: boolean;
  onFaceStatusChange?: (detected: boolean) => void;
}

export function FaceTrackingPreview({
  stream,
  className = "",
  compact = false,
  onFaceStatusChange,
}: FaceTrackingPreviewProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const overlayRef = useRef<HTMLCanvasElement | null>(null);
  const sampleCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [faceDetected, setFaceDetected] = useState(true);
  const [trackingMethod, setTrackingMethod] = useState<"FaceDetector" | "FramingCheck">("FramingCheck");

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  useEffect(() => {
    if (!stream) return;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const NativeFaceDetector = (window as any).FaceDetector;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let detector: any = null;
    if (NativeFaceDetector) {
      try {
        detector = new NativeFaceDetector({ fastMode: true, maxDetectedFaces: 2 });
        setTrackingMethod("FaceDetector");
      } catch {
        detector = null;
      }
    }

    if (!sampleCanvasRef.current) {
      sampleCanvasRef.current = document.createElement("canvas");
      sampleCanvasRef.current.width = 64;
      sampleCanvasRef.current.height = 48;
    }

    let cancelled = false;

    async function trackFrame() {
      if (cancelled) return;
      const video = videoRef.current;
      const overlay = overlayRef.current;
      if (!video || !overlay || video.readyState < 2 || video.videoWidth === 0) return;

      if (overlay.width !== video.clientWidth || overlay.height !== video.clientHeight) {
        overlay.width = video.clientWidth || 320;
        overlay.height = video.clientHeight || 180;
      }

      const ctx = overlay.getContext("2d");
      if (!ctx) return;
      ctx.clearRect(0, 0, overlay.width, overlay.height);

      let detected = false;
      let box: { x: number; y: number; w: number; h: number } | null = null;

      if (detector) {
        try {
          const faces = await detector.detect(video);
          if (faces && faces.length > 0) {
            detected = true;
            const bb = faces[0].boundingBox;
            const scaleX = overlay.width / video.videoWidth;
            const scaleY = overlay.height / video.videoHeight;
            box = {
              x: bb.x * scaleX,
              y: bb.y * scaleY,
              w: bb.width * scaleX,
              h: bb.height * scaleY,
            };
          }
        } catch {
          detector = null;
        }
      }

      // Fallback on-device center-frame presence check if native FaceDetector unavailable
      if (!detector && sampleCanvasRef.current) {
        const sCtx = sampleCanvasRef.current.getContext("2d", { willReadFrequently: true });
        if (sCtx) {
          sCtx.drawImage(video, 0, 0, 64, 48);
          const img = sCtx.getImageData(16, 8, 32, 32).data;
          let skinOrSubjectPixels = 0;
          let minX = 32, maxX = 0, minY = 32, maxY = 0;

          for (let py = 0; py < 32; py++) {
            for (let px = 0; px < 32; px++) {
              const i = (py * 32 + px) * 4;
              const r = img[i], g = img[i + 1], b = img[i + 2];
              const lum = 0.299 * r + 0.587 * g + 0.114 * b;
              // Broad lighting-invariant skin/subject luminance & chromaticity check
              const isSubject =
                lum > 35 &&
                r > g * 0.92 &&
                r > b * 1.05 &&
                Math.abs(r - g) > 8;
              if (isSubject) {
                skinOrSubjectPixels++;
                if (px < minX) minX = px;
                if (px > maxX) maxX = px;
                if (py < minY) minY = py;
                if (py > maxY) maxY = py;
              }
            }
          }

          if (skinOrSubjectPixels >= 35) {
            detected = true;
            const sx = overlay.width / 64;
            const sy = overlay.height / 48;
            box = {
              x: Math.max(0, (16 + minX - 2) * sx),
              y: Math.max(0, (8 + minY - 2) * sy),
              w: Math.max(40, (maxX - minX + 4) * sx),
              h: Math.max(45, (maxY - minY + 4) * sy),
            };
          }
        }
      }

      setFaceDetected(detected);
      onFaceStatusChange?.(detected);

      // Draw crisp corner-bracket tracking box
      if (detected && box) {
        ctx.strokeStyle = "#10b981";
        ctx.lineWidth = compact ? 1.5 : 2;
        const cLen = compact ? 8 : 14;
        const { x, y, w, h } = box;

        ctx.beginPath();
        // Top-left
        ctx.moveTo(x, y + cLen); ctx.lineTo(x, y); ctx.lineTo(x + cLen, y);
        // Top-right
        ctx.moveTo(x + w - cLen, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + cLen);
        // Bottom-right
        ctx.moveTo(x + w, y + h - cLen); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w - cLen, y + h);
        // Bottom-left
        ctx.moveTo(x + cLen, y + h); ctx.lineTo(x, y + h); ctx.lineTo(x, y + h - cLen);
        ctx.stroke();
      } else {
        // Dashed center framing guide when out of frame
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = "#f59e0b";
        ctx.lineWidth = 1.5;
        const gw = overlay.width * 0.42;
        const gh = overlay.height * 0.65;
        ctx.strokeRect((overlay.width - gw) / 2, (overlay.height - gh) / 2, gw, gh);
        ctx.setLineDash([]);
      }
    }

    const interval = setInterval(trackFrame, 800);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [stream, compact, onFaceStatusChange]);

  return (
    <div className={`relative overflow-hidden bg-slate-950 ${className}`}>
      <video ref={videoRef} autoPlay muted playsInline className="h-full w-full object-cover" />
      <canvas ref={overlayRef} className="pointer-events-none absolute inset-0 h-full w-full" />
      <div
        className={`absolute left-2 top-2 rounded-full px-2 py-0.5 font-semibold backdrop-blur ${
          compact ? "text-[9px]" : "text-[10px]"
        } ${
          faceDetected
            ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/40"
            : "bg-amber-500/20 text-amber-300 border border-amber-400/40"
        }`}
      >
        {faceDetected
          ? `● Face Tracked (${trackingMethod === "FaceDetector" ? "AI" : "Frame"})`
          : "⚠ Center Face in Frame"}
      </div>
    </div>
  );
}
