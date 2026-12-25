import { useEffect, useState } from "react";
import { api, download } from "../api/api";

export default function Announcement() {
  const [a, setA] = useState(null);
  useEffect(() => {
    const load = () => api("/announcements/active").then((d) => setA(d.announcement)).catch(() => {});
    load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, []);
  if (!a) return null;
  return (
    <div role="status" className="mb-4 rounded-2xl bg-taxi p-3 font-bold text-violet">
      📢 {a.message}
      {a.pdf_name && <button className="ml-3 underline" onClick={() => download(`/announcements/${a.id}/pdf`, a.pdf_name)}>⬇ PDF</button>}
    </div>
  );
}
