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
        await api("/auth/register", { method: "POST", body: form });
        navigate("/login", { state: { info: "Account ban gaya, ab login karo" } });
      } else await login(form.email, form.password, role);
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
      <h1 className="text-2xl font-bold">{signup ? "Customer signup" : `${role[0].toUpperCase()}${role.slice(1)} login`}</h1>
      {!signup && (
        <div className="grid grid-cols-3 gap-2" role="group" aria-label="Role">
          {[["customer", "🧍"], ["driver", "🚖"], ["admin", "🛡️"]].map(([r, icon]) => (
            <button type="button" key={r} aria-pressed={role === r} onClick={() => { setRole(r); setMessage(""); }}
              className={`rounded-2xl border-2 p-3 capitalize transition ${role === r ? "border-teal bg-teal text-white shadow-lg" : "border-slate-200 hover:border-teal dark:border-slate-600"}`}>
              <span className="block text-2xl">{icon}</span>{r}
            </button>
          ))}
        </div>
      )}
      {fields.map(([name, label, type]) => (
        <div key={name}>
          <input className="input" name={name} type={type} placeholder={label} aria-label={label} required />
          {errors[name] && <p className="text-sm text-red-500">{errors[name]}</p>}
        </div>
      ))}
      <p className="text-sm text-red-500">{message || state?.error}</p>
      {!message && state?.info && <p className="text-sm text-teal">{state.info}</p>}
      <button className="btn w-full" disabled={busy}>{busy ? "Wait..." : signup ? "Create account" : "Login"}</button>
      {!signup && <Link className="block text-center text-sm underline" to="/forgot-password">Password bhool gaye?</Link>}
      {signup || role === "customer"
        ? <Link className="block text-center underline" to={signup ? "/login" : "/signup"}>{signup ? "Login karo" : "Naya account banao"}</Link>
        : <p className="text-center text-sm opacity-70">{role === "driver" ? "Driver" : "Admin"} account admin banata hai.</p>}
    </form>
  );
}
