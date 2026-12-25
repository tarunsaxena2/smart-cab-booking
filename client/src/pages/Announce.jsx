import { api } from "../api/api";
import { toast } from "../components/Toast";

const read = (file) => new Promise((done) => { const r = new FileReader(); r.onload = () => done(r.result.split(",")[1]); r.readAsDataURL(file); });

export default function Announce() {
  const submit = async (e) => {
    e.preventDefault();
    const form = e.target;
    const body = Object.fromEntries(new FormData(form));
    const file = form.file.files[0];
    delete body.file;
    try {
      if (file) Object.assign(body, { pdf: await read(file), pdfName: file.name });
      toast((await api("/announcements", { method: "POST", body })).message);
      form.reset();
    } catch (err) { toast(err.message, false); }
  };
  return (
    <form onSubmit={submit} className="card mx-auto max-w-md space-y-3">
      <h1 className="text-xl font-bold">📢 Announcement</h1>
      <textarea className="input" name="message" placeholder="Message" aria-label="Message" maxLength="500" required />
      <select className="input" name="targetRole" aria-label="Kisko"><option value="both">Sabko</option><option value="driver">Drivers</option><option value="customer">Customers</option></select>
      <div className="flex gap-2">
        {[["days", 1], ["hours", 0], ["minutes", 0]].map(([n, v]) => <label key={n} className="text-sm capitalize">{n}<input className="input" type="number" name={n} min="0" defaultValue={v} /></label>)}
      </div>
      <label className="block text-sm">PDF (optional, 2 MB)<input type="file" name="file" accept="application/pdf" className="block w-full" /></label>
      <button className="btn">Publish</button>
    </form>
  );
}
