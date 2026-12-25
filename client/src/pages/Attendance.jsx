import { useCallback, useEffect, useState } from "react";
import { api, download } from "../api/api";
import { toast } from "../components/Toast";
import { useAuth } from "../context/AuthContext";

export default function Attendance() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [date, setDate] = useState("");
  const load = useCallback(() => api(`/attendance?date=${date}`).then(setData).catch((e) => toast(e.message, false)), [date]);
  useEffect(() => { load(); }, [load]);
  const send = async (path, method, body) => {
    try { toast((await api(path, { method, body })).message); load(); } catch (e) { toast(e.message, false); }
  };
  const mark = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => send("/attendance", "POST", { mime: file.type, data: reader.result.split(",")[1] });
    reader.readAsDataURL(file);
  };
  if (!data) return <p>Loading...</p>;
  return (
    <div className="card space-y-3">
      <h1 className="text-xl font-bold">Attendance</h1>
      {user.role === "driver" ? (
        <label className="block">Selfie se attendance lagao ({data.start} - {data.end})
          <input type="file" name="photo" accept="image/jpeg,image/png" capture="user" className="mt-1 block w-full" onChange={(e) => mark(e.target.files[0])} />
        </label>
      ) : <input className="input !w-auto" type="date" aria-label="Date" value={date} onChange={(e) => setDate(e.target.value)} />}
      {!data.attendance.length && <p>Koi record nahi.</p>}
      {data.attendance.map((a) => (
        <div key={a.id} className="flex flex-wrap items-center gap-3 border-b py-2 text-sm">
          <b>{a.day}</b><span>{a.name}</span><span>{a.check_in ? new Date(a.check_in).toLocaleTimeString() : "-"}</span>
          {user.role === "admin" ? (
            <>
              <select className="input !w-auto" aria-label="Status" value={a.status} onChange={(e) => send(`/attendance/${a.id}`, "PUT", { status: e.target.value })}>
                <option>Present</option><option>Absent</option><option>Leave</option>
              </select>
              {a.has_photo && <button className="underline" onClick={() => download(`/attendance/${a.id}/photo`, `attendance-${a.id}`)}>⬇ Photo</button>}
            </>
          ) : <b>{a.status}</b>}
        </div>
      ))}
    </div>
  );
}
