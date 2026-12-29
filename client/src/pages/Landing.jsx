import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { api } from "../api/api";
import { toast } from "../components/Toast";
import { useAuth } from "../context/AuthContext";

const TABS = [["now", "DAILY RIDES"], ["later", "SCHEDULE"]];

function Field({ label, children }) {
  return (
    <label className="flex items-center gap-4 rounded-md bg-slate-200/80 px-3 focus-within:ring-2 focus-within:ring-teal">
      <span className="w-12 shrink-0 text-[11px] uppercase text-slate-500">{label}</span>
      {children}
    </label>
  );
}

export default function Landing() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState("now");
  const [from, setFrom] = useState("");
  const [fares, setFares] = useState(null);
  const input = "min-w-0 flex-1 bg-transparent py-3 outline-none";

  const locate = () => navigator.geolocation?.getCurrentPosition(async ({ coords }) => {
    try {
      const r = await (await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${coords.latitude}&lon=${coords.longitude}&format=json`)).json();
      setFrom(r.display_name || "");
    } catch { toast("Address nahi mil paya", false); }
  }, () => toast("Location permission nahi mili", false));

  const submit = (e) => {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.target));
    sessionStorage.setItem("trip", JSON.stringify(form));
    if (user && user.role !== "customer") return toast("Booking sirf customer account se hoti hai", false);
    if (!user) toast("Ride book karne ke liye login karo");
    navigate(user ? "/customer/book" : "/login");
  };

  const estimate = async (e) => {
    e.preventDefault();
    try { setFares((await api(`/fare?km=${new FormData(e.target).get("km")}`)).fares); }
    catch (err) { setFares(null); toast(err.message, false); }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(360px,40%)_1fr]">
      <section className="order-2 bg-slate-100 p-3 text-slate-900 lg:order-1 lg:h-screen lg:overflow-y-auto">
        <header className="flex items-center justify-between py-2">
          <span className="text-2xl font-black tracking-tight">🚕 SMART<span className="text-teal">CAB</span></span>
          <Link className="text-sm font-semibold" to={user ? `/${user.role}` : "/login"}>{user ? "DASHBOARD" : "LOG IN"}</Link>
        </header>
        <div className="my-3 flex justify-around" role="group" aria-label="Ride type">
          {TABS.map(([key, label]) => (
            <button key={key} type="button" aria-pressed={tab === key} onClick={() => setTab(key)}
              className={`rounded-full px-4 py-1 text-sm font-semibold ${tab === key ? "bg-taxi text-violet" : ""}`}>{label}</button>
          ))}
        </div>
        <form onSubmit={submit} className="space-y-2">
          <Field label="From"><input className={input} name="pickup" placeholder="Enter pickup location" value={from} onChange={(e) => setFrom(e.target.value)} required /></Field>
          <Field label="To"><input className={input} name="drop" placeholder="Search for a locality or landmark" required /></Field>
          <Field label="When">
            {tab === "now" ? <span className="py-3">Now</span> : <input className={input} type="datetime-local" name="when" required />}
          </Field>
          <button className="btn w-full">Search cabs</button>
        </form>
        <div className="py-8 text-center text-slate-500">
          <button type="button" onClick={locate} className="text-5xl" aria-label="Meri location use karo">📍</button>
          <p className="mt-2">Sahi pickup ke liye<br />location access allow karo</p>
          <p className="mt-3 text-sm">1. Device ki location on karo.<br />2. Browser ko location permission do.</p>
        </div>
        <form onSubmit={estimate} className="rounded-xl bg-white p-4 shadow">
          <h2 className="mb-2 font-bold">Fare estimate</h2>
          <div className="flex gap-2">
            <input className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white p-3" name="km" type="number" min="1" max="2000" step="0.1" placeholder="Distance (km)" aria-label="Distance in km" required />
            <button className="btn">Check</button>
          </div>
          {fares && <p className="mt-2">{Object.entries(fares).map(([k, v]) => `${k}: ₹${v}`).join(" • ")}</p>}
        </form>
        <footer className="py-4 text-center text-xs opacity-70">© 2026 Smart Cab</footer>
      </section>

      <section className="relative order-1 flex min-h-[320px] items-center bg-cover bg-center lg:order-2 lg:h-screen" style={{ backgroundImage: "url(/bg/hero.webp)" }}>
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/80 to-slate-950/20" />
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="relative max-w-md p-8 text-white lg:pl-16">
          <h1 className="text-3xl font-bold md:text-4xl">Everyday city commute</h1>
          <p className="mt-3 text-lg">Affordable cab rides at your doorstep</p>
          <p className="mt-6 font-bold text-taxi">#SmartCabForWeb</p>
        </motion.div>
      </section>
    </div>
  );
}
