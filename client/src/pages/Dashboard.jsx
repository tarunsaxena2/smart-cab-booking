import { useAuth } from "../context/AuthContext";

export default function Dashboard({ title }) {
  const { user } = useAuth();
  return (
    <section className="card">
      <h1 className="mb-3 text-2xl font-bold">{title}</h1>
      <p>{user.email}{user.phone && ` • ${user.phone}`}</p>
      <p className="mt-3 opacity-70">Is page ke features Week 3 me banenge.</p>
    </section>
  );
}
