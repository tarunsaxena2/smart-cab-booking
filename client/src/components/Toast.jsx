import { useEffect, useState } from "react";
export const toast = (text, ok = true) => window.dispatchEvent(new CustomEvent("toast", { detail: { text, ok } }));
export default function Toaster() {
  const [t, setT] = useState(null);
  useEffect(() => {
    let timer;
    const show = (e) => { setT(e.detail); clearTimeout(timer); timer = setTimeout(() => setT(null), 3000); };
    window.addEventListener("toast", show);
    return () => window.removeEventListener("toast", show);
  }, []);
  return t && <div role="status" className={`fixed bottom-4 right-4 z-[2000] rounded-xl px-4 py-3 text-white ${t.ok ? "bg-teal" : "bg-red-600"}`}>{t.text}</div>;
}
