import { useEffect, useState } from "react";
import { api } from "../api/api";
import { toast } from "../components/Toast";

export default function Accounts() {
  const [list, setList] = useState([]);
  const [edit, setEdit] = useState(null);
  const load = () => api("/admin/accounts").then((d) => setList(d.accounts)).catch((e) => toast(e.message, false));
  useEffect(() => { load(); }, []);

  const submit = async (e) => {
    e.preventDefault();
    const form = e.target;
    try {
      const body = Object.fromEntries(new FormData(form));
      toast((await api(edit ? `/admin/accounts/${edit.id}` : "/admin/accounts", { method: edit ? "PUT" : "POST", body })).message);
      form.reset();
      setEdit(null);
      load();
    } catch (err) { toast(err.message, false); }
  };

  return (
    <div className="space-y-4">
      <form key={edit?.id || "new"} onSubmit={submit} className="card mx-auto max-w-md space-y-3">
        <h1 className="text-xl font-bold">{edit ? `Edit: ${edit.name}` : "Naya admin / driver"}</h1>
        {!edit && <select className="input" name="role" aria-label="Role"><option value="driver">Driver</option><option value="admin">Admin</option></select>}
        <input className="input" name="name" placeholder="Name" aria-label="Name" defaultValue={edit?.name} required />
        <input className="input" name="email" type="email" placeholder="Email" aria-label="Email" defaultValue={edit?.email} required />
        <input className="input" name="phone" type="tel" placeholder="Phone" aria-label="Phone" defaultValue={edit?.phone || ""} />
        <input className="input" name="password" type="password" autoComplete="new-password" minLength="6" required={!edit}
          placeholder={edit ? "Naya password (optional)" : "Password"} aria-label="Password" />
        <button className="btn mr-3">{edit ? "Save" : "Add"}</button>
        {edit && <button type="button" onClick={() => setEdit(null)}>Cancel</button>}
      </form>
      <div className="card">
        {list.map((a) => (
          <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 border-b py-2 text-sm">
            <span><b>{a.name}</b> • {a.role} • {a.email} {a.phone && `• ${a.phone}`}</span>
            <button className="underline" onClick={() => setEdit(a)}>Edit</button>
          </div>
        ))}
      </div>
    </div>
  );
}
