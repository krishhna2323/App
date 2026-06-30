import React, { useState } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Bus, ShieldCheck, IdCard, Home } from "lucide-react";
import { toast } from "sonner";

// Demo/seed account credentials shown publicly for one-click trial logins.
// These are NOT secrets — they are public sample accounts seeded on startup
// (see `seed_demo_data` in backend/server.py). Real deployments should remove
// this block or replace it with a single hidden trial button.
const QUICK = [
  { label: "Admin", icon: ShieldCheck, email: "admin@vayu.com", password: "admin123" },
  { label: "Driver", icon: Bus, email: "driver1@vayu.com", password: "driver123" },
  { label: "Attender", icon: IdCard, email: "attender1@vayu.com", password: "attender123" },
  { label: "Parent", icon: Home, email: "parent1@vayu.com", password: "parent123" },
];

export default function Login() {
  const { login, user } = useAuth();
  const [email, setEmail] = useState("admin@vayu.com");
  const [password, setPassword] = useState("admin123");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  if (user) return <Navigate to="/" replace />;

  const submit = async (e) => {
    e?.preventDefault();
    setBusy(true);
    try {
      const u = await login(email, password);
      toast.success(`Welcome, ${u.name}`);
      if (u.role === "driver") navigate("/driver");
      else if (u.role === "attender") navigate("/attender");
      else if (u.role === "parent") navigate("/parent");
      else navigate("/dashboard");
    } catch (err) {
      toast.error(err.response?.data?.detail || "Login failed");
    } finally { setBusy(false); }
  };

  return (
    <div className="min-h-screen grid md:grid-cols-2">
      {/* Left visual */}
      <div className="relative hidden md:flex items-end p-12 bg-gradient-to-br from-sky-500 to-sky-700 text-white overflow-hidden">
        <div className="absolute inset-0 bg-grid-pattern opacity-20" />
        <img
          src="https://images.unsplash.com/photo-1527058918112-6e17a8213943?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2ODh8MHwxfHNlYXJjaHwyfHx5ZWxsb3clMjBzY2hvb2wlMjBidXN8ZW58MHx8fHwxNzgyNzgyMDkzfDA&ixlib=rb-4.1.0&q=85"
          alt="school bus" className="absolute inset-0 w-full h-full object-cover opacity-30 mix-blend-overlay"
        />
        <div className="relative z-10 max-w-md">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center">
              <Bus size={26} />
            </div>
            <span className="font-heading font-extrabold text-3xl tracking-tight">Vayu</span>
          </div>
          <h1 className="font-heading text-4xl lg:text-5xl font-extrabold leading-tight mb-4">
            Smart, Safe & Real-Time<br/>School Bus Tracking.
          </h1>
          <p className="text-white/85 text-lg leading-relaxed">
            Live GPS, intelligent stop alerts, and effortless transport management — all in one beautiful console.
          </p>
        </div>
      </div>

      {/* Right form */}
      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <div className="md:hidden flex items-center gap-2 mb-6">
            <div className="w-10 h-10 rounded-xl bg-vayu-sky flex items-center justify-center text-white"><Bus size={20} /></div>
            <span className="font-heading font-extrabold text-2xl">Vayu</span>
          </div>
          <h2 className="font-heading text-3xl font-bold mb-1">Sign in to your console</h2>
          <p className="text-muted-foreground mb-8">Track buses, manage students, drive smarter routes.</p>

          <form onSubmit={submit} className="space-y-4">
            <div>
              <Label htmlFor="email">Email</Label>
              <Input id="email" data-testid="login-email" type="email" value={email}
                onChange={(e) => setEmail(e.target.value)} className="h-11 mt-1" required />
            </div>
            <div>
              <Label htmlFor="password">Password</Label>
              <Input id="password" data-testid="login-password" type="password" value={password}
                onChange={(e) => setPassword(e.target.value)} className="h-11 mt-1" required />
            </div>
            <Button data-testid="login-submit" type="submit" disabled={busy}
              className="w-full h-11 bg-vayu-sky hover:bg-vayu-skyDark text-white font-semibold rounded-xl">
              {busy ? "Signing in…" : "Sign in"}
            </Button>
          </form>

          <div className="mt-8">
            <div className="text-xs uppercase tracking-[0.2em] text-slate-500 mb-3">Quick login</div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {QUICK.map((q) => (
                <button key={q.label} data-testid={`quick-${q.label.toLowerCase()}`}
                  onClick={() => { setEmail(q.email); setPassword(q.password); }}
                  className="border rounded-xl p-3 hover:border-vayu-sky hover:bg-sky-50 transition text-left">
                  <q.icon size={18} className="text-vayu-sky mb-1" />
                  <div className="font-semibold text-sm">{q.label}</div>
                  <div className="text-[10px] text-muted-foreground truncate">{q.email}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
