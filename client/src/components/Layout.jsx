import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import Announcement from "./Announcement";
import WorkFlow from "./WorkFlow";
import Bell from "./Bell";
import Toaster from "./Toast";
import { useAuth } from "../context/AuthContext";

const links = {
  customer: [["/customer", "Dashboard"], ["/customer/book", "Book Ride"], ["/payments", "Payments"], ["/complaints", "Complaints"], ["/profile", "Profile"]],
  driver: [["/driver", "Dashboard"], ["/payments", "Payments"], ["/complaints", "Complaints"], ["/driver/attendance", "Attendance"], ["/profile", "Profile"]],
  admin: [["/admin", "Dashboard"], ["/payments", "Payments"], ["/complaints", "Complaints"], ["/admin/attendance", "Attendance"], ["/admin/announce", "Announcements"], ["/admin/staff", "Accounts"], ["/profile", "Profile"]],
};

export default function Layout() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  // har page ki apni background image aur rang
  const scene = pathname === "/" ? "home" : ["/login", "/signup", "/forgot-password", "/reset-password"].includes(pathname) ? "login"
    : ["/payments", "/complaints", "/profile"].includes(pathname) || !user ? "pages" : user.role;
  const [dark, setDark] = useState(localStorage.getItem("look") !== "light");

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("look", dark ? "dark" : "light");
  }, [dark]);

  // home page ka apna full-screen design hai
  if (pathname === "/") return <><Outlet /><Toaster /></>;

  return (
    <div data-scene={scene} style={{ "--bg": `url(/bg/${scene}.webp)` }} className="app-bg min-h-screen text-slate-900 dark:text-slate-100">
      <header className="topbar flex flex-wrap items-center justify-between gap-3 p-4 text-white">
        <b className="text-xl text-taxi">🚕 Smart Cab</b>
        <div className="flex items-center gap-3">
          <button onClick={() => setDark(!dark)} aria-label="Dark mode">{dark ? "☀️" : "🌙"}</button>
          {user && <><Bell /><span>{user.name}</span><button className="btn" onClick={logout}>Logout</button></>}
        </div>
      </header>
      <div className="flex flex-col md:flex-row">
        {user && (
          <nav className="side flex flex-wrap gap-2 p-4 md:w-52 md:flex-col">
            {links[user.role]?.map(([to, label]) => (
              <NavLink key={to} to={to} end className="rounded-xl px-4 py-2">{label}</NavLink>
            ))}
          </nav>
        )}
        <main className="min-w-0 flex-1 p-4">{user && <Announcement />}{user && pathname === `/${user.role}` && <WorkFlow role={user.role} />}<Outlet /></main>
        <Toaster />
      </div>
    </div>
  );
}
