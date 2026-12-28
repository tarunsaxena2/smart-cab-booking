import { useState } from "react";

export default function PasswordInput(props) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input {...props} type={show ? "text" : "password"} className="input pr-12" />
      <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Password chhupao" : "Password dekho"} aria-pressed={show}
        className="absolute inset-y-0 right-3 text-xl">{show ? "🙈" : "👁️"}</button>
    </div>
  );
}
