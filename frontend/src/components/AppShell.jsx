import React from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { LayoutDashboard, MapPin, Users, IdCard, ShieldCheck, Bus, Route, FileBarChart2, LogOut, Bus as BusIcon, Settings as SettingsIcon, Home, UserCog, Megaphone, CalendarDays, ClipboardCheck, GraduationCap, MessageSquare, Sun, Moon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/contexts/ThemeContext";

const adminNav = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, tid: "nav-dashboard" },
  { to: "/map", label: "Live Map", icon: MapPin, tid: "nav-map" },
  { to: "/students", label: "Students", icon: Users, tid: "nav-students" },
  { to: "/attendance", label: "Attendance", icon: ClipboardCheck, tid: "nav-attendance" },
  { to: "/teachers", label: "Teachers", icon: GraduationCap, tid: "nav-teachers" },
  { to: "/drivers", label: "Drivers", icon: IdCard, tid: "nav-drivers" },
  { to: "/attenders", label: "Attenders", icon: ShieldCheck, tid: "nav-attenders" },
  { to: "/buses", label: "Buses", icon: Bus, tid: "nav-buses" },
  { to: "/routes", label: "Routes", icon: Route, tid: "nav-routes" },
  { to: "/notices", label: "Notices", icon: Megaphone, tid: "nav-notices" },
  { to: "/events", label: "Events", icon: CalendarDays, tid: "nav-events" },
  { to: "/messages", label: "Messages", icon: MessageSquare, tid: "nav-messages" },
  { to: "/users", label: "Users", icon: UserCog, tid: "nav-users" },
  { to: "/reports", label: "Reports", icon: FileBarChart2, tid: "nav-reports" },
  { to: "/settings", label: "Settings", icon: SettingsIcon, tid: "nav-settings" },
];

export default function AppShell() {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();
  const isAdmin = user?.role === "admin";
  const nav = isAdmin ? adminNav
    : user?.role === "driver" ? [{ to: "/driver", label: "Driver Console", icon: BusIcon, tid: "nav-driver" }, { to: "/map", label: "Live Map", icon: MapPin, tid: "nav-map" }, { to: "/settings", label: "Settings", icon: SettingsIcon, tid: "nav-settings" }]
    : user?.role === "attender" ? [{ to: "/attender", label: "Attender Console", icon: ShieldCheck, tid: "nav-attender" }, { to: "/attendance", label: "Attendance", icon: ClipboardCheck, tid: "nav-attendance" }, { to: "/notices", label: "Notices", icon: Megaphone, tid: "nav-notices" }, { to: "/events", label: "Events", icon: CalendarDays, tid: "nav-events" }, { to: "/messages", label: "Messages", icon: MessageSquare, tid: "nav-messages" }, { to: "/map", label: "Live Map", icon: MapPin, tid: "nav-map" }, { to: "/settings", label: "Settings", icon: SettingsIcon, tid: "nav-settings" }]
    : [{ to: "/parent", label: "My Child", icon: Home, tid: "nav-parent" }, { to: "/notices", label: "Notices", icon: Megaphone, tid: "nav-notices" }, { to: "/events", label: "Events", icon: CalendarDays, tid: "nav-events" }, { to: "/messages", label: "Messages", icon: MessageSquare, tid: "nav-messages" }, { to: "/settings", label: "Settings", icon: SettingsIcon, tid: "nav-settings" }];

  return (
    <div className="min-h-screen flex bg-background">
      <aside className="w-64 hidden md:flex flex-col border-r bg-card" data-testid="sidebar">
        <div className="px-6 py-6 border-b">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-vayu-sky flex items-center justify-center text-white">
              <BusIcon size={20} />
            </div>
            <div>
              <div className="font-heading font-extrabold text-xl tracking-tight">Vayu</div>
              <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Smart Bus Tracking</div>
            </div>
          </div>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-1">
          {nav.map((it) => (
            <NavLink
              key={it.to} to={it.to} data-testid={it.tid}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  isActive ? "bg-vayu-sky text-white shadow-sm" : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`
              }
            >
              <it.icon size={18} /> {it.label}
            </NavLink>
          ))}
        </nav>
        <div className="px-4 py-4 border-t">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-full bg-vayu-sun flex items-center justify-center text-slate-900 font-bold">
              {user?.name?.[0]?.toUpperCase() || "U"}
            </div>
            <div className="min-w-0">
              <div className="font-semibold text-sm truncate" data-testid="current-user-name">{user?.name}</div>
              <div className="text-xs text-muted-foreground uppercase tracking-wider">{user?.role}</div>
            </div>
          </div>
          <Button data-testid="logout-btn" variant="outline" className="w-full" onClick={async () => { await logout(); navigate("/login"); }}>
            <LogOut size={16} className="mr-2" /> Sign out
          </Button>
          <Button data-testid="theme-toggle" variant="ghost" size="sm" className="w-full mt-2" onClick={toggle}>
            {theme === "dark" ? <><Sun size={14} className="mr-2" /> Light mode</> : <><Moon size={14} className="mr-2" /> Dark mode</>}
          </Button>
        </div>
      </aside>

      <main className="flex-1 min-w-0">
        <header className="md:hidden sticky top-0 z-10 bg-card border-b px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-vayu-sky flex items-center justify-center text-white"><BusIcon size={16} /></div>
            <span className="font-heading font-extrabold">Vayu</span>
          </div>
          <Button size="sm" variant="outline" onClick={async () => { await logout(); navigate("/login"); }} data-testid="logout-mobile">Sign out</Button>
        </header>
        <div className="px-4 md:px-8 py-6">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
