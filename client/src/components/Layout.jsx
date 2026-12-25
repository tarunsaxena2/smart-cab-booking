import { useEffect, useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import Announcement from "./Announcement";
import Bell from "./Bell";
import Toaster from "./Toast";
import { useAuth } from "../context/AuthContext";

const links = {
  customer: [["/customer", "Dashboard"], ["/customer/book", "Book Ride"], ["/complaints", "Complaints"], ["/profile", "Profile"]],
  driver: [["/driver", "Dashboard"], ["/complaints", "Complaints"], ["/driver/attendance", "Attendance"], ["/profile", "Profile"]],
  admin: [["/admin", "Dashboard"], ["/complaints", "Complaints"], ["/admin/attendance", "Attendance"], ["/admin/announce", "Announcements"], ["/admin/staff", "Accounts"], ["/admin/accounts", "Accounts"], ["/profile", "Profile"]],
};

export default function Layout() {
  const { user, logout } = useAuth();
  const [dark, setDark] = useState(localStorage.getItem("theme") === "dark");

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("theme", dark ? "dark" : "light");
  }, [dark]);

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 dark:bg-slate-900 dark:text-slate-100">
      <header className="flex flex-wrap items-center justify-between gap-3 bg-violet p-4 text-white">
        <b className="text-xl text-taxi">🚕 Smart Cab</b>
        <div className="flex items-center gap-3">
          <button onClick={() => setDark(!dark)} aria-label="Dark mode">{dark ? "☀️" : "🌙"}</button>
          {user && <><Bell /><span>{user.name}</span><button className="btn" onClick={logout}>Logout</button></>}
        </div>
      </header>
      <div className="flex flex-col md:flex-row">
        {user && (
          <nav className="flex flex-wrap gap-2 p-4 md:w-52 md:flex-col">
            {links[user.role]?.map(([to, label]) => (
              <NavLink key={to} to={to} end className={({ isActive }) => `rounded-xl px-4 py-2 ${isActive ? "bg-teal text-white" : ""}`}>{label}</NavLink>
            ))}
          </nav>
        )}
        <main className="min-w-0 flex-1 p-4">{user && <Announcement />}<Outlet /></main>
        <Toaster />
      </div>
    </div>
  );
}
