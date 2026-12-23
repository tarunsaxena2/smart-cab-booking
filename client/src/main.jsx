import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminDashboard from "./pages/AdminDashboard";
import AuthPage from "./pages/AuthPage";
import BookRide from "./pages/BookRide";
import CustomerDashboard from "./pages/CustomerDashboard";
import DriverDashboard from "./pages/DriverDashboard";
import Landing from "./pages/Landing";
import Pay from "./pages/Pay";
import Profile from "./pages/Profile";
import "./index.css";

const guard = (role, page) => <ProtectedRoute role={role}>{page}</ProtectedRoute>;

createRoot(document.getElementById("root")).render(
  <AuthProvider>
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/login" element={<AuthPage />} />
          <Route path="/signup" element={<AuthPage signup />} />
          <Route path="/customer" element={guard("customer", <CustomerDashboard />)} />
          <Route path="/customer/book" element={guard("customer", <BookRide />)} />
          <Route path="/" element={<Landing />} />
          <Route path="/customer/pay/:id" element={guard("customer", <Pay />)} />
          <Route path="/driver" element={guard("driver", <DriverDashboard />)} />
          <Route path="/admin" element={guard("admin", <AdminDashboard />)} />
          <Route path="/profile" element={guard(undefined, <Profile />)} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </AuthProvider>
);
