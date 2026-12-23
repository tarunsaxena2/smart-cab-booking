import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { api } from "../api/api";
import { useAuth } from "../context/AuthContext";

export default function AuthPage({ signup }) {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const { state } = useLocation();
  const [role, setRole] = useState("customer");
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={`/${user.role}`} replace />;

  const submit = async (e) => {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.target));
    setBusy(true); setErrors({}); setMessage("");
    try {
      if (signup) {
        await api("/auth/register", { method: "POST", body: { ...form, role } });
        navigate("/login", { state: { info: "Account ban gaya, ab login karo" } });
      } else await login(form.email, form.password);
    } catch (err) {
      setErrors(err.fields || {});
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  };

  const fields = [
    ...(signup ? [["name", "Name", "text"], ["phone", "Phone", "tel"]] : []),
    ["email", "Email", "email"], ["password", "Password", "password"],
  ];

  return (
    <form key={signup ? "s" : "l"} onSubmit={submit} className="card mx-auto max-w-md space-y-3">
      <h1 className="text-2xl font-bold">{signup ? "Signup" : "Login"}</h1>
      <div className="flex gap-2">
        {["customer", "driver"].map((r) => (
          <button type="button" key={r} onClick={() => setRole(r)} className={`flex-1 rounded-xl p-2 capitalize ${role === r ? "bg-teal text-white" : "border"}`}>{r}</button>
        ))}
      </div>
      {fields.map(([name, label, type]) => (
        <div key={name}>
          <input className="input" name={name} type={type} placeholder={label} aria-label={label} required />
          {errors[name] && <p className="text-sm text-red-500">{errors[name]}</p>}
        </div>
      ))}
      <p className="text-sm text-red-500">{message || state?.error}</p>
      {!message && state?.info && <p className="text-sm text-teal">{state.info}</p>}
      <button className="btn w-full" disabled={busy}>{busy ? "Wait..." : signup ? "Create account" : "Login"}</button>
      <Link className="block text-center underline" to={signup ? "/login" : "/signup"}>{signup ? "Login karo" : "Naya account banao"}</Link>
    </form>
  );
}
