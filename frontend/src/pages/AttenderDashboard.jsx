import React, { useEffect, useState } from "react";
import api from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Phone, CheckCircle2, MapPin } from "lucide-react";
import { toast } from "sonner";

export default function AttenderDashboard() {
  const { user } = useAuth();
  const [students, setStudents] = useState([]);
  const [buses, setBuses] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [alertedIds, setAlertedIds] = useState(new Set());

  const load = async () => {
    const [s, b, r] = await Promise.all([api.get("/students"), api.get("/buses"), api.get("/routes")]);
    setStudents(s.data); setBuses(b.data); setRoutes(r.data);
  };
  useEffect(() => { load(); const i = setInterval(load, 5000); return () => clearInterval(i); }, []);

  useEffect(() => {
    const h = (e) => {
      const id = e.detail.student_id;
      setAlertedIds((s) => new Set([...s, id]));
      setTimeout(() => setAlertedIds((s) => { const c = new Set(s); c.delete(id); return c; }), 12000);
    };
    window.addEventListener("vayu-alert", h);
    return () => window.removeEventListener("vayu-alert", h);
  }, []);

  const setStatus = async (id, st) => {
    await api.post(`/students/${id}/status`, { status: st });
    toast.success(`Marked ${st}`); load();
  };
  const stopName = (id) => { for (const r of routes) { const s = r.stops.find((x) => x.id === id); if (s) return s.name; } return "—"; };

  return (
    <div className="space-y-5" data-testid="attender-dashboard">
      <div>
        <h1 className="font-heading text-3xl font-extrabold tracking-tight">Attender Console</h1>
        <p className="text-muted-foreground">Hello {user?.name}. Mark pickups & drops here.</p>
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {students.map((s) => {
          const bus = buses.find((b) => b.id === s.bus_id);
          const flash = alertedIds.has(s.id);
          return (
            <Card key={s.id} data-testid={`a-student-${s.id}`}
              className={`rounded-2xl border-slate-200 transition ${flash ? "animate-pulse-glow ring-2 ring-vayu-sky border-vayu-sky" : ""}`}>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  {s.photo_url ? <img src={s.photo_url} alt="" className="w-12 h-12 rounded-2xl object-cover" /> :
                    <div className="w-12 h-12 rounded-2xl bg-vayu-sun text-slate-900 font-bold flex items-center justify-center">{s.name[0]}</div>}
                  <div className="flex-1">
                    <div className="font-bold">{s.name}</div>
                    <div className="text-xs text-muted-foreground">Class {s.student_class}-{s.section} • Bus {bus?.bus_number}</div>
                  </div>
                  <span className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full ${
                    s.pickup_status === "picked" ? "bg-emerald-100 text-emerald-700" :
                    s.pickup_status === "dropped" ? "bg-violet-100 text-violet-700" :
                    "bg-slate-100 text-slate-700"}`}>{s.pickup_status}</span>
                </div>
                <div className="mt-3 text-sm space-y-1">
                  <div className="flex items-center gap-2"><MapPin size={14} className="text-vayu-sky" /> Pickup: {stopName(s.pickup_stop_id)}</div>
                  <div className="flex items-center gap-2"><MapPin size={14} className="text-vayu-slowing" /> Drop: {stopName(s.drop_stop_id)}</div>
                  {s.parent_contact && <div className="flex items-center gap-2 text-xs"><Phone size={12} /> {s.parent_contact}</div>}
                </div>
                <div className="flex gap-2 mt-3">
                  <Button size="sm" className="flex-1 bg-vayu-moving text-white" data-testid={`pick-${s.id}`} onClick={() => setStatus(s.id, "picked")}><CheckCircle2 size={14} className="mr-1" /> Picked</Button>
                  <Button size="sm" className="flex-1 bg-violet-600 text-white hover:bg-violet-700" data-testid={`drop-${s.id}`} onClick={() => setStatus(s.id, "dropped")}>Dropped</Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
