import { useEffect, useRef, useState } from "react";
import { api } from "../api/api";
import { toast } from "./Toast";

export default function ReviewPopup({ ride, onDone }) {
  const box = useRef(null);
  const [stars, setStars] = useState(5);
  useEffect(() => { box.current.showModal(); }, []);
  const submit = async (e) => {
    e.preventDefault();
    try {
      await api("/reviews", { method: "POST", body: { bookingId: ride.id, driverId: ride.driver_id, rating: stars, comment: new FormData(e.target).get("comment") } });
      toast("Review ke liye shukriya");
      onDone();
    } catch (err) { toast(err.message, false); }
  };
  return (
    <dialog ref={box} onCancel={onDone} className="m-auto w-80 rounded-2xl bg-white p-5 text-slate-900">
      <form onSubmit={submit} className="space-y-3">
        <h2 className="font-bold">Ride #{ride.id} kaisi thi?</h2>
        <div className="text-3xl">
          {[1, 2, 3, 4, 5].map((n) => (
            <button type="button" key={n} aria-label={`${n} star`} aria-pressed={stars === n} onClick={() => setStars(n)} className={n <= stars ? "text-amber-500" : "text-slate-300"}>★</button>
          ))}
        </div>
        <textarea name="comment" aria-label="Comment" placeholder="Comment" className="w-full rounded-xl border p-2" />
        <button className="btn mr-3">Submit</button>
        <button type="button" onClick={onDone}>Baad me</button>
      </form>
    </dialog>
  );
}
