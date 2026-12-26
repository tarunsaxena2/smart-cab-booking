const FLOWS = {
  customer: [["📍", "Book", "Pickup, drop, cab"], ["🚖", "Driver accept", "Gaadi aur OTP milta hai"], ["🔐", "OTP do", "Ride start"], ["💳", "Pay", "Cash ya online"], ["⭐", "Review", "Rating aur receipt"]],
  driver: [["🪪", "Verify", "License aur RC"], ["🟢", "Online", "Location allow"], ["✅", "Accept", "Paas wali ride"], ["🔐", "OTP se start", "Customer se OTP"], ["🏁", "Complete", "Kamai judti hai"]],
  admin: [["👥", "Accounts", "Admin, driver banao"], ["🪪", "Verify", "Documents approve"], ["📊", "Monitor", "Rides, payments, SOS"], ["🛠️", "Complaints", "Assign aur close"], ["📢", "Announce", "Notice bhejo"]],
};

export default function WorkFlow({ role }) {
  return (
    <ol aria-label="Work flow" className="card mb-4 grid gap-3 sm:grid-cols-5">
      {FLOWS[role]?.map(([icon, title, text], i) => (
        <li key={title} className="flex items-center gap-3 sm:flex-col sm:text-center">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-gradient-to-br from-violet to-teal text-xl shadow-lg">{icon}</span>
          <span><b className="block text-sm">{i + 1}. {title}</b><span className="text-xs opacity-70">{text}</span></span>
        </li>
      ))}
    </ol>
  );
}
