import { useEffect, useRef } from "react";
import { io } from "socket.io-client";

const URL = (import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace(/\/api$/, "");

// events aane par (aur dobara connect hone par) reload; rideId dene par uske room me join
export function useLive(reload, { rideId, onLocation, onNew } = {}) {
  const fn = useRef({});
  fn.current = { reload, onLocation, onNew };
  useEffect(() => {
    const socket = io(URL, { auth: { token: localStorage.getItem("token") } });
    socket.on("connect", () => { if (rideId) socket.emit("ride:join", rideId); fn.current.reload(); });
    socket.on("ride:changed", () => fn.current.reload());
    socket.on("ride:new", (e) => fn.current.onNew?.(e));
    socket.on("driver:location", (p) => fn.current.onLocation?.(p));
    return () => socket.disconnect();
  }, [rideId]);
}
