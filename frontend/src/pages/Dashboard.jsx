import React, { useEffect, useState } from "react";
import api from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Bus, Users, CheckCircle2, Clock, MapPin, IdCard, ShieldCheck, Activity } from "lucide-react";
import BusMap from "@/components/BusMap";
import { Badge } from "@/components/ui/badge";

const StatCard = ({ icon: Icon, label, value, color, tid }) => (
  <Card data-testid={tid} className="rounded-2xl border-slate-200 shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] transition">
    <CardContent className="p-5">
      <div className="flex items-start justify-between">
        <div>
          <div className="text-xs uppercase tracking-[0.18em] text-slate-500 font-bold">{label}</div>
          <div className="font-heading text-3xl font-extrabold mt-2">{value ?? "—"}</div>
        </div>
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${color}`}><Icon size={20} /></div>
      </div>
    </CardContent>
  </Card>
);

const statusColors = {
  moving: "bg-vayu-moving text-white",
  slowing: "bg-vayu-slowing text-white",
  stopped: "bg-vayu-stopped text-white",
};

export default function Dashboard() {
  const [stats, setStats] = useState({});
  const [buses, setBuses] = useState([]);
  const [routes, setRoutes] = useState([]);

  useEffect(() => {
    const load = async () => {
      const [s, b, r] = await Promise.all([
        api.get("/stats/dashboard"), api.get("/buses"), api.get("/routes"),
      ]);
      setStats(s.data); setBuses(b.data); setRoutes(r.data);
    };
    load();
    const i = setInterval(load, 4000);
    return () => clearInterval(i);
  }, []);

  return (
    <div className="space-y-6" data-testid="dashboard">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-heading text-3xl md:text-4xl font-extrabold tracking-tight">Operations Dashboard</h1>
          <p className="text-muted-foreground">Real-time fleet, students, and pickup status.</p>
        </div>
        <Badge variant="outline" className="rounded-full px-3 py-1 border-vayu-moving text-vayu-moving">
          <Activity size={14} className="mr-1" /> Live • Updated every 4s
        </Badge>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard tid="stat-total-buses" icon={Bus} label="Total Buses" value={stats.total_buses} color="bg-sky-100 text-vayu-sky" />
        <StatCard tid="stat-active-buses" icon={Activity} label="Active Buses" value={stats.active_buses} color="bg-emerald-100 text-vayu-moving" />
        <StatCard tid="stat-total-students" icon={Users} label="Total Students" value={stats.total_students} color="bg-amber-100 text-amber-600" />
        <StatCard tid="stat-picked" icon={CheckCircle2} label="Picked Up" value={stats.students_picked} color="bg-emerald-100 text-emerald-600" />
        <StatCard tid="stat-pending" icon={Clock} label="Yet to Pick" value={stats.students_pending} color="bg-orange-100 text-vayu-slowing" />
        <StatCard tid="stat-dropped" icon={MapPin} label="Dropped" value={stats.students_dropped} color="bg-violet-100 text-violet-600" />
        <StatCard tid="stat-drivers" icon={IdCard} label="Drivers" value={stats.total_drivers} color="bg-blue-100 text-blue-600" />
        <StatCard tid="stat-attenders" icon={ShieldCheck} label="Attenders" value={stats.total_attenders} color="bg-pink-100 text-pink-600" />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 rounded-2xl border-slate-200">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="font-heading">Live Fleet Map</CardTitle>
            <div className="flex items-center gap-3 text-xs">
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-vayu-moving" /> Moving</span>
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-vayu-slowing" /> Slowing</span>
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-vayu-stopped" /> Stopped</span>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-[480px]"><BusMap buses={buses} routes={routes} /></div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-slate-200">
          <CardHeader><CardTitle className="font-heading">Fleet Status</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {buses.map((b) => {
              const route = routes.find((r) => r.id === b.route_id);
              const stop = route?.stops?.[b.current_stop_index];
              return (
                <div key={b.id} data-testid={`bus-status-${b.bus_number}`}
                  className="p-3 rounded-xl border hover:border-vayu-sky transition">
                  <div className="flex items-center justify-between">
                    <div className="font-semibold">{b.bus_number}</div>
                    <span className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full ${statusColors[b.status] || "bg-slate-200"}`}>
                      {b.status}
                    </span>
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {route?.name || "No route"} • {stop?.name || "—"} • {Math.round(b.speed || 0)} km/h
                    {b.eta_minutes != null && <> • ETA <b>{b.eta_minutes}m</b></>}
                  </div>
                </div>
              );
            })}
            {!buses.length && <p className="text-sm text-muted-foreground">No buses configured.</p>}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
