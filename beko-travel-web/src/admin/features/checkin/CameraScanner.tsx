import { useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import { useTranslation } from "react-i18next";

interface BarcodeDetectorLike {
  detect(source: CanvasImageSource): Promise<{ rawValue: string }[]>;
}
type BarcodeDetectorCtor = new (options: { formats: string[] }) => BarcodeDetectorLike;

/**
 * Reads the ticket's QR code with the device camera (back camera on phones). Uses the browser's own
 * BarcodeDetector where there is one (Chrome, Android) and jsQR elsewhere (Safari, Firefox). Calls onResult
 * once with the decoded text and stops the camera.
 */
export function CameraScanner({ onResult }: { onResult: (text: string) => void }) {
  const { t } = useTranslation("checkin");
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<"unsupported" | "denied" | null>(null);

  useEffect(() => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("unsupported");
      return;
    }
    let stream: MediaStream | null = null;
    let stopped = false;
    let timer = 0;
    const canvas = document.createElement("canvas");
    const Detector = (window as unknown as { BarcodeDetector?: BarcodeDetectorCtor })
      .BarcodeDetector;
    const detector = Detector ? new Detector({ formats: ["qr_code"] }) : null;

    const stop = () => {
      stopped = true;
      window.clearTimeout(timer);
      stream?.getTracks().forEach((track) => track.stop());
    };

    const scan = async () => {
      const video = videoRef.current;
      if (stopped || !video) return;
      if (video.readyState >= 2 && video.videoWidth > 0) {
        let text: string | null = null;
        try {
          if (detector) {
            text = (await detector.detect(video))[0]?.rawValue ?? null;
          } else {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            const ctx = canvas.getContext("2d", { willReadFrequently: true });
            if (ctx) {
              ctx.drawImage(video, 0, 0);
              const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
              text = jsQR(image.data, image.width, image.height)?.data ?? null;
            }
          }
        } catch {
          text = null;
        }
        if (text && !stopped) {
          stop();
          onResult(text);
          return;
        }
      }
      timer = window.setTimeout(() => void scan(), 250);
    };

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false })
      .then((s) => {
        stream = s;
        if (stopped) {
          stop();
          return;
        }
        const video = videoRef.current;
        if (video) {
          video.srcObject = s;
          void video.play().catch(() => undefined);
        }
        void scan();
      })
      .catch(() => setError("denied"));

    return stop;
  }, [onResult]);

  if (error) {
    return (
      <p className="alert alert-info" role="status">
        {t(error === "denied" ? "cameraDenied" : "cameraUnsupported")}
      </p>
    );
  }
  return (
    <div className="camera-scanner">
      <video ref={videoRef} muted playsInline aria-label={t("cameraLabel")} />
      <span className="camera-frame" aria-hidden="true" />
    </div>
  );
}
