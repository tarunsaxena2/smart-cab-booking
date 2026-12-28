import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/api";
import { useLive } from "../api/useLive";
import DriverMap from "../components/DriverMap";
import Stepper from "../components/Stepper";
import ReviewPopup from "../components/ReviewPopup";
import RideTools from "../components/RideTools";
import { toast } from "../components/Toast";

export default function CustomerDashboard() {
  const [stats, setStats] = useState(null);
  const [history, setHistory] = useState(null);
  const [filter, setFilter] = useState({ status: "", page: 1 });
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const [s, h] = await Promise.all([api("/bookings/stats"), api(`/bookings/my?limit=5&page=${filter.page}&status=${filter.status}`)]);
      setStats(s.stats); setHistory(h); setError("");
    } catch (e) { setError(e.message); }
  }, [filter]);
  useEffect(() => { load(); const t = setInterval(load, 8000); return () => clearInterval(t); }, [load]);

  const [spot, setSpot] = useState(null);
  const rideId = stats?.active?.id;
  useEffect(() => setSpot(null), [rideId]);
  useLive(load, { rideId, onLocation: (p) => setSpot([p.lat, p.lng]) });

  const [toReview, setToReview] = useState(null);
  useEffect(() => {
    api("/bookings/my?status=Completed&limit=1").then((d) => {
      const r = d.bookings[0];
      setToReview(r && !r.reviewed && !sessionStorage.getItem(`skip${r.id}`) ? r : null);
    }).catch(() => {});
  }, [stats?.completed]);
  const closeReview = () => { sessionStorage.setItem(`skip${toReview.id}`, "1"); setToReview(null); };

  const cancel = async (id) => {
    const reason = window.prompt("Cancel karne ka reason likho");
    if (!reason) return;
    try { toast((await api(`/bookings/${id}/cancel`, { method: "PUT", body: { reason } })).message); } catch (e) { toast(e.message, false); }
    load();
  };

  if (!stats) return error ? <div className="card"><p className="text-red-500">{error}</p><button className="btn" onClick={load}>Retry</button></div>
    : <div className="h-40 animate-pulse rounded-2xl bg-slate-300 dark:bg-slate-700" aria-label="Loading" />;

  const a = stats.active;
  return (
    <div className="space-y-4">
      {toReview && <ReviewPopup ride={toReview} onDone={closeReview} />}
      {error && <p className="text-red-500">{error}</p>}
      <div className="stats grid grid-cols-2 gap-3 md:grid-cols-4">
        {[["Total rides", stats.total], ["Completed", stats.completed], ["Active", a ? 1 : 0], ["Kharch", `₹${stats.spent}`]].map(([k, v]) => (
          <div key={k} className="card"><p className="text-sm opacity-70">{k}</p><b className="text-2xl">{v}</b></div>
        ))}
      </div>
      {a && (
        <div className="card border-2 border-teal">
          <h2 className="font-bold">{a.booking_status === "Pending" ? "⏳ Driver dhoondh rahe hain..." : `Ride ${a.booking_status}`}</h2>
          <Stepper status={a.booking_status} />
          <p>{a.pickup_location} → {a.drop_location}</p>
          <p>{a.cab_type} • ₹{a.estimated_fare}{a.driver_name && ` • Driver: ${a.driver_name} (${a.driver_phone})`}</p>
          {a.vehicle_number && <p>Gaadi: <b>{a.vehicle_number}</b></p>}
          {a.booking_status === "Accepted" && <p className="my-2 text-lg">Start OTP: <b className="tracking-widest">{a.start_otp}</b></p>}
          {a.booking_status !== "Pending" && a.pickup_latitude && (
            <DriverMap pickup={[+a.pickup_latitude, +a.pickup_longitude]} driver={spot || (a.driver_lat ? [+a.driver_lat, +a.driver_lng] : null)} />
          )}
          {a.scheduled_at && <p>🗓️ Scheduled: {new Date(a.scheduled_at).toLocaleString()}</p>}
          {["Accepted", "Ongoing"].includes(a.booking_status) && <RideTools key={a.id} rideId={a.id} />}
          <Link className="mr-4 underline" to={`/customer/pay/${a.id}`}>Payment</Link>
          {["Pending", "Accepted"].includes(a.booking_status) && <button onClick={() => cancel(a.id)} className="mt-2 rounded-full bg-red-600 px-4 py-2 text-white">Cancel ride</button>}
        </div>
      )}
      <div className="card">
        <div className="mb-3 flex justify-between gap-2">
          <h2 className="font-bold">Ride history</h2>
          <select className="input !w-auto" aria-label="Status filter" value={filter.status} onChange={(e) => setFilter({ status: e.target.value, page: 1 })}>
            <option value="">All</option>
            {["Pending", "Accepted", "Ongoing", "Completed", "Cancelled"].map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        {history.bookings.length === 0 && <p>Abhi koi ride nahi. <Link className="underline" to="/customer/book">Book karo</Link></p>}
        {history.bookings.map((b) => (
          <div key={b.id} className="border-b py-2 text-sm">
            <b>#{b.id}</b> {b.pickup_location} → {b.drop_location}<br />
            ₹{b.estimated_fare} • {b.booking_status} • {new Date(b.booking_time).toLocaleString()}
            {b.booking_status === "Pending" && b.id !== a?.id && <button className="ml-3 underline" onClick={() => cancel(b.id)}>Cancel</button>}
            {b.booking_status !== "Cancelled" && <Link className="ml-3 underline" to={`/customer/pay/${b.id}`}>Payment / Receipt</Link>}
          </div>
        ))}
        <div className="mt-3 flex items-center gap-3">
          <button className="btn" disabled={filter.page <= 1} onClick={() => setFilter({ ...filter, page: filter.page - 1 })}>Prev</button>
          <span>{history.page}/{history.pages}</span>
          <button className="btn" disabled={filter.page >= history.pages} onClick={() => setFilter({ ...filter, page: filter.page + 1 })}>Next</button>
        </div>
      </div>
    </div>
  );
}
