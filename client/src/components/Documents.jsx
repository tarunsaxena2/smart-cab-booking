import { useEffect, useState } from "react";
import { api } from "../api/api";
import { toast } from "./Toast";

export default function Documents({ refreshKey }) {
  const [info, setInfo] = useState(null);
  const load = () => api("/drivers/documents").then(setInfo).catch(() => {});
  useEffect(() => { load(); }, [refreshKey]);
  const upload = (kind, file) => {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) return toast("File 2 MB se chhoti ho", false);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        toast((await api("/drivers/documents", { method: "POST", body: { kind, mime: file.type, data: reader.result.split(",")[1] } })).message);
        load();
      } catch (e) { toast(e.message, false); }
    };
    reader.readAsDataURL(file);
  };
  if (!info) return null;
  return (
    <div className="card space-y-2">
      <h2 className="font-bold">{info.verified ? "✅ Verified driver" : "⚠️ Verification baaki hai"}</h2>
      {[["license", "Driving license"], ["rc", "RC"]].map(([kind, label]) => (
        <label key={kind} className="block text-sm">
          {label}: <b>{info.documents.find((d) => d.kind === kind)?.status || "Upload nahi hua"}</b>
          <input type="file" name={kind} accept="image/jpeg,image/png,application/pdf" className="mt-1 block w-full" onChange={(e) => upload(kind, e.target.files[0])} />
        </label>
      ))}
    </div>
  );
}
