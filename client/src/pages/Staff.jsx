import PasswordInput from "../components/PasswordInput";
import { useEffect, useState } from "react";
import { api } from "../api/api";
import { toast } from "../components/Toast";

export default function Staff() {
  const [staff, setStaff] = useState([]);
  const [edit, setEdit] = useState(null);
  const load = () => api("/admin/staff").then((d) => setStaff(d.staff)).catch((e) => toast(e.message, false));
  useEffect(() => { load(); }, []);
  const submit = async (e) => {
    e.preventDefault();
    const form = e.target;
    try {
      toast((await api(edit ? `/admin/staff/${edit.id}` : "/admin/staff", { method: edit ? "PUT" : "POST", body: Object.fromEntries(new FormData(form)) })).message);
      form.reset();
      setEdit(null);
      load();
    } catch (err) { toast(err.message, false); }
  };
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <form key={edit?.id || "new"} onSubmit={submit} className="card space-y-3">
        <h1 className="text-xl font-bold">{edit ? `Edit: ${edit.email}` : "Naya admin / driver"}</h1>
        {!edit && <select className="input" name="role" aria-label="Role"><option value="driver">Driver</option><option value="admin">Admin</option></select>}
        <input className="input" name="name" placeholder="Name" aria-label="Name" defaultValue={edit?.name} required />
        <input className="input" name="email" type="email" placeholder="Email" aria-label="Email" defaultValue={edit?.email} required />
        <input className="input" name="phone" placeholder="Phone number" aria-label="Phone" defaultValue={edit?.phone || ""} />
        <PasswordInput name="password" autoComplete="new-password" aria-label="Password" placeholder={edit ? "Naya password (optional)" : "Password (6+)"} required={!edit} />
        <button className="btn mr-3">{edit ? "Save" : "Create"}</button>
        {edit && <button type="button" onClick={() => setEdit(null)}>Cancel</button>}
      </form>
      <div className="card">
        {staff.map((s) => (
          <div key={s.id} className="flex items-center justify-between gap-2 border-b py-2 text-sm">
            <span className="min-w-0 break-all"><b>{s.name}</b> • {s.role}<br />{s.email} {s.phone && `• ${s.phone}`}</span>
            <button className="underline" onClick={() => setEdit(s)}>Edit</button>
          </div>
        ))}
      </div>
    </div>
  );
}
