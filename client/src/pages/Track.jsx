import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../api/api";
import DriverMap from "../components/DriverMap";

export default function Track() {
  const { token } = useParams();
  const [ride, setRide] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const load = () => api(`/share/${token}`).then((d) => { setRide(d.ride); setError(""); }).catch((e) => { setRide(null); setError(e.message); });
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [token]);
  if (!ride) return <div className="card">{error || "Loading..."}</div>;
  const spot = ride.lat ? [+ride.lat, +ride.lng] : null;
  return (
    <div className="card mx-auto max-w-lg">
      <h1 className="text-xl font-bold">Live ride: {ride.status}</h1>
      <p>{ride.pickup} → {ride.destination}</p>
      {ride.driver && <p>Driver: {ride.driver} • {ride.vehicle || "-"}</p>}
      {spot ? <DriverMap pickup={spot} driver={spot} /> : <p>Driver location abhi nahi mili.</p>}
    </div>
  );
}
