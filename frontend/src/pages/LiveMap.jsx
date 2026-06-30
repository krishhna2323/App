import React, { useEffect, useState } from "react";
import api from "@/lib/api";
import BusMap from "@/components/BusMap";
import { Card, CardContent } from "@/components/ui/card";

export default function LiveMap() {
  const [buses, setBuses] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [focus, setFocus] = useState(null);

  useEffect(() => {
    const load = async () => {
      const [b, r] = await Promise.all([api.get("/buses"), api.get("/routes")]);
      setBuses(b.data); setRoutes(r.data);
    };
    load();
    const i = setInterval(load, 3500);
    return () => clearInterval(i);
  }, []);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-heading text-3xl font-extrabold tracking-tight">Live Map</h1>
        <p className="text-muted-foreground">Track every bus in real time across the network.</p>
      </div>
      <div className="grid lg:grid-cols-4 gap-4">
        <Card className="lg:col-span-3 rounded-2xl border-slate-200">
          <CardContent className="p-3">
            <div className="h-[640px]"><BusMap buses={buses} routes={routes} focusBusId={focus} /></div>
          </CardContent>
        </Card>
        <div className="space-y-3">
          {buses.map((b) => {
            const route = routes.find((r) => r.id === b.route_id);
            const stop = route?.stops?.[b.current_stop_index];
            return (
              <button key={b.id} data-testid={`focus-bus-${b.bus_number}`}
                onClick={() => setFocus(b.id)}
                className={`w-full text-left p-4 rounded-2xl border bg-card hover:border-vayu-sky transition ${focus === b.id ? "border-vayu-sky shadow-md" : ""}`}>
                <div className="flex items-center justify-between">
                  <div className="font-bold">{b.bus_number}</div>
                  <span className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full text-white ${
                    b.status === 'moving' ? 'bg-vayu-moving' :
                    b.status === 'slowing' ? 'bg-vayu-slowing' : 'bg-vayu-stopped'}`}>{b.status}</span>
                </div>
                <div className="text-xs text-muted-foreground mt-1">{route?.name}</div>
                <div className="text-xs mt-2">Near: <b>{stop?.name || "—"}</b></div>
                <div className="text-xs">Speed: {Math.round(b.speed || 0)} km/h{b.eta_minutes != null && <> · ETA <b className="text-vayu-sky">{b.eta_minutes}m</b></>}</div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
