import { useEffect, useState } from "react";
import { api } from "../api/api";

export default function ContactInbox() {
  const [list, setList] = useState([]);
  useEffect(() => { api("/admin/contact").then((d) => setList(d.messages)).catch(() => {}); }, []);
  return (
    <div className="card">
      <h2 className="font-bold">Contact messages</h2>
      {!list.length && <p className="text-sm">Koi message nahi.</p>}
      {list.map((m) => <p key={m.id} className="border-b py-2 text-sm break-words"><b>{m.name}</b> ({m.kind}) • {m.email} • {m.phone}<br />{m.comment}</p>)}
    </div>
  );
}
