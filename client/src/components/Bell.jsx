import { useEffect, useState } from "react";
import { api } from "../api/api";

export default function Bell() {
  const [count, setCount] = useState(0);
  const [list, setList] = useState(null);
  const refresh = () => api("/notifications/unread-count").then((d) => setCount(d.count)).catch(() => {});
  useEffect(() => { refresh(); const t = setInterval(refresh, 8000); return () => clearInterval(t); }, []);
  const open = async () => {
    if (list) return setList(null);
    try { setList((await api("/notifications/my")).notifications.slice(0, 8)); } catch (e) { setList([]); }
  };
  const read = async (n) => {
    await api(`/notifications/${n.id}/read`, { method: "PUT" });
    setList((l) => l.map((x) => (x.id === n.id ? { ...x, is_read: true } : x)));
    refresh();
  };
  return (
    <div className="relative">
      <button onClick={open} aria-label="Notifications">🔔{count > 0 && <sup className="rounded-full bg-red-600 px-1.5">{count}</sup>}</button>
      {list && (
        <div className="absolute right-0 z-[1500] mt-2 w-72 max-w-[80vw] rounded-xl bg-white p-2 text-slate-900 shadow-xl">
          {list.length === 0 && <p className="p-2">Koi notification nahi</p>}
          {list.map((n) => (
            <button key={n.id} onClick={() => read(n)} className={`block w-full rounded p-2 text-left text-sm ${n.is_read ? "opacity-60" : "bg-amber-100"}`}>
              <b>{n.title}</b><br />{n.message}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
