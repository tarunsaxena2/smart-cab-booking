import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { api } from "../api/api";
import { toast } from "../components/Toast";

const CABS = [["Mini", "🚗", "4 seats"], ["Sedan", "🚘", "Comfort"], ["SUV", "🚙", "6 seats"]];
// home page par bhari hui details
const trip = () => { try { return JSON.parse(sessionStorage.getItem("trip")) || {}; } catch { return {}; } };
const geo = async (path) => (await fetch(`https://nominatim.openstreetmap.org/${path}&format=json`)).json();

export default function BookRide() {
  const box = useRef(null), map = useRef(null), layer = useRef(null);
  const [text, setText] = useState(() => ({ pickup: trip().pickup || "", drop: trip().drop || "" }));
  const [point, setPoint] = useState({});
  const [results, setResults] = useState({});
  const [quote, setQuote] = useState(null);
  const [cab, setCab] = useState("Sedan");
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const [promo, setPromo] = useState("");
  const [applied, setApplied] = useState("");
  const [when, setWhen] = useState(() => trip().when || "");
  const scheduledAt = when ? new Date(when).toISOString() : undefined;

  useEffect(() => {
    map.current = L.map(box.current).setView([27.1767, 78.0081], 12);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "© OpenStreetMap contributors" }).addTo(map.current);
    layer.current = L.layerGroup().addTo(map.current);
    return () => { map.current.stop(); map.current.remove(); };
  }, []);

  useEffect(() => {
    let stale = false;
    layer.current.clearLayers();
    const marks = ["pickup", "drop"].filter((k) => point[k]);
    marks.forEach((k) => L.circleMarker(point[k], { radius: 9, color: k === "pickup" ? "#0f766e" : "#b91c1c" }).bindTooltip(k).addTo(layer.current));
    if (marks.length === 1) map.current.setView(point[marks[0]], 14, { animate: false });
    setQuote(null); setConfirm(false);
    if (marks.length === 2) {
      api("/bookings/estimate", { method: "POST", body: { ...point, promo: applied, scheduledAt } })
        .then((d) => {
          if (stale) return;
          setQuote(d);
          const line = L.polyline(d.path, { color: "#241247", weight: 5 }).addTo(layer.current);
          map.current.fitBounds(line.getBounds(), { padding: [30, 30], animate: false });
        })
        .catch((e) => { if (stale) return; toast(e.message, false); if (applied) setApplied(""); });
    }
    return () => { stale = true; };
  }, [point, applied, when]);

  const pick = (key, lat, lng, name) => {
    setText((t) => ({ ...t, [key]: name }));
    setPoint((p) => ({ ...p, [key]: { lat: +lat, lng: +lng } }));
    setResults({});
  };
  // search sirf Enter / button par (public Nominatim me autocomplete allowed nahi)
  const search = async (e, key) => {
    e.preventDefault();
    if (!text[key].trim()) return;
    try {
      const list = await geo(`search?countrycodes=in&limit=5&q=${encodeURIComponent(text[key])}`);
      setResults({ [key]: list });
      if (!list.length) toast("Jagah nahi mili", false);
    } catch { toast("Address search nahi ho paya", false); }
  };
  const here = () => navigator.geolocation.getCurrentPosition(async ({ coords }) => {
    const found = await geo(`reverse?lat=${coords.latitude}&lon=${coords.longitude}`).catch(() => ({}));
    pick("pickup", coords.latitude, coords.longitude, found.display_name || "Meri location");
  }, () => toast("Location permission nahi mili", false));

  const book = async () => {
    setBusy(true);
    try {
      sessionStorage.removeItem("trip");
      const d = await api("/bookings", { method: "POST", body: { pickup: point.pickup, drop: point.drop, pickupLocation: text.pickup, dropLocation: text.drop, cabType: cab, promo: applied, scheduledAt, quotedFare: quote.fares[cab] } });
      toast("Ride book ho gayi");
      navigate(`/customer/pay/${d.booking.id}`);
    } catch (e) {
      toast(e.message, false);
      setBusy(false);
      setConfirm(false);
      setPoint((p) => ({ ...p }));
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="card space-y-3">
        <h1 className="text-2xl font-bold">Book Ride</h1>
        {["pickup", "drop"].map((key) => (
          <div key={key}>
            <form onSubmit={(e) => search(e, key)} className="flex gap-2">
              <input className="input min-w-0" name={key} placeholder={`${key} address`} aria-label={key} value={text[key]}
                onChange={(e) => { setText({ ...text, [key]: e.target.value }); setPoint((p) => ({ ...p, [key]: undefined })); }} />
              <button className="btn">Search</button>
            </form>
            {results[key]?.map((r) => (
              <button key={r.place_id} onClick={() => pick(key, r.lat, r.lon, r.display_name)} className="block w-full border-b p-2 text-left text-sm">{r.display_name}</button>
            ))}
          </div>
        ))}
        <button onClick={here} className="underline">📍 Current location</button>
        <div className="grid grid-cols-3 gap-2">
          {CABS.map(([name, icon, note]) => (
            <button key={name} onClick={() => { setCab(name); setConfirm(false); }} className={`rounded-xl border-2 p-2 ${cab === name ? "border-teal bg-teal/10" : "border-transparent"}`}>
              <div className="text-2xl">{icon}</div><b>{name}</b><div className="text-xs">{note}</div>
              {quote && <div className="font-bold">₹{quote.fares[name]}</div>}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <input className="input min-w-0" aria-label="Promo code" placeholder="Promo code" value={promo} onChange={(e) => setPromo(e.target.value.toUpperCase())} />
          <button type="button" className="btn" onClick={() => setApplied(promo.trim())}>Apply</button>
        </div>
        <label className="block text-sm">Baad ke liye schedule (optional)
          <input className="input" type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
        </label>
        {quote?.surge > 1 && <p className="font-bold text-amber-600">⚡ Zyada demand: fare {quote.surge}x</p>}
        {quote?.discounts?.[cab] > 0 && <p className="text-teal">{quote.promo}: ₹{quote.discounts[cab]} ki bachat</p>}
        {quote && <p>{quote.distanceKm} km • Fare <b>₹{quote.fares[cab]}</b></p>}
        {!confirm ? (
          <button className="btn w-full" disabled={!quote} onClick={() => setConfirm(true)}>Aage badho</button>
        ) : (
          <div className="rounded-xl border p-3">
            <p className="mb-2">{cab} ₹{quote.fares[cab]} me book karein?</p>
            <button className="btn mr-3" disabled={busy} onClick={book}>{busy ? "Booking..." : "Confirm"}</button>
            <button onClick={() => setConfirm(false)}>Wapas</button>
          </div>
        )}
      </div>
      <div ref={box} className="z-0 h-80 rounded-2xl lg:h-[36rem]" />
    </div>
  );
}
