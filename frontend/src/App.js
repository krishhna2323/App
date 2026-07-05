import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { Toaster } from "@/components/ui/sonner";
import Login from "@/pages/Login";
import AppShell from "@/components/AppShell";
import Dashboard from "@/pages/Dashboard";
import LiveMap from "@/pages/LiveMap";
import Students from "@/pages/Students";
import Drivers from "@/pages/Drivers";
import Attenders from "@/pages/Attenders";
import Buses from "@/pages/Buses";
import RoutesPage from "@/pages/RoutesPage";
import Reports from "@/pages/Reports";
import DriverDashboard from "@/pages/DriverDashboard";
import AttenderDashboard from "@/pages/AttenderDashboard";
import ParentDashboard from "@/pages/ParentDashboard";
import Settings from "@/pages/Settings";
import Users from "@/pages/Users";
import Notices from "@/pages/Notices";
import Events from "@/pages/Events";
import Attendance from "@/pages/Attendance";
import Teachers from "@/pages/Teachers";
import Messages from "@/pages/Messages";
import AlertWatcher from "@/components/AlertWatcher";

function Protected({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="h-screen flex items-center justify-center text-slate-500" data-testid="auth-loading">Loading…</div>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function RoleHome() {
  const { user } = useAuth();
  if (!user) return null;
  if (user.role === "driver") return <Navigate to="/driver" replace />;
  if (user.role === "attender") return <Navigate to="/attender" replace />;
  if (user.role === "parent") return <Navigate to="/parent" replace />;
  return <Navigate to="/dashboard" replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <ThemeProvider>
      <BrowserRouter>
        <Toaster position="top-right" richColors closeButton />
        <AlertWatcher />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<Protected><RoleHome /></Protected>} />
          <Route element={<Protected><AppShell /></Protected>}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/map" element={<LiveMap />} />
            <Route path="/students" element={<Students />} />
            <Route path="/drivers" element={<Drivers />} />
            <Route path="/attenders" element={<Attenders />} />
            <Route path="/buses" element={<Buses />} />
            <Route path="/routes" element={<RoutesPage />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/driver" element={<DriverDashboard />} />
            <Route path="/attender" element={<AttenderDashboard />} />
            <Route path="/parent" element={<ParentDashboard />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/users" element={<Users />} />
            <Route path="/notices" element={<Notices />} />
            <Route path="/events" element={<Events />} />
            <Route path="/attendance" element={<Attendance />} />
            <Route path="/teachers" element={<Teachers />} />
            <Route path="/messages" element={<Messages />} />
          </Route>
        </Routes>
      </BrowserRouter>
      </ThemeProvider>
    </AuthProvider>
  );
}
