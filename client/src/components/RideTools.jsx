import { useCallback, useEffect, useState } from "react";
import { io } from "socket.io-client";
import { api } from "../api/api";
import { useAuth } from "../context/AuthContext";
import { toast } from "./Toast";

const URL_ = (import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace(/\/api$/, "");

export default function RideTools({ rideId }) {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [open, setOpen] = useState(false);
  const [link, setLink] = useState("");

  const load = useCallback(() => api(`/rides/${rideId}/messages`).then((d) => setMessages(d.messages)).catch(() => {}), [rideId]);
  useEffect(() => {
    load();
    const socket = io(URL_, { auth: { token: localStorage.getItem("token") } });
    socket.on("connect", load);
    socket.on("chat", (e) => { if (e.rideId === rideId) { load(); setOpen(true); } });
    return () => socket.disconnect();
  }, [rideId, load]);

  const call = async (fn) => { try { await fn(); } catch (e) { toast(e.message, false); } };
  const sos = () => window.confirm("SOS alert bhejna hai?") && call(async () => toast((await api(`/rides/${rideId}/sos`, { method: "POST" })).message));
  const share = () => call(async () => {
    const { token } = await api(`/rides/${rideId}/share`, { method: "POST" });
    const url = `${location.origin}/track/${token}`;
    setLink(url);
    await navigator.clipboard?.writeText(url).then(() => toast("Link copy ho gaya")).catch(() => {});
  });
  const send = (e) => {
    e.preventDefault();
    const form = e.target;
    call(async () => { await api(`/rides/${rideId}/messages`, { method: "POST", body: { text: form.text.value } }); form.reset(); load(); });
  };

  return (
    <div className="mt-3 space-y-2">
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={sos} className="rounded-full bg-red-600 px-4 py-2 font-bold text-white">🆘 SOS</button>
        <a href="tel:112" className="rounded-full border px-4 py-2">📞 112</a>
        <button type="button" onClick={share} className="rounded-full border px-4 py-2">🔗 Share ride</button>
        <button type="button" onClick={() => setOpen(!open)} className="rounded-full border px-4 py-2">💬 Chat ({messages.length})</button>
      </div>
      {link && <p className="break-all text-sm">{link}</p>}
      {open && (
        <div className="rounded-xl border p-2">
          <div className="max-h-48 overflow-y-auto">
            {messages.map((m) => (
              <p key={m.id} className={m.sender_id === user.id ? "text-right" : ""}>
                <span className="my-1 inline-block break-all rounded-xl bg-slate-200 px-3 py-1 text-slate-900">{m.body}</span>
              </p>
            ))}
          </div>
          <form onSubmit={send} className="mt-2 flex gap-2">
            <input className="input min-w-0" name="text" aria-label="Message" placeholder="Message" maxLength="500" required />
            <button className="btn">Send</button>
          </form>
        </div>
      )}
    </div>
  );
}
