import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({ role, children }) {
  const { user, loading, error } = useAuth();
  if (loading) return <p>Loading...</p>;
  if (!user) return <Navigate to="/login" replace state={{ error }} />;
  if (role && user.role !== role) return <Navigate to={`/${user.role}`} replace />;
  return children;
}
