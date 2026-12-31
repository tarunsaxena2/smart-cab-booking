import { lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
const AdminDocuments = lazy(() => import("./pages/AdminDocuments"));
const AuthPage = lazy(() => import("./pages/AuthPage"));
const BookRide = lazy(() => import("./pages/BookRide"));
const CustomerDashboard = lazy(() => import("./pages/CustomerDashboard"));
const DriverDashboard = lazy(() => import("./pages/DriverDashboard"));
const DriverDocuments = lazy(() => import("./pages/DriverDocuments"));
const Landing = lazy(() => import("./pages/Landing"));
const Pay = lazy(() => import("./pages/Pay"));
const Track = lazy(() => import("./pages/Track"));
const Announce = lazy(() => import("./pages/Announce"));
const Attendance = lazy(() => import("./pages/Attendance"));
const Complaints = lazy(() => import("./pages/Complaints"));
const Password = lazy(() => import("./pages/Password"));
const Staff = lazy(() => import("./pages/Staff"));
const Payments = lazy(() => import("./pages/Payments"));
const Profile = lazy(() => import("./pages/Profile"));
import "./index.css";

const guard = (role, page) => <ProtectedRoute role={role}>{page}</ProtectedRoute>;

createRoot(document.getElementById("root")).render(
  <AuthProvider>
    <BrowserRouter>
      <Suspense fallback={<p className="p-6">Loading...</p>}>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/login" element={<AuthPage />} />
          <Route path="/signup" element={<AuthPage signup />} />
          <Route path="/customer" element={guard("customer", <CustomerDashboard />)} />
          <Route path="/customer/book" element={guard("customer", <BookRide />)} />
          <Route path="/track/:token" element={<Track />} />
          <Route path="/forgot-password" element={<Password />} />
          <Route path="/reset-password" element={<Password reset />} />
          <Route path="/payments" element={guard(undefined, <Payments />)} />
          <Route path="/complaints" element={guard(undefined, <Complaints />)} />
          <Route path="/driver/documents" element={guard("driver", <DriverDocuments />)} />
          <Route path="/driver/attendance" element={guard("driver", <Attendance />)} />
          <Route path="/admin/documents" element={guard("admin", <AdminDocuments />)} />
          <Route path="/admin/attendance" element={guard("admin", <Attendance />)} />
          <Route path="/admin/staff" element={guard("admin", <Staff />)} />
          <Route path="/admin/announce" element={guard("admin", <Announce />)} />
          {["/", "/about", "/safety", "/careers", "/blog", "/press", "/contact", "/privacy"].map((p) => <Route key={p} path={p} element={<Landing />} />)}
          <Route path="/customer/pay/:id" element={guard("customer", <Pay />)} />
          <Route path="/driver" element={guard("driver", <DriverDashboard />)} />
          <Route path="/admin" element={guard("admin", <AdminDashboard />)} />
          <Route path="/profile" element={guard(undefined, <Profile />)} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
      </Suspense>
    </BrowserRouter>
  </AuthProvider>
);