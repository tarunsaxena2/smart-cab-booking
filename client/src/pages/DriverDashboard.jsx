import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/api";
import { useLive } from "../api/useLive";
import Stepper from "../components/Stepper";
import Documents from "../components/Documents";
import RideTools from "../components/RideTools";
import { toast } from "../components/Toast";

const run = async (path, method, body) => {
  try { const d = await api(path, { method, body }); toast(d.message); return true; }
  catch (e) { toast(e.message, false); return false; }
};
const values = (e) => { e.preventDefault(); return Object.fromEntries(new FormData(e.target)); };

export default function DriverDashboard() {
  const [data, setData] = useState(null);
  const [popup, setPopup] = useState(false);

  const load = useCallback(async () => {
    try {
      const profile = await api("/drivers/profile").catch(() => null);
      if (!profile) return setData({ driver: null });
      const [req, mine, earn, veh, docs] = await Promise.all([
        api("/bookings/requests"),
        api("/bookings/driver/my"),
        api("/drivers/earnings"),
        api("/vehicles"),
        api("/documents/my").catch(() => ({ isVerified: false, missing: ["LICENSE", "RC", "PUC", "INSURANCE"] })),
      ]);
      setData({
        driver: profile.driver,
        requests: req.rideRequests,
        rides: mine.rides,
        earnings: earn.earnings,
        vehicles: veh.vehicles,
        docStatus: docs,
        reviews: (await api(`/reviews/driver/${profile.driver.id}`)).reviews,
      });
    } catch (e) { toast(e.message, false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  useLive(load, { onNew: () => setPopup(true) });

  const active = data?.rides?.find((r) => ["Accepted", "Ongoing"].includes(r.booking_status));
  const activeId = active?.id;
  // online ya ride par ho to location bhejo (paas wali rides ke liye)
  const share = !!(activeId || data?.driver?.availability);
  useEffect(() => {
    if (!share || !navigator.geolocation) return;
    let spot = null;
    const send = () => spot && api("/drivers/location", { method: "PUT", body: spot }).catch(() => {});
    const watch = navigator.geolocation.watchPosition(({ coords }) => {
      const first = !spot;
      spot = { latitude: coords.latitude, longitude: coords.longitude };
      if (first) send()?.then(load);
    }, () => toast("Location permission do, warna rides nahi dikhengi", false));
    const timer = setInterval(send, activeId ? 5000 : 30000);
    const refresh = activeId ? null : setInterval(load, 30000);
    return () => { navigator.geolocation.clearWatch(watch); clearInterval(timer); clearInterval(refresh); };
  }, [share, activeId, load]);

  const act = async (...args) => { await run(...args); load(); };

  if (!data) return <div className="h-40 animate-pulse rounded-2xl bg-slate-300" aria-label="Loading" />;
  const d = data.driver;
  const docStatus = data.docStatus;
  const profileForm = (
    <form key={d?.id} className="card space-y-3" onSubmit={(e) => { const v = values(e); act(d ? "/drivers/profile" : "/drivers/register", d ? "PUT" : "POST", { ...v, experience: Number(v.experience) }); }}>
      <h2 className="font-bold">License details</h2>
      <input className="input" name="licenseNumber" placeholder="License number" defaultValue={d?.license_number} required />
      <input className="input" name="experience" type="number" min="0" placeholder="Experience (years)" defaultValue={d?.experience} required />
      <button className="btn">Save</button>
    </form>
  );
  if (!d) return profileForm;

  return (
    <div className="space-y-4">
      <div className="stats grid grid-cols-2 gap-3 md:grid-cols-4">
        {[["Aaj ki kamai", `₹${data.earnings.today}`], ["Total kamai", `₹${data.earnings.total}`], ["Total rides", data.earnings.totalRides], ["Rating", d.rating]].map(([k, v]) => (
          <div key={k} className="card"><p className="text-sm opacity-70">{k}</p><b className="text-xl">{v}</b></div>
        ))}
      </div>
      <label className="card flex items-center gap-3 font-bold">
        <input type="checkbox" className="h-5 w-5" checked={!!d.availability} onChange={(e) => act("/drivers/availability", "PUT", { availability: e.target.checked })} />
        {d.availability ? "Online" : "Offline"}
      </label>
      <Documents refreshKey={d.license_number + d.verified} />
      {!docStatus?.isVerified && (
        <div role="alert" className="card flex flex-wrap items-center justify-between gap-2 border-2 border-taxi">
          <span>
            Documents pending admin verification ({docStatus?.missing?.join(", ") || "Upload required"}). Ride acceptance is locked.
          </span>
          <Link to="/driver/documents" className="btn">Upload Documents</Link>
        </div>
      )}
      {popup && d.availability && !active && data.requests.length > 0 && (
        <div role="alert" className="card border-2 border-taxi">Nayi ride request aayi hai! <button className="btn ml-3" onClick={() => setPopup(false)}>OK</button></div>
      )}
      {!data.vehicles.length && <p className="card">⚠️ Rides paane ke liye neeche apni gaadi add karo.</p>}
      {active ? (
        <div className="card border-2 border-teal">
          <h2 className="font-bold">Ride #{active.id} • ₹{active.estimated_fare}</h2>
          <Stepper status={active.booking_status} />
          <p>{active.pickup_location} → {active.drop_location}</p>
          <RideTools key={active.id} rideId={active.id} />
          {active.booking_status === "Accepted" && (
            <button type="button" className="mt-2 underline" onClick={() => { const reason = window.prompt("Ride kyun chhod rahe ho?"); if (reason) act(`/bookings/${active.id}/release`, "PUT", { reason }); }}>Ride chhodo</button>
          )}
          {active.booking_status === "Accepted" ? (
            <form className="mt-3 flex gap-2" onSubmit={(e) => act(`/bookings/${active.id}/start`, "PUT", values(e))}>
              <input className="input min-w-0" name="otp" inputMode="numeric" placeholder="Customer ka OTP" maxLength="4" required />
              <button className="btn">Start</button>
            </form>
          ) : (
            <button className="btn mt-3" onClick={() => act(`/bookings/${active.id}/complete`, "PUT")}>Complete</button>
          )}
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {!d.availability && <p className="card">Requests ke liye Online ho jao.</p>}
          {d.availability && !data.requests.length && <p className="card">Abhi koi request nahi.</p>}
          {data.requests.map((r) => (
            <div key={r.id} className="card">
              <b>{r.cab_type} • ₹{r.estimated_fare} • {r.distance_km} km</b>
              <p className="my-2 text-sm">{r.pickup_location} → {r.drop_location}</p>
              <button
                className="btn disabled:opacity-50"
                disabled={!docStatus?.isVerified}
                title={!docStatus?.isVerified ? "Complete admin document verification first" : undefined}
                onClick={() => act(`/bookings/${r.id}/accept`, "PUT")}
              >
                Accept
              </button>
            </div>
          ))}
        </div>
      )}
      <div className="card">
        <h2 className="font-bold">Reviews</h2>
        {!data.reviews?.length && <p className="text-sm">Abhi koi review nahi.</p>}
        {data.reviews?.map((r) => <p key={r.id} className="border-b py-1 text-sm">{"★".repeat(r.rating)} {r.comment}</p>)}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {profileForm}
        <form className="card space-y-3" onSubmit={(e) => { const form = e.target; run("/vehicles", "POST", values(e)).then((ok) => { if (ok) { form.reset(); load(); } }); }}>
          <h2 className="font-bold">Vehicle</h2>
          {data.vehicles.map((v) => <p key={v.id} className="text-sm">{v.vehicle_type} • {v.vehicle_name} • {v.vehicle_number} • {v.approved ? "✅ Approved" : v.is_active === false ? "Rejected" : "Admin approval baaki"}</p>)}
          <select className="input" name="vehicleType" aria-label="Vehicle type"><option>Mini</option><option>Sedan</option><option>SUV</option></select>
          <input className="input" name="vehicleName" placeholder="Gaadi ka naam" required />
          <input className="input" name="vehicleNumber" placeholder="Gaadi number" required />
          <button className="btn">Add vehicle</button>
        </form>
      </div>
    </div>
  );
}