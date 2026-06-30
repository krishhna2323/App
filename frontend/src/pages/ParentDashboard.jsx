import React, { useEffect, useState } from "react";
import api from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import BusMap from "@/components/BusMap";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Bus as BusIcon, Clock, MapPin, Phone } from "lucide-react";

export default function ParentDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [err, setErr] = useState(null);

  useEffect(() => {
    const load = async () => {
      try { const r = await api.get("/parent/me"); setData(r.data); }
      catch (e) { setErr(e.response?.data?.detail || "Failed to load"); }
    };
    load();
    const i = setInterval(load, 4000);
    return () => clearInterval(i);
  }, []);

  if (err) return <div className="p-6 text-red-600" data-testid="parent-error">{err}</div>;
  if (!data) return <div className="p-6 text-muted-foreground">Loading…</div>;

  const { student, bus, route } = data;
  const stop = route?.stops?.[bus?.current_stop_index];
  const nextStop = route?.stops?.[bus?.current_stop_index + (bus?.direction || 1)];

  return (
    <div className="space-y-5" data-testid="parent-dashboard">
      <div>
        <h1 className="font-heading text-3xl font-extrabold tracking-tight">Hello, {user?.name}</h1>
        <p className="text-muted-foreground">Live tracking for {student.name}</p>
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2 rounded-2xl border-slate-200">
          <CardHeader><CardTitle className="font-heading">Bus Location</CardTitle></CardHeader>
          <CardContent>
            <div className="h-[480px]"><BusMap buses={bus ? [bus] : []} routes={route ? [route] : []} focusBusId={bus?.id} /></div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card className="rounded-2xl border-slate-200">
            <CardHeader><CardTitle className="font-heading text-base">My Child</CardTitle></CardHeader>
            <CardContent>
              <div className="flex items-center gap-3">
                {student.photo_url ? <img src={student.photo_url} alt="" className="w-14 h-14 rounded-2xl object-cover" /> :
                  <div className="w-14 h-14 rounded-2xl bg-vayu-sun text-slate-900 font-bold flex items-center justify-center">{student.name[0]}</div>}
                <div>
                  <div className="font-bold text-lg">{student.name}</div>
                  <div className="text-xs text-muted-foreground">Class {student.student_class}-{student.section}</div>
                </div>
              </div>
              <div className="mt-3 text-sm space-y-1">
                <div className="text-xs uppercase tracking-wider text-muted-foreground">Status</div>
                <div className="font-semibold">{student.pickup_status}</div>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-2xl border-slate-200">
            <CardHeader><CardTitle className="font-heading text-base">Bus {bus?.bus_number}</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Status</span>
                <span className={`px-2 py-0.5 rounded-full text-white text-xs ${
                  bus?.status === "moving" ? "bg-vayu-moving" :
                  bus?.status === "slowing" ? "bg-vayu-slowing" : "bg-vayu-stopped"}`}>{bus?.status}</span>
              </div>
              <div className="flex justify-between text-sm"><span className="text-muted-foreground flex items-center gap-1"><MapPin size={14}/> Near</span><span className="font-semibold">{stop?.name || "—"}</span></div>
              <div className="flex justify-between text-sm"><span className="text-muted-foreground flex items-center gap-1"><BusIcon size={14}/> Next stop</span><span className="font-semibold">{nextStop?.name || "—"}</span></div>
              <div className="flex justify-between text-sm bg-sky-50 -mx-2 px-3 py-2 rounded-xl"><span className="text-vayu-sky font-bold flex items-center gap-1"><Clock size={14}/> ETA to next stop</span><span data-testid="parent-eta" className="font-extrabold text-vayu-sky">{bus?.eta_minutes != null ? `${bus.eta_minutes} min` : "—"}</span></div>
              <div className="flex justify-between text-sm"><span className="text-muted-foreground flex items-center gap-1"><Phone size={14}/> Parent contact</span><span className="font-semibold text-xs">{student.parent_contact}</span></div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
