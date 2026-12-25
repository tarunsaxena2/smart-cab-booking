import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, download } from "../api/api";
import { toast } from "../components/Toast";

const loadCheckout = () => new Promise((resolve, reject) => {
  if (window.Razorpay) return resolve();
  const s = document.createElement("script");
  s.src = "https://checkout.razorpay.com/v1/checkout.js";
  s.onload = resolve;
  s.onerror = () => { s.remove(); reject(new Error("Razorpay load nahi hua")); };
  document.body.appendChild(s);
});

export default function Pay() {
  const { id } = useParams();
  const [ride, setRide] = useState(null);
  const [payment, setPayment] = useState(null);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = () => Promise.all([api(`/bookings/${id}`), api(`/payments/${id}`)])
    .then(([b, p]) => { setRide(b.booking); setPayment(p.payments[0] || null); })
    .catch((e) => setResult({ ok: false, text: e.message }));
  useEffect(() => { load(); }, [id]);

  const cash = async () => {
    try { toast((await api("/payments/cash", { method: "POST", body: { bookingId: +id } })).message); load(); }
    catch (e) { toast(e.message, false); }
  };
  const online = async () => {
    setBusy(true); setResult(null);
    try {
      const order = await api("/payments/order", { method: "POST", body: { bookingId: +id } });
      await loadCheckout();
      const checkout = new window.Razorpay({
        key: order.key, order_id: order.orderId, amount: order.amount, currency: "INR", name: "Smart Cab",
        handler: async (r) => {
          try {
            await api("/payments/verify", { method: "POST", body: { orderId: r.razorpay_order_id, paymentId: r.razorpay_payment_id, signature: r.razorpay_signature } });
            setResult({ ok: true, text: "Payment successful ✅" });
            load();
          } catch (e) { setResult({ ok: false, text: e.message }); }
          setBusy(false);
        },
        modal: { ondismiss: () => setBusy(false) },
      });
      checkout.on("payment.failed", () => setResult({ ok: false, text: "Payment fail ho gaya ❌" }));
      checkout.open();
    } catch (e) {
      setResult({ ok: false, text: e.message });
      setBusy(false);
    }
  };

  if (!ride) return <div className="card">{result?.text || "Loading..."}</div>;
  const paid = payment?.payment_status === "Success";
  return (
    <div className="card mx-auto max-w-md space-y-2">
      <h1 className="text-2xl font-bold">{paid ? "Receipt" : "Checkout"}</h1>
      <p>Ride #{ride.id} • {ride.cab_type}</p>
      <p>{ride.pickup_location} → {ride.drop_location}</p>
      <p>{ride.distance_km} km • <b className="text-xl">₹{ride.estimated_fare}</b></p>
      {payment && <p>{payment.payment_method} • {payment.payment_status}<br /><span className="break-all text-xs">{payment.transaction_id}</span></p>}
      {result && <p role="alert" className={result.ok ? "font-bold text-teal" : "font-bold text-red-500"}>{result.text}</p>}
      {!paid && ride.booking_status !== "Cancelled" && (
        <div className="flex flex-wrap gap-2">
          <button className="btn" disabled={busy} onClick={online}>Online pay (test)</button>
          <button className="rounded-full border px-5 py-2" disabled={busy} onClick={cash}>Cash</button>
        </div>
      )}
      {ride.booking_status === "Completed" && <button className="btn" onClick={() => download(`/rides/${id}/receipt`, `receipt-${id}.pdf`).catch((e) => toast(e.message, false))}>⬇ PDF receipt</button>}
      <Link className="block underline" to="/customer">Dashboard</Link>
    </div>
  );
}
