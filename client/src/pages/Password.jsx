import PasswordInput from "../components/PasswordInput";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../api/api";

export default function Password({ reset }) {
  const [params] = useSearchParams();
  const [msg, setMsg] = useState(null);
  const submit = async (e) => {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.target));
    try {
      const d = await api(`/password/${reset ? "reset" : "forgot"}`, { method: "POST", body: reset ? { ...form, token: params.get("token") } : form });
      setMsg({ ok: true, text: d.message });
    } catch (err) { setMsg({ ok: false, text: err.message }); }
  };
  return (
    <form onSubmit={submit} className="card mx-auto max-w-md space-y-3">
      <h1 className="text-2xl font-bold">{reset ? "Naya password" : "Forgot password"}</h1>
      {reset ? <PasswordInput name="password" placeholder="Naya password (6+)" aria-label="Naya password" minLength="6" required />
        : <input className="input" type="email" name="email" placeholder="Email" aria-label="Email" required />}
      <button className="btn w-full">{reset ? "Password badlo" : "Reset link bhejo"}</button>
      {msg && <p role="alert" className={msg.ok ? "text-teal" : "text-red-500"}>{msg.text}</p>}
      <Link className="block text-center underline" to="/login">Login par jao</Link>
    </form>
  );
}
