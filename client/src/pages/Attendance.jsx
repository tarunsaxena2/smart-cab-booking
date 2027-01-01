import { useCallback, useEffect, useRef, useState } from "react";
import { api, download } from "../api/api";
import { toast } from "../components/Toast";
import { useAuth } from "../context/AuthContext";

export default function Attendance() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [date, setDate] = useState("");
  const [cameraOpen, setCameraOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const load = useCallback(
    () => api(`/attendance?date=${date}`).then(setData).catch((e) => toast(e.message, false)),
    [date]
  );
  useEffect(() => {
    load();
  }, [load]);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraOpen(false);
  }, []);

  useEffect(() => () => stopCamera(), [stopCamera]);

  const startCamera = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      toast("Browser camera support nahi hai; file upload use karo", false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      });
    } catch (e) {
      toast(e.message || "Camera permission deny ho gayi", false);
    }
  };

  const send = async (path, method, body) => {
    try {
      toast((await api(path, { method, body })).message);
      load();
    } catch (e) {
      toast(e.message, false);
    }
  };

  const submitBase64 = async (mime, base64) => {
    setSubmitting(true);
    try {
      await send("/attendance", "POST", { mime, data: base64 });
      stopCamera();
    } finally {
      setSubmitting(false);
    }
  };

  const captureSelfie = async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d").drawImage(video, 0, 0);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
    await submitBase64("image/jpeg", dataUrl.split(",")[1]);
  };

  const markFile = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => submitBase64(file.type || "image/jpeg", reader.result.split(",")[1]);
    reader.readAsDataURL(file);
  };

  if (!data) return <p>Loading...</p>;

  return (
    <div className="card space-y-3">
      <h1 className="text-xl font-bold">Attendance</h1>
      {user.role === "driver" ? (
        <div className="space-y-3">
          <p className="text-sm">
            Selfie se attendance lagao ({data.start} - {data.end})
          </p>
          <div className="flex flex-wrap gap-2">
            {!cameraOpen ? (
              <button type="button" className="btn" onClick={startCamera} disabled={submitting}>
                Open Camera
              </button>
            ) : (
              <>
                <button type="button" className="btn" onClick={captureSelfie} disabled={submitting}>
                  {submitting ? "Sending..." : "Capture & Mark Attendance"}
                </button>
                <button type="button" className="btn" onClick={stopCamera} disabled={submitting}>
                  Close Camera
                </button>
              </>
            )}
          </div>
          {cameraOpen && (
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full max-w-sm rounded-lg border bg-black"
            />
          )}
          <label className="block text-sm">
            Ya photo file chuno (fallback)
            <input
              type="file"
              name="photo"
              accept="image/jpeg,image/png"
              capture="user"
              className="mt-1 block w-full"
              onChange={(e) => markFile(e.target.files?.[0])}
            />
          </label>
        </div>
      ) : (
        <input
          className="input !w-auto"
          type="date"
          aria-label="Date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
      )}
      {!data.attendance.length && <p>Koi record nahi.</p>}
      {data.attendance.map((a) => (
        <div key={a.id} className="flex flex-wrap items-center gap-3 border-b py-2 text-sm">
          <b>{a.day}</b>
          <span>{a.name}</span>
          <span>{a.check_in ? new Date(a.check_in).toLocaleTimeString() : "-"}</span>
          {user.role === "admin" ? (
            <>
              <select
                className="input !w-auto"
                aria-label="Status"
                value={a.status}
                onChange={(e) => send(`/attendance/${a.id}`, "PUT", { status: e.target.value })}
              >
                <option>Present</option>
                <option>Absent</option>
                <option>Leave</option>
              </select>
              {a.has_photo && (
                <button className="underline" onClick={() => download(`/attendance/${a.id}/photo`, `attendance-${a.id}`)}>
                  Photo
                </button>
              )}
            </>
          ) : (
            <b>{a.status}</b>
          )}
        </div>
      ))}
    </div>
  );
}