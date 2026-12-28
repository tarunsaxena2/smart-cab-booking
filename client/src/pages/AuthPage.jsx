import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { api } from "../api/api";
import PasswordInput from "../components/PasswordInput";
import { useAuth } from "../context/AuthContext";

const ROLES = [["customer", "🧍"], ["driver", "🚖"], ["admin", "🛡️"]];

export default function AuthPage({ signup }) {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const { state } = useLocation();
  const [role, setRole] = useState(state?.role || "customer");
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={`/${user.role}`} replace />;
  const staff = role !== "customer";

  const submit = async (e) => {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.target));
    form.email = form.email.trim();
    setBusy(true); setErrors({}); setMessage("");
    try {
      if (signup) {
        await api(`/auth/${staff ? "activate" : "register"}`, { method: "POST", body: staff ? { ...form, role } : form });
        navigate("/login", { state: { info: "Signup ho gaya, ab login karo", email: form.email, role } });
      } else await login(form.email, form.password, role);
    } catch (err) {
      setErrors(err.fields || {});
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  };

  const error = (name) => errors[name] && <p className="text-sm text-red-500">{errors[name]}</p>;
  const field = (name, label, type) => (
    <div key={name}>
      <input className="input" name={name} type={type} placeholder={label} aria-label={label} autoCapitalize="none"
        defaultValue={name === "email" ? state?.email : undefined} required />
      {error(name)}
    </div>
  );

  return (
    <form key={`${signup}-${role}`} onSubmit={submit} className="card mx-auto max-w-md space-y-3">
      <h1 className="text-2xl font-bold capitalize">{role} {signup ? "signup" : "login"}</h1>
      <div className="grid grid-cols-3 gap-2" role="group" aria-label="Role">
        {ROLES.map(([r, icon]) => (
          <button type="button" key={r} aria-pressed={role === r} onClick={() => { setRole(r); setMessage(""); setErrors({}); }}
            className={`rounded-2xl border-2 p-3 capitalize transition ${role === r ? "border-teal bg-teal text-white shadow-lg" : "border-slate-200 hover:border-teal dark:border-slate-600"}`}>
            <span className="block text-2xl">{icon}</span>{r}
          </button>
        ))}
      </div>
      {signup && staff && <p className="text-sm opacity-80">Sirf wahi email chalega jo admin ne register kiya hai.</p>}
      {signup && field("name", "Name", "text")}
      {signup && field("phone", "Phone", "tel")}
      {field("email", "Email", "email")}
      {signup && staff && <div><PasswordInput name="assignedPassword" placeholder="Admin ka diya password" aria-label="Admin ka diya password" required />{error("assignedPassword")}</div>}
      <div>
        <PasswordInput name="password" aria-label="Password" required={!(signup && staff)}
          placeholder={signup && staff ? "Naya password (optional)" : "Password"} />
        {error("password")}
      </div>
      <p className="text-sm text-red-500">{message || state?.error}</p>
      {!message && state?.info && <p className="text-sm text-teal">{state.info}</p>}
      <button className="btn w-full" disabled={busy}>{busy ? "Wait..." : signup ? "Signup" : "Login"}</button>
      {!signup && <Link className="block text-center text-sm underline" to="/forgot-password">Password bhool gaye?</Link>}
      <Link className="block text-center underline" to={signup ? "/login" : "/signup"} state={{ role }}>{signup ? "Login karo" : "Signup karo"}</Link>
    </form>
  );
}
