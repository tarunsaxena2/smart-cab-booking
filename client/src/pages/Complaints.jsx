import { useCallback, useEffect, useState } from "react";
import { api } from "../api/api";
import { toast } from "../components/Toast";
import { useAuth } from "../context/AuthContext";

const STATUSES = ["Pending", "Assigned", "In Progress", "Waiting for User Verification", "Resolved", "Reopened", "Closed"];

export default function Complaints() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [filter, setFilter] = useState("");
  const load = useCallback(() => api("/complaints").then(setData).catch((e) => toast(e.message, false)), []);
  useEffect(() => { load(); const t = setInterval(load, 10000); return () => clearInterval(t); }, [load]);

  const send = async (path, method, body) => {
    try { toast((await api(path, { method, body })).message); load(); return true; }
    catch (e) { toast(e.message, false); return false; }
  };
  const step = (c, action, ask) => {
    const remarks = ask ? window.prompt(ask) : undefined;
    if (ask && !remarks) return;
    send(`/complaints/${c.id}/${action}`, "PUT", { remarks });
  };
  if (!data) return <p>Loading...</p>;

  const actions = (c) => {
    if (user.role === "admin") {
      if (["Pending", "Reopened"].includes(c.status)) return (
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); send(`/complaints/${c.id}/assign`, "PUT", { driverId: e.target.driverId.value }); }}>
          <select className="input !w-auto" name="driverId" aria-label="Driver" defaultValue={c.driver_id}>{data.drivers.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select>
          <button className="btn">Assign</button>
        </form>
      );
      if (c.status === "Resolved") return <button className="btn" onClick={() => step(c, "close", "Closing remarks")}>Close</button>;
    }
    if (user.role === "driver") {
      if (c.status === "Assigned") return <button className="btn" onClick={() => step(c, "accept")}>Accept</button>;
      if (c.status === "In Progress") return <button className="btn" onClick={() => step(c, "resolve", "Kya solution diya?")}>Resolve</button>;
    }
    if (user.role === "customer" && c.status === "Waiting for User Verification") return (
      <div className="flex flex-wrap gap-2">
        <button className="btn" onClick={() => step(c, "confirm")}>Haan, solve ho gayi</button>
        <button className="rounded-full border px-4 py-2" onClick={() => step(c, "reject", "Kya abhi bhi problem hai?")}>Nahi, reopen</button>
      </div>
    );
    return null;
  };

  return (
    <div className="space-y-4">
      {user.role === "customer" && (
        <form className="card space-y-3" onSubmit={(e) => { e.preventDefault(); const form = e.target; send("/complaints", "POST", Object.fromEntries(new FormData(form))).then((ok) => ok && form.reset()); }}>
          <h1 className="text-xl font-bold">Nayi complaint</h1>
          <select className="input" name="bookingId" aria-label="Ride" required>
            <option value="">Ride chuno</option>
            {data.rides.map((r) => <option key={r.id} value={r.id}>#{r.id} {r.pickup_location} → {r.drop_location}</option>)}
          </select>
          <input className="input" name="subject" placeholder="Subject" aria-label="Subject" required />
          <textarea className="input" name="description" placeholder="Problem" aria-label="Problem" rows="3" required />
          <button className="btn">Submit</button>
        </form>
      )}
      <select className="input !w-auto" aria-label="Status filter" value={filter} onChange={(e) => setFilter(e.target.value)}>
        <option value="">All ({data.complaints.length})</option>
        {STATUSES.map((s) => <option key={s} value={s}>{s} ({data.complaints.filter((c) => c.status === s).length})</option>)}
      </select>
      {!data.complaints.length && <p className="card">Koi complaint nahi.</p>}
      {data.complaints.filter((c) => !filter || c.status === filter).map((c) => (
        <div key={c.id} className="card space-y-2">
          <b>{c.ticket} • {c.subject}</b>
          <p className="text-sm">Ride #{c.booking_id} • {c.customer} • Driver: {c.driver || "-"}</p>
          <p>{c.description}</p>
          <p className="font-bold text-teal">{c.status}</p>
          <details className="text-sm"><summary>History</summary>{c.history?.map((h, i) => <p key={i}>{h.action} • {h.by}{h.remarks && `: ${h.remarks}`}</p>)}</details>
          {actions(c)}
        </div>
      ))}
    </div>
  );
}
