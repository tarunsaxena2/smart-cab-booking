import PasswordInput from "../components/PasswordInput";
import { api } from "../api/api";
import { toast } from "../components/Toast";
import { useAuth } from "../context/AuthContext";

export default function Profile() {
  const { user, setUser } = useAuth();
  const send = (path) => async (e) => {
    e.preventDefault();
    const form = e.target;
    try {
      const d = await api(path, { method: "PUT", body: Object.fromEntries(new FormData(form)) });
      if (d.token) localStorage.setItem("token", d.token);
      if (d.user) setUser(d.user); else form.reset();
      toast(d.message);
    } catch (err) { toast(err.message, false); }
  };
  return (
    <div className="mx-auto max-w-md space-y-4">
      <form className="card space-y-3" onSubmit={send("/auth/profile")}>
        <h1 className="text-xl font-bold">Profile</h1>
        <p className="opacity-70">{user.email}</p>
        <input className="input" name="name" aria-label="Name" defaultValue={user.name} required />
        <input className="input" name="phone" aria-label="Phone" defaultValue={user.phone || ""} required />
        <button className="btn">Save</button>
      </form>
      <form className="card space-y-3" onSubmit={send("/auth/password")}>
        <h2 className="font-bold">Password badlo</h2>
        <PasswordInput name="currentPassword" placeholder="Purana password" required />
        <PasswordInput name="newPassword" placeholder="Naya password (6+)" minLength="6" required />
        <button className="btn">Change password</button>
      </form>
    </div>
  );
}
