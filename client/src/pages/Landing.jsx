import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { api } from "../api/api";
import { useAuth } from "../context/AuthContext";

const SERVICES = [["🚗", "Mini", "Sasti city ride"], ["🚘", "Sedan", "Aaram wala safar"], ["🚙", "SUV", "Family aur samaan"]];
const rise = { initial: { opacity: 0, y: 20 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true } };

export default function Landing() {
  const { user } = useAuth();
  const [fares, setFares] = useState(null);
  const [error, setError] = useState("");
  const estimate = async (e) => {
    e.preventDefault();
    try { setFares((await api(`/fare?km=${new FormData(e.target).get("km")}`)).fares); setError(""); }
    catch (err) { setFares(null); setError(err.message); }
  };
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <motion.section {...rise} className="rounded-3xl bg-violet p-8 text-center text-white">
        <h1 className="text-3xl font-bold text-taxi md:text-5xl">Aapki cab, ek click par</h1>
        <p className="my-4">Live tracking, OTP start aur cash ya online payment.</p>
        <Link className="btn inline-block" to={user ? `/${user.role}` : "/signup"}>{user ? "Dashboard" : "Ride book karo"}</Link>
        {!user && <Link className="ml-4 underline" to="/login">Login</Link>}
      </motion.section>
      <div className="grid gap-3 sm:grid-cols-3">
        {SERVICES.map(([icon, name, text]) => (
          <motion.div {...rise} key={name} className="card text-center"><div className="text-4xl">{icon}</div><h2 className="font-bold">{name}</h2><p>{text}</p></motion.div>
        ))}
      </div>
      <motion.form {...rise} onSubmit={estimate} className="card space-y-3">
        <h2 className="text-xl font-bold">Fare estimate</h2>
        <input className="input" name="km" type="number" min="1" max="2000" step="0.1" placeholder="Distance (km)" aria-label="Distance in km" required />
        <button className="btn">Estimate</button>
        {error && <p className="text-red-500">{error}</p>}
        {fares && <p>{Object.entries(fares).map(([k, v]) => `${k}: ₹${v}`).join(" • ")}</p>}
      </motion.form>
      <footer className="py-4 text-center text-sm opacity-70">© 2026 Smart Cab • Project by Tarun Saxena</footer>
    </div>
  );
}
