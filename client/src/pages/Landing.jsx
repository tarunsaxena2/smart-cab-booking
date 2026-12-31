// Public pages: Home, About, Safety, Careers, Contact
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { api } from "../api/api";
import { toast } from "../components/Toast";
import SiteShell from "../components/SiteShell";
import { useAuth } from "../context/AuthContext";

const field = "w-full rounded-md border border-neutral-300 bg-white p-3 text-neutral-900 focus:outline-2 focus:outline-amber-500";
const yellow = "rounded-md bg-[#f9c935] px-6 py-3 font-semibold text-neutral-900 hover:bg-[#f0bd1c]";
const wrap = "mx-auto max-w-5xl px-4";
const Title = ({ children }) => (<h2 className="mb-6 text-3xl font-bold">{children}<span className="mt-2 block h-1 w-20 bg-[#f9c935]" /></h2>);
const Photo = ({ src, alt }) => <img src={src} alt={alt} className="h-72 w-full rounded-2xl object-cover shadow-[10px_10px_0_#f9c935]" />;
const Cards = ({ items }) => (
  <div className="grid gap-6 sm:grid-cols-3">
    {items.map(([icon, name, text]) => (
      <div key={name} className="rounded-xl bg-[#f5f6fa] p-6"><div className="text-4xl">{icon}</div><h3 className="mt-3 text-lg font-bold">{name}</h3><p className="mt-1 text-neutral-600">{text}</p></div>
    ))}
  </div>
);

function Home() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [fares, setFares] = useState(null);
  const book = (e) => {
    e.preventDefault();
    sessionStorage.setItem("trip", JSON.stringify(Object.fromEntries(new FormData(e.target))));
    if (user && user.role !== "customer") return toast("Booking sirf customer account se hoti hai", false);
    if (!user) toast("Ride book karne ke liye login karo");
    navigate(user ? "/customer/book" : "/login");
  };
  const estimate = async (e) => {
    e.preventDefault();
    try { setFares((await api(`/fare?km=${new FormData(e.target).get("km")}`)).fares); } catch (err) { toast(err.message, false); }
  };
  return (
    <>
      <section className="bg-[#f5f6fa] py-14">
        <div className={`${wrap} grid items-center gap-10 md:grid-cols-2`}>
          <form onSubmit={book} className="space-y-4">
            <h1 className="text-4xl font-bold leading-tight">Your city ride,<br />one click away</h1>
            <p>Quick, affordable rides at your doorstep</p>
            <input className={field} name="pickup" placeholder="📍 Enter pickup location" aria-label="Pickup" required />
            <input className={field} name="drop" placeholder="◉ Enter Drop Location" aria-label="Drop" required />
            <button className={`${yellow} w-full`}>Book Ride</button>
          </form>
          <Photo src="/bg/customer.webp" alt="Highway par sedan" />
        </div>
      </section>
      <section className={`${wrap} py-14`}>
        <Title>Our Services</Title>
        <Cards items={[["🚗", "Mini", "Sasti city ride"], ["🚘", "Sedan", "Aaram wala safar"], ["🚙", "SUV", "Family aur samaan"]]} />
        <form onSubmit={estimate} className="mt-8 flex max-w-md gap-2">
          <input className={field} name="km" type="number" min="1" max="2000" step="0.1" placeholder="Distance (km)" aria-label="Distance in km" required />
          <button className={yellow}>Fare</button>
        </form>
        {fares && <p className="mt-3 font-semibold">{Object.entries(fares).map(([k, v]) => `${k}: ₹${v}`).join(" • ")}</p>}
        <p className="mt-3 text-neutral-600">The base fare is ₹50 and covers the first 2 km. After that, Mini costs ₹12, Sedan ₹15 and SUV ₹20 per km. The fare can rise when demand is high, and you see it before you confirm.</p>
      </section>
      <section className={`${wrap} grid gap-4 pb-14 sm:grid-cols-3`}>
        {[["home", "City rides"], ["driver", "Trusted drivers"], ["login", "Comfortable trips"]].map(([img, label]) => (
          <figure key={img} className="relative overflow-hidden rounded-2xl">
            <img src={`/bg/${img}.webp`} alt="" loading="lazy" className="h-52 w-full object-cover" />
            <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 p-4 font-bold text-white">{label}</figcaption>
          </figure>
        ))}
      </section>
      <section className="bg-[#f5f6fa] py-14"><div className={wrap}>
        <Title>How it works</Title>
        <Cards items={[["1️⃣", "Choose your trip", "Search your pickup and drop, pick a cab type and check the fare. You can ride now or schedule up to seven days ahead."], ["2️⃣", "Ride with an OTP", "A nearby verified driver accepts your request. Share the OTP only after you have checked the vehicle number."], ["3️⃣", "Pay and rate", "Pay online, download your receipt and rate the ride so that others can travel with confidence."]]} />
      </div></section>
    </>
  );
}

function About() {
  return (
    <div className={`${wrap} space-y-14 py-14`}>
      <section className="grid items-center gap-10 md:grid-cols-2">
        <div>
          <h1 className="text-3xl">Based in Agra,<br /><b className="text-4xl">Smart Cab Booking</b></h1>
          <p className="mt-5 leading-7 text-neutral-600">Smart Cab is a cab booking platform that brings customers, drivers and administrators onto one system. We are a taxi business that handles every ride online, from the first tap to the final receipt.</p>
          <p className="mt-3 leading-7 text-neutral-600">A customer books a ride and sees the fare in advance. A verified driver accepts it, starts it with the customer's one-time password and completes it. The administrator checks documents, watches ride activity and follows up on complaints.</p>
        </div>
        <Photo src="/bg/home.webp" alt="City cab at night" />
      </section>
      <section><Title>Why we built it</Title>
        <p className="mt-3 leading-7 text-neutral-600">Booking a local cab often means unclear prices, no record of who is driving and no easy way to raise a problem afterwards. We wanted to build a system where the price is calculated by the server, the driver and vehicle are approved before they take rides, and every complaint has a ticket number and a history.</p>
      </section>
      <section><Title>What we value</Title>
        <p className="mt-3 leading-7 text-neutral-600">Clarity: the fare, the driver's name and the vehicle number are shown to the customer. Safety: rides start only with an OTP, and an SOS button and live share link are available during the trip. Fairness: drivers can see their earnings and reviews, and customers can reopen a complaint that was not really solved.</p>
      </section>
      <section>
        <Title>Our Team</Title>
        <div className="flex flex-wrap gap-10">
          {[["tarun", "Tarun Saxena", "Co-founder, Technology"], ["vaibhav", "Vaibhav Gautam", "Co-founder, Operations"]].map(([file, name, role]) => (
            <figure key={file} className="text-center">
              <img src={`/team/${file}.webp`} alt={name} className="h-32 w-32 rounded-2xl object-cover shadow-[6px_6px_0_#f9c935]" />
              <figcaption className="mt-4 font-bold">{name}<span className="block text-sm font-normal text-neutral-600">{role}</span></figcaption>
            </figure>
          ))}
        </div>
      </section>
    </div>
  );
}

const SAFETY = {
  Overview: { img: "pages", title: "Safety for all.", text: "Safety is part of every step of a ride, for the person travelling and for the person driving. Drivers are approved by an administrator before they can go online, each ride begins with a one-time password, and both sides have a way to raise a concern during or after the trip.", items: [["⭐", "Ride rating", "Customers rate every completed ride, and drivers can read their reviews."], ["🛠️", "Complaints", "Each complaint gets a ticket number and a visible history until it is closed."], ["💬", "In-ride chat", "Customer and driver can message each other inside the app during a ride."]] },
  Customers: { img: "login", title: "Customer Safety", text: "Before the ride you see the driver's name, phone number and vehicle number. Match the number plate before you share your OTP. During the ride you can chat with the driver, send a live tracking link to someone you trust, or raise an SOS that alerts our administrator.", items: [["🔗", "Trip sharing", "Send a live tracking link to family or a friend."], ["🆘", "SOS button", "Alerts our administrator. In immediate danger, call 112."], ["🔐", "OTP start", "The ride cannot start without your OTP."]] },
  Drivers: { img: "driver", title: "Driver Safety", text: "Drivers only receive requests after their licence, registration certificate and vehicle are approved. A ride cannot start without the customer's OTP, every trip is recorded, and the SOS button is available to drivers as well.", items: [["🪪", "Verification", "An administrator reviews the licence and registration certificate."], ["🚗", "Vehicle approval", "Every vehicle must be approved before it receives rides."], ["🆘", "SOS button", "Alerts the administrator during an active ride."]] },
};
const STEPS = [["Account", "The administrator creates the driver account."], ["Documents", "The driver uploads the licence and registration certificate."], ["Vehicle", "The driver adds a vehicle and the administrator approves it."], ["Monitoring", "Ratings and complaints are reviewed, and accounts can be blocked when needed."]];

function Safety() {
  const [tab, setTab] = useState("Overview");
  const s = SAFETY[tab];
  return (
    <>
      <div className="bg-neutral-50"><div className={`${wrap} flex gap-2`} role="group" aria-label="Safety section">
        {Object.keys(SAFETY).map((k) => <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)} className={`px-4 py-3 ${tab === k ? "border-x-2 border-[#f9c935] font-bold" : ""}`}>{k}</button>)}
      </div></div>
      <div className={`${wrap} space-y-12 py-12`}>
        <section className="grid items-center gap-10 md:grid-cols-2">
          <div><h1 className="text-4xl font-bold">{s.title}</h1><p className="mt-4 text-lg">{s.text}</p></div>
          <Photo src={`/bg/${s.img}.webp`} alt="" />
        </section>
        <section className="grid gap-10 bg-[#f9c935] p-8 sm:grid-cols-3">
          {s.items.map(([icon, name, text]) => <div key={name}><div className="text-5xl">{icon}</div><h3 className="mt-3 text-xl font-bold">{name}</h3><p className="mt-2">{text}</p></div>)}
        </section>
        <section>
          <Title>Driver Verification</Title>
          {STEPS.map(([name, text]) => <details key={name} className="border-b py-4"><summary className="cursor-pointer text-lg">{name}</summary><p className="mt-2 text-neutral-600">{text}</p></details>)}
        </section>
      </div>
    </>
  );
}

function Careers() {
  return (
    <div className={`${wrap} space-y-14 py-14`}>
      <section className="grid items-center gap-10 md:grid-cols-2">
        <div>
          <h1 className="text-4xl font-bold">Be a part of our team.</h1>
          <p className="mt-4 leading-7 text-neutral-600">We are a growing taxi business. If you drive a taxi and want to take rides through Smart Cab, we would like to hear from you.</p>
          <Link to="/contact" state={{ as: "Driver" }} className={`${yellow} mt-6 inline-block`}>Get in touch</Link>
        </div>
        <Photo src="/bg/admin.webp" alt="Line of cabs" />
      </section>
      <section><Title>Why drive with us</Title><Cards items={[["🕒", "Flexible hours", "Go online when it suits you and offline when you are done."], ["📈", "Clear earnings", "See today's and total earnings with a record of every ride."], ["🛡️", "Built-in safety", "OTP ride start, SOS alerts and an in-app complaint process."]]} /></section>
      <section><Title>How to become a driver</Title>
        <p className="mt-3 leading-7 text-neutral-600">Send us your details through the contact form. An administrator creates your account. You then log in, upload your driving licence and registration certificate, add your vehicle and wait for approval. Once approved, you can go online and accept rides near you.</p>
      </section>
          </div>
  );
}

const POSTS = [
  ["How fares are calculated", "Fares", ["Every fare begins with a base amount of ₹50, which covers the first two kilometres. Each kilometre after that is charged according to the cab type: ₹12 for Mini, ₹15 for Sedan and ₹20 for SUV.", "When many requests are waiting and few drivers are online, a demand multiplier of 1.25 or 1.5 may apply. It is shown before you confirm. The distance and fare are calculated on the server, so they cannot be changed from the browser."]],
  ["Why your ride starts with an OTP", "Safety", ["The one-time password makes sure that the right passenger is in the right cab. It appears on your dashboard after a driver accepts your request.", "Check the vehicle number first, then tell the driver the code. The driver cannot start or complete the trip without it, and you should never share it before the cab arrives."]],
  ["Using share ride and SOS", "Safety", ["Share ride creates a link that shows the status of your trip and the driver's location. Send it to someone you trust. It stops working when the ride ends.", "The SOS button sends an alert to the Smart Cab administrator. It does not contact the police, so in an emergency call 112 directly."]],
  ["Raising a complaint that gets followed up", "Support", ["Open the Complaints page, choose the ride and describe what happened. You receive a ticket number.", "The administrator assigns it, the driver responds with a resolution and you decide whether it is solved. If it is not, reopen it and it goes back for another review."]],
];

function Blog() {
  return (
    <div className={`${wrap} py-14`}>
      <h1 className="text-4xl font-light">Smart Cab <b>Blog</b></h1>
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {POSTS.map(([title, tag, paras], i) => (
          <article key={title} className="overflow-hidden rounded-xl shadow-lg">
            <img src={`/bg/${["customer", "driver", "login", "pages"][i]}.webp`} alt="" loading="lazy" className="h-48 w-full object-cover" />
            <div className="p-6">
            <span className="rounded-full bg-[#f9c935] px-3 py-1 text-xs font-semibold">{tag}</span>
            <h2 className="mt-3 text-xl font-bold">{title}</h2>
            {paras.map((t) => <p key={t} className="mt-3 leading-7 text-neutral-600">{t}</p>)}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

const NEWS = [
  ["pages", "22 May 2026", "Uttar Pradesh notifies aggregator rules", "The state notified rules that bring app-based passenger and delivery services under a licensing framework.", "Mondaq", "https://www.mondaq.com/article/1850046/overview-of-the-uttar-pradesh-motor-vehicle-(thirty-third-amendment)-(aggregator-and-delivery-services-provider)-rules-2026"],
  ["admin", "20 August 2026", "Licence portal for aggregators opens", "The Transport Department put the UP My Fleet portal online so that aggregators can apply for a licence.", "GKToday", "https://www.gktoday.in/uttar-pradesh-opens-up-my-fleet-portal-for-aggregator-and-delivery-service-licence-applications/"],
  ["home", "2026", "Deposits and penalties under the new policy", "The rules set security deposits by fleet size and add penalties for breaking licence conditions.", "Free Press Journal", "https://www.freepressjournal.in/uttar-pradesh/uttar-pradesh-aggregator-policy-2026-yogi-govt-caps-dynamic-fares-mandates-insurance-and-tightens-app-based-ride-rules"],
];

function Press() {
  return (
    <div className={`${wrap} space-y-12 py-14`}>
      <h1 className="text-4xl font-light">Press and <b>Media</b></h1>
      <section>
        <Title>Taxi industry news</Title>
        <p className="mb-6 text-neutral-600">News about rules that affect app-based taxi services in Uttar Pradesh. These reports are not about Smart Cab. Photos are for illustration only.</p>
        <div className="grid gap-6 md:grid-cols-3">
          {NEWS.map(([img, date, title, text, source, url]) => (
            <article key={url} className="flex flex-col overflow-hidden rounded-xl shadow-lg">
              <img src={`/bg/${img}.webp`} alt="" loading="lazy" className="h-44 w-full object-cover" />
              <div className="flex flex-1 flex-col p-5">
                <span className="text-xs text-neutral-500">{date}</span>
                <h3 className="mt-1 text-lg font-bold">{title}</h3>
                <p className="mt-2 flex-1 leading-7 text-neutral-600">{text}</p>
                <a href={url} target="_blank" rel="noreferrer" className="mt-4 font-semibold underline">Read on {source}</a>
              </div>
            </article>
          ))}
        </div>
      </section>
      <section><Title>Media enquiries</Title>
        <p className="mt-3 leading-7 text-neutral-600">There is no news coverage to list yet. For media questions, email tarunsaxena923@gmail.com or call 9259174957.</p>
      </section>
    </div>
  );
}

function Privacy() {
  return (
    <div className={`${wrap} space-y-10 py-14`}>
      <h1 className="text-4xl font-bold">Privacy and terms</h1>
      <section><Title>What we store</Title>
        <p className="mt-3 leading-7 text-neutral-600">Your name, email, phone number and a hashed password; ride pickup and drop details; payment status and references; reviews, chats and complaints. Drivers' documents, vehicle details, attendance photos and location are also stored.</p>
      </section>
      <section><Title>How it is used</Title>
        <p className="mt-3 leading-7 text-neutral-600">The information is used to run rides, verify drivers, handle payments and resolve complaints. We use OpenStreetMap for maps and address search, OSRM for routes and Razorpay for online payments.</p>
      </section>
      <section><Title>Terms of use</Title>
        <p className="mt-3 leading-7 text-neutral-600">Fares are shown before you book. You can cancel a ride before it starts, and refunds for online payments are made to the original payment method. To ask for your data to be corrected or removed, contact us by email or phone.</p>
      </section>
    </div>
  );
}

function Contact() {
  const { state } = useLocation();
  const submit = async (e) => {
    e.preventDefault();
    const form = e.target;
    try {
      toast((await api("/contact", { method: "POST", body: Object.fromEntries(new FormData(form)) })).message);
      form.reset();
    } catch (err) { toast(err.message, false); }
  };
  return (
    <div className={`${wrap} grid gap-12 py-14 md:grid-cols-[2fr_1fr]`}>
      <form onSubmit={submit} className="space-y-4">
        <h1 className="text-3xl font-bold">You can find us here</h1>
        <p className="text-neutral-600">Questions about a ride, a booking or a driver application? Send us a message and include your ride number if you have one.</p>
        <label className="block">Name<input className={field} name="name" maxLength="100" required /></label>
        <label className="block">Email<input className={field} type="email" name="email" required /></label>
        <label className="block">Mobile Number<input className={field} name="phone" pattern="\+?\d{10,13}" title="10-13 digits" required /></label>
        <label className="block">You are a<select className={field} name="kind" defaultValue={state?.as || "Customer"}><option>Customer</option><option>Driver</option><option>Other</option></select></label>
        <label className="block">Comment<textarea className={field} name="comment" rows="4" maxLength="1000" required /></label>
        <button className={`${yellow} w-full`}>Submit</button>
      </form>
      <address className="not-italic text-neutral-600 md:pt-16">
        <b className="text-neutral-900">Location</b><p>Agra, Uttar Pradesh</p>
        <b className="mt-4 block text-neutral-900">Phone</b><a className="underline" href="tel:+919259174957">+91 92591 74957</a>
        <b className="mt-4 block text-neutral-900">Email</b><a className="underline" href="mailto:tarunsaxena923@gmail.com">tarunsaxena923@gmail.com</a>
      </address>
    </div>
  );
}

const PAGES = { "/": Home, "/about": About, "/safety": Safety, "/careers": Careers, "/blog": Blog, "/press": Press, "/contact": Contact, "/privacy": Privacy };

export default function Landing() {
  const { pathname } = useLocation();
  const Page = PAGES[pathname] || Home;
  return <Page />;
}
