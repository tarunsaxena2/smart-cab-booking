import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";
import Accounts from "./pages/Accounts";
import AdminDashboard from "./pages/AdminDashboard";
import AuthPage from "./pages/AuthPage";
import BookRide from "./pages/BookRide";
import CustomerDashboard from "./pages/CustomerDashboard";
import DriverDashboard from "./pages/DriverDashboard";
import Landing from "./pages/Landing";
import Pay from "./pages/Pay";
import Track from "./pages/Track";
import Announce from "./pages/Announce";
import Attendance from "./pages/Attendance";
import Complaints from "./pages/Complaints";
import Password from "./pages/Password";
import Staff from "./pages/Staff";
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
          <Route path="/track/:token" element={<Track />} />
          <Route path="/forgot-password" element={<Password />} />
          <Route path="/reset-password" element={<Password reset />} />
          <Route path="/complaints" element={guard(undefined, <Complaints />)} />
          <Route path="/driver/attendance" element={guard("driver", <Attendance />)} />
          <Route path="/admin/attendance" element={guard("admin", <Attendance />)} />
          <Route path="/admin/staff" element={guard("admin", <Staff />)} />
          <Route path="/admin/announce" element={guard("admin", <Announce />)} />
          <Route path="/admin/accounts" element={guard("admin", <Accounts />)} />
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
