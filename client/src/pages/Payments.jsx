import { useEffect, useState } from "react";
import { api } from "../api/api";
import { toast } from "../components/Toast";
import { useAuth } from "../context/AuthContext";

export default function Payments() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const load = () => api(`/payments?page=${page}&status=${status}`).then(setData).catch((e) => toast(e.message, false));
    load();
    const t = setInterval(load, 10000);
    return () => clearInterval(t);
  }, [page, status]);

  if (!data) return <p>Loading...</p>;
  const label = { customer: "Total kharch", driver: "Meri rides se mila", admin: "Total revenue" }[user.role];
  return (
    <div className="space-y-4">
      <div className="stats grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[[label, `₹${data.totals.paid}`], ["Pending", `₹${data.totals.pending}`], ["Refunded", `₹${data.totals.refunded}`]].map(([k, v]) => (
          <div key={k} className="card"><p className="text-sm">{k}</p><b className="text-2xl">{v}</b></div>
        ))}
      </div>
      <div className="card">
        <div className="mb-3 flex justify-between gap-2">
          <h1 className="text-xl font-bold">Payments</h1>
          <select className="input !w-auto" aria-label="Status filter" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
            <option value="">All</option>
            {["Success", "Pending", "Refunded", "RefundPending", "Failed"].map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead><tr>{["Ride", "Route", ...(user.role === "customer" ? [] : ["Customer"]), ...(user.role === "driver" ? [] : ["Driver"]), "Amount", "Method", "Status"].map((h) => <th key={h} className="p-2">{h}</th>)}</tr></thead>
            <tbody>
              {data.payments.map((p) => (
                <tr key={p.id} className="border-t">
                  <td className="p-2">#{p.booking_id}</td>
                  <td className="p-2">{p.pickup_location} → {p.drop_location}</td>
                  {user.role !== "customer" && <td className="p-2">{p.customer}</td>}
                  {user.role !== "driver" && <td className="p-2">{p.driver || "-"}</td>}
                  <td className="p-2 font-bold">₹{p.amount}</td>
                  <td className="p-2">{p.payment_method}</td>
                  <td className="p-2">{p.payment_status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!data.payments.length && <p className="p-2">Koi payment nahi.</p>}
        <div className="mt-3 flex items-center gap-3">
          <button className="btn" disabled={page <= 1} onClick={() => setPage(page - 1)}>Prev</button>
          <span>{page}/{data.pages}</span>
          <button className="btn" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      </div>
    </div>
  );
}
