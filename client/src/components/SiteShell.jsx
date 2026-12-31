import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export const NAV = [["/", "Home"], ["/about", "About Us"], ["/safety", "Safety"], ["/careers", "Careers"], ["/blog", "Blog"], ["/press", "Press"], ["/contact", "Contact Us"]];

export function Logo() {
  return <Link to="/" className="rounded-full bg-[#f9c935] px-5 py-2 text-xl font-black text-neutral-900">smartcab</Link>;
}

export default function SiteShell({ children }) {
  const { user } = useAuth();
  return (
    <div className="flex min-h-screen flex-col bg-white text-neutral-900">
      <header className="sticky top-0 z-30 bg-white shadow-sm">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Logo />
          <nav className="order-3 flex w-full gap-5 overflow-x-auto text-sm md:order-2 md:w-auto">
            {NAV.map(([to, label]) => <NavLink key={to} to={to} end className={({ isActive }) => `whitespace-nowrap border-b-2 py-2 ${isActive ? "border-neutral-900 font-bold" : "border-transparent"}`}>{label}</NavLink>)}
          </nav>
          <Link to={user ? `/${user.role}` : "/login"} className="order-2 rounded-full bg-black px-5 py-2 text-sm font-semibold text-white md:order-3">{user ? "Dashboard" : "Login"}</Link>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="bg-black py-10 text-sm text-white">
        <div className="mx-auto grid max-w-5xl gap-8 px-4 sm:grid-cols-4">
          <div><b className="text-[#f9c935]">smartcab</b><p className="mt-2 text-neutral-400">Taxi booking service in Agra.</p></div>
          <div className="flex flex-col gap-2"><b>Company</b>{NAV.slice(1, 6).map(([to, label]) => <Link key={to} to={to}>{label}</Link>)}</div>
          <div className="flex flex-col gap-2"><b>Account</b><Link to="/signup">Customer signup</Link><Link to="/login" state={{ role: "driver" }}>Driver login</Link><Link to="/login" state={{ role: "admin" }}>Admin login</Link></div>
          <div className="flex flex-col gap-2"><b>Support</b><Link to="/contact">Contact us</Link><Link to="/privacy">Privacy and terms</Link><a href="tel:+919259174957">+91 92591 74957</a><a href="mailto:tarunsaxena923@gmail.com">Email us</a></div>
        </div>
        <p className="mx-auto mt-8 max-w-5xl border-t border-neutral-800 px-4 pt-4 text-center text-neutral-400">© 2026 Smart Cab</p>
      </footer>
    </div>
  );
}
