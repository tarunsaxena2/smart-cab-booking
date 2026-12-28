import { useCallback, useEffect, useState } from "react";
import { api, download } from "../api/api";
import { useLive } from "../api/useLive";
import { toast } from "./Toast";

export default function AdminExtras() {
  const [data, setData] = useState(null);
  const load = useCallback(() => api("/admin/extras").then(setData).catch((e) => toast(e.message, false)), []);
  useEffect(() => { load(); const t = setInterval(load, 15000); return () => clearInterval(t); }, [load]);
  useLive(load);
  const act = async (path, method, body) => {
    try { toast((await api(path, { method, body })).message); } catch (e) { toast(e.message, false); }
    load();
  };
  if (!data) return null;
  const drivers = [...new Set(data.documents.map((d) => d.driver_id))];
  return (
    <div className="space-y-4">
      {data.alerts.length > 0 && (
        <div role="alert" className="card border-2 border-red-600">
          <h2 className="font-bold text-red-600">🆘 SOS alerts</h2>
          {data.alerts.map((a) => <p key={a.id}>Ride #{a.booking_id} • {a.name} ({a.phone}) <button className="underline" onClick={() => act(`/admin/sos/${a.id}`, "PUT")}>Resolved</button></p>)}
        </div>
      )}
      <div className="card">
        <h2 className="font-bold">Driver verification</h2>
        {!drivers.length && <p className="text-sm">Koi document pending nahi.</p>}
        {drivers.map((id) => {
          const docs = data.documents.filter((d) => d.driver_id === id);
          return (
            <div key={id} className="border-b py-2">
              <b>{docs[0].name}</b> • {docs[0].license_number}<br />
              {docs.map((d) => <button key={d.id} className="mr-3 underline" onClick={() => download(`/admin/documents/${d.id}`, `${d.kind}-${id}`).catch((e) => toast(e.message, false))}>⬇ {d.kind}</button>)}
              <button className="btn mr-2" onClick={() => act(`/admin/drivers/${id}/verify`, "PUT", { approve: true })}>Approve</button>
              <button className="underline" onClick={() => act(`/admin/drivers/${id}/verify`, "PUT", { approve: false })}>Reject</button>
            </div>
          );
        })}
      </div>
      <div className="card">
        <h2 className="font-bold">Gaadi approval</h2>
        {!data.vehicles.length && <p className="text-sm">Koi gaadi pending nahi.</p>}
        {data.vehicles.map((v) => (
          <p key={v.id} className="border-b py-2">{v.name} • {v.vehicle_type} • {v.vehicle_name} • {v.vehicle_number}
            <button className="btn ml-3 mr-2" onClick={() => act(`/admin/vehicles/${v.id}`, "PUT", { approve: true })}>Approve</button>
            <button className="underline" onClick={() => act(`/admin/vehicles/${v.id}`, "PUT", { approve: false })}>Reject</button>
          </p>
        ))}
      </div>
      <div className="card">
        <h2 className="font-bold">Promo codes</h2>
        <form className="my-2 flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); act("/admin/promos", "POST", Object.fromEntries(new FormData(e.target))); e.target.reset(); }}>
          <input className="input !w-32" name="code" placeholder="CODE" aria-label="Code" required />
          <input className="input !w-28" name="percent" type="number" min="1" max="90" placeholder="% off" aria-label="Percent" required />
          <input className="input !w-32" name="maxDiscount" type="number" min="1" placeholder="Max ₹" aria-label="Max discount" required />
          <button className="btn">Add</button>
        </form>
        {data.promos.map((p) => <p key={p.id} className="text-sm">{p.code} • {p.percent}% (max ₹{p.max_discount}) <button className="underline" onClick={() => act(`/admin/promos/${p.id}`, "PUT")}>{p.active ? "Band karo" : "Chalu karo"}</button></p>)}
      </div>
    </div>
  );
}
