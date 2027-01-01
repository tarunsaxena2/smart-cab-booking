import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api } from "../api/api";
import { useLive } from "../api/useLive";
import AdminExtras from "../components/AdminExtras";
import ContactInbox from "../components/ContactInbox";
import { toast } from "../components/Toast";


const COLS = {
  users: ["id", "name", "email", "role"],
  drivers: ["id", "name", "license_number", "availability"],
  bookings: ["id", "customer_name", "driver_name", "estimated_fare", "booking_status"],
  payments: ["id", "customer_name", "amount", "payment_method", "payment_status"],
  reviews: ["id", "customer_name", "driver_name", "rating", "comment"],
};



export default function AdminDashboard() {
  const [top, setTop] = useState(null);
  const [tab, setTab] = useState("bookings");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);

  const load = useCallback(async () => {
    try {
      const [t, list] = await Promise.all([api("/admin/dashboard"), api(`/admin/${tab}?page=${page}&search=${encodeURIComponent(search)}`)]);
      setTop(t); setData({ tab, rows: list[tab], pages: list.pages });
    } catch (e) { toast(e.message, false); }
  }, [tab, page, search]);
  useEffect(() => { load(); }, [load]);
  useLive(load);

  const block = async (row) => {
    const blocked = row.is_active !== false;
    if (!window.confirm(`${row.name} ko ${blocked ? "block" : "unblock"} karna hai?`)) return;
    try { toast((await api(`/admin/users/${row.user_id || row.id}/block`, { method: "PUT", body: { blocked } })).message); } catch (e) { toast(e.message, false); }
    load();
  };

  if (!top) return <div className="h-40 animate-pulse rounded-2xl bg-slate-300" aria-label="Loading" />;
  const d = top.dashboard;
  const people = tab === "users" || tab === "drivers";

  return (
    <div className="min-w-0 space-y-4">
      <div className="stats grid grid-cols-2 gap-3 md:grid-cols-3">
        {[["Customers", d.totalUsers], ["Drivers", d.totalDrivers], ["Rides", d.totalBookings], ["Completed", d.completedRides], ["Pending", d.pendingRides], ["Revenue", `₹${d.totalRevenue}`]].map(([k, v]) => (
          <div key={k} className="card"><p className="text-sm opacity-70">{k}</p><b className="text-2xl">{v}</b></div>
        ))}
      </div>
      <AdminExtras />
      <ContactInbox />
      <div className="grid gap-3 lg:grid-cols-2">
        {[["rides", "Rides (7 din)", "#0f766e"], ["revenue", "Revenue ₹ (7 din)", "#d99a00"]].map(([key, title, color]) => (
          <div key={key} className="card">
            <h2 className="mb-2 font-bold">{title}</h2>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={top.chart}><XAxis dataKey="day" fontSize={11} /><YAxis width={40} fontSize={11} allowDecimals={false} /><Tooltip /><Bar dataKey={key} fill={color} /></BarChart>
            </ResponsiveContainer>
          </div>
        ))}
      </div>
      <div className="card">
        <div className="mb-3 flex flex-wrap gap-2">
          {Object.keys(COLS).map((t) => (
            <button key={t} onClick={() => { setTab(t); setPage(1); setSearch(""); }} className={`rounded-xl px-3 py-2 capitalize ${tab === t ? "bg-teal text-white" : "border"}`}>{t}</button>
          ))}
          <Link to="/admin/documents" className="rounded-xl border px-3 py-2">Verify Documents</Link>
        </div>
        <input className="input" placeholder="Search" aria-label="Search" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        {data?.tab === tab && (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead><tr>{COLS[tab].map((c) => <th key={c} className="p-2 capitalize">{c.replace("_", " ")}</th>)}{people && <th>Action</th>}</tr></thead>
              <tbody>
                {data.rows.map((r) => (
                  <tr key={r.id} className="border-t">
                    {COLS[tab].map((c) => <td key={c} className="p-2">{String(r[c] ?? "-")}</td>)}
                    {people && <td>{r.role !== "admin" && <button className="underline" onClick={() => block(r)}>{r.is_active === false ? "Unblock" : "Block"}</button>}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
            {!data.rows.length && <p className="p-2">Kuch nahi mila</p>}
          </div>
        )}
        <div className="mt-3 flex items-center gap-3">
          <button className="btn" disabled={page <= 1} onClick={() => setPage(page - 1)}>Prev</button>
          <span>{page}/{data?.pages || 1}</span>
          <button className="btn" disabled={page >= (data?.pages || 1)} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      </div>
    </div>
  );
}