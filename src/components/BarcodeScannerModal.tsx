import React, { useEffect, useRef, useState } from 'react';
import { Camera, ScanBarcode, X } from 'lucide-react';

interface BarcodeScannerModalProps {
  open: boolean;
  onClose: () => void;
  onDetected: (code: string) => void;
}

export const BarcodeScannerModal: React.FC<BarcodeScannerModalProps> = ({
  open,
  onClose,
  onDetected,
}) => {
  const [manualCode, setManualCode] = useState('');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setManualCode('');
    setCameraError(null);

    let stream: MediaStream | null = null;
    let rafId = 0;
    let stopped = false;

    const startCamera = async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          setCameraError('Camera not available on this device. Use a USB scanner or type the code below.');
          return;
        }
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
        });
        if (stopped || !videoRef.current) return;
        videoRef.current.srcObject = stream;
        await videoRef.current.play();

        const Detector = (window as unknown as {
          BarcodeDetector?: new () => { detect: (el: HTMLVideoElement) => Promise<Array<{ rawValue: string }>> };
        }).BarcodeDetector;

        if (!Detector) {
          setCameraError('Live browser barcode detection is unavailable here. Use USB scanner or type the code below.');
          return;
        }
        const detector = new Detector();
        const tick = async () => {
          if (stopped || !videoRef.current) return;
          try {
            const results = await detector.detect(videoRef.current);
            if (results.length > 0 && results[0].rawValue) {
              onDetected(results[0].rawValue.trim());
              onClose();
              return;
            }
          } catch {
            // continue scanning
          }
          rafId = requestAnimationFrame(() => void tick());
        };
        rafId = requestAnimationFrame(() => void tick());
      } catch {
        setCameraError('Could not access camera. Use a USB scanner or type the barcode below.');
      }
    };

    void startCamera();

    return () => {
      stopped = true;
      if (rafId) cancelAnimationFrame(rafId);
      stream?.getTracks().forEach((tr) => tr.stop());
    };
  }, [open, onClose, onDetected]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-slate-900">
            <ScanBarcode className="h-5 w-5 text-teal-700" />
            <span>Barcode / USB Scanner</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="relative mb-3 overflow-hidden rounded-xl bg-slate-900 aspect-video flex items-center justify-center">
          <video ref={videoRef} className="h-full w-full object-cover" muted playsInline />
          {cameraError ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/90 p-4 text-center text-xs text-slate-200">
              <Camera className="mb-2 h-6 w-6 text-slate-400" />
              {cameraError}
            </div>
          ) : (
            <div className="pointer-events-none absolute inset-6 rounded-xl border-2 border-teal-400/80" />
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!manualCode.trim()) return;
            onDetected(manualCode.trim());
            onClose();
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            autoFocus
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
            placeholder="Scan with USB scanner or type barcode..."
            className="input-field flex-1"
          />
          <button type="submit" className="btn-primary whitespace-nowrap">
            Use Code
          </button>
        </form>
      </div>
    </div>
  );
};
