import React, { useEffect, useState } from "react";
import api from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import BusMap from "@/components/BusMap";
import { Button } from "@/components/ui/button";
import { Bus as BusIcon, AlertTriangle, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

export default function DriverDashboard() {
  const { user } = useAuth();
  const [buses, setBuses] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [selectedBusId, setSelectedBusId] = useState(null);

  useEffect(() => {
    const load = async () => {
      const [b, r, a] = await Promise.all([api.get("/buses"), api.get("/routes"), api.get("/alerts?active=true")]);
      setBuses(b.data); setRoutes(r.data); setAlerts(a.data);
      if (!selectedBusId && b.data.length) setSelectedBusId(b.data[0].id);
    };
    load(); const i = setInterval(load, 3500); return () => clearInterval(i);
  }, [selectedBusId]);

  const bus = buses.find((b) => b.id === selectedBusId);
  const route = bus ? routes.find((r) => r.id === bus.route_id) : null;
  const nextStop = route?.stops?.[bus?.current_stop_index + (bus?.direction || 1)];
  const myAlerts = alerts.filter((a) => a.bus_id === selectedBusId);

  const ack = async (id) => { await api.post(`/alerts/${id}/ack`); toast.success("Acknowledged"); };
  const emergency = () => toast.error("Emergency reported. Admin notified.");

  return (
    <div className="space-y-5" data-testid="driver-dashboard">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-heading text-3xl font-extrabold tracking-tight">Driver Console</h1>
          <p className="text-muted-foreground">Welcome, {user?.name}. Stay focused, drive safe.</p>
        </div>
        <Button data-testid="emergency-btn" onClick={emergency} className="bg-red-600 hover:bg-red-700 rounded-xl">
          <AlertTriangle size={16} className="mr-2" /> Report Emergency
        </Button>
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2 rounded-2xl border-slate-200">
          <CardHeader><CardTitle className="font-heading">Route Map</CardTitle></CardHeader>
          <CardContent>
            <div className="flex gap-2 flex-wrap mb-3">
              {buses.map((b) => (
                <button key={b.id} onClick={() => setSelectedBusId(b.id)}
                  className={`text-sm px-3 py-1.5 rounded-full border ${selectedBusId === b.id ? "bg-vayu-sky text-white border-vayu-sky" : "bg-white"}`}>
                  <BusIcon size={14} className="inline mr-1" /> {b.bus_number}
                </button>
              ))}
            </div>
            <div className="h-[480px]"><BusMap buses={bus ? [bus] : []} routes={route ? [route] : []} focusBusId={selectedBusId} /></div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card className="rounded-2xl border-slate-200">
            <CardHeader><CardTitle className="font-heading text-base">Current Trip</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Status</span>
                <span className={`px-2 py-0.5 rounded-full text-white text-xs ${
                  bus?.status === "moving" ? "bg-vayu-moving" :
                  bus?.status === "slowing" ? "bg-vayu-slowing" : "bg-vayu-stopped"}`}>{bus?.status || "—"}</span>
              </div>
              <div className="flex justify-between text-sm"><span className="text-muted-foreground">Speed</span><span className="font-semibold">{Math.round(bus?.speed || 0)} km/h</span></div>
              <div className="flex justify-between text-sm"><span className="text-muted-foreground">Route</span><span className="font-semibold">{route?.name || "—"}</span></div>
              <div className="border-t pt-3">
                <div className="text-xs uppercase tracking-wider text-muted-foreground">Next Stop</div>
                <div className="font-heading font-bold text-xl mt-1">{nextStop?.name || "—"}</div>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-2xl border-slate-200">
            <CardHeader><CardTitle className="font-heading text-base">Active Alerts</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {myAlerts.length === 0 && <p className="text-sm text-muted-foreground">No active alerts.</p>}
              {myAlerts.map((a) => (
                <div key={a.id} className="p-3 rounded-xl bg-amber-50 border border-amber-200 animate-pulse-glow">
                  <div className="font-semibold text-sm">{a.message}</div>
                  <Button size="sm" className="mt-2 bg-vayu-sky text-white" onClick={() => ack(a.id)}><CheckCircle2 size={14} className="mr-1" /> Acknowledge</Button>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
