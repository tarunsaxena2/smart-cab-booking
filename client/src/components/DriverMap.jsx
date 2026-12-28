import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

export default function DriverMap({ pickup, driver }) {
  const box = useRef(null), map = useRef(null), car = useRef(null);
  useEffect(() => {
    map.current = L.map(box.current).setView(pickup, 13);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "© OpenStreetMap contributors" }).addTo(map.current);
    L.circleMarker(pickup, { radius: 8, color: "#0f766e" }).bindTooltip("pickup").addTo(map.current);
    return () => { map.current.stop(); map.current.remove(); car.current = null; };
  }, [pickup[0], pickup[1]]);
  useEffect(() => {
    if (!driver) return;
    if (!car.current) car.current = L.marker(driver, { icon: L.divIcon({ html: "🚕", className: "text-2xl", iconSize: [28, 28] }) }).addTo(map.current);
    else car.current.setLatLng(driver);
    map.current.panTo(driver, { animate: false });
  }, [driver?.[0], driver?.[1]]);
  return <div ref={box} className="z-0 mt-3 h-56 rounded-xl" />;
}
