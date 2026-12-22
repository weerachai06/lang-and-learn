import { useEffect, useRef, useState, type CSSProperties } from "react";

/** The front camera, flipped like a mirror. Nothing is recorded or sent anywhere. */
export function Mirror({ onUnavailable }: { onUnavailable: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [zoom, setZoom] = useState(1.8);

  useEffect(() => {
    let stream: MediaStream | undefined;
    let closed = false;
    const stop = () => stream?.getTracks().forEach((track) => track.stop());
    const open = async () => {
      // Video only: the call owns the microphone.
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } });
      // The user may have switched the mirror off while the permission prompt was up.
      if (closed) return stop();
      video.current!.srcObject = stream;
    };
    open().catch(() => {
      if (!closed) onUnavailable();
    });
    return () => {
      closed = true;
      stop();
    };
  }, []);

  return (
    <div className="grid content-start gap-1">
      <div className="aspect-[240/228] overflow-hidden rounded-card bg-bg">
        <video ref={video} className="size-full origin-[50%_65%] object-cover [transform:scaleX(-1)_scale(var(--zoom))]" autoPlay muted playsInline aria-label="กระจกจากกล้องหน้า" style={{ "--zoom": zoom } as CSSProperties} />
      </div>
      <input type="range" aria-label="ซูมกระจก" min="1" max="3" step="0.1" value={zoom} onChange={(e) => setZoom(Number(e.target.value))} />
    </div>
  );
}
