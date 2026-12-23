const STEPS = ["Pending", "Accepted", "Ongoing", "Completed"];
export default function Stepper({ status }) {
  const now = STEPS.indexOf(status);
  return (
    <ol className="my-3 flex gap-1 text-center text-xs">
      {STEPS.map((s, i) => (
        <li key={s} aria-current={i === now ? "step" : undefined} className={`flex-1 border-t-4 pt-1 ${i <= now ? "border-teal font-bold" : "border-slate-300 text-slate-600 dark:text-slate-300"}`}>{s}</li>
      ))}
    </ol>
  );
}
