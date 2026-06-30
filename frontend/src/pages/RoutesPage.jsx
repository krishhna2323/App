import React, { useEffect, useState } from "react";
import api from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Plus, MapPin, Trash2 } from "lucide-react";
import { toast } from "sonner";

export default function RoutesPage() {
  const [routes, setRoutes] = useState([]);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [stops, setStops] = useState([{ name: "", lat: "", lng: "" }]);

  const load = async () => { const { data } = await api.get("/routes"); setRoutes(data); };
  useEffect(() => { load(); }, []);

  const addStop = () => setStops([...stops, { name: "", lat: "", lng: "" }]);
  const setStop = (i, key, v) => { const c = [...stops]; c[i][key] = v; setStops(c); };
  const removeStop = (i) => setStops(stops.filter((_, j) => j !== i));

  const save = async () => {
    if (!name || stops.length < 2) return toast.error("Need name & 2+ stops");
    try {
      await api.post("/routes", {
        name,
        stops: stops.map((s) => ({ ...s, lat: parseFloat(s.lat), lng: parseFloat(s.lng) })),
      });
      toast.success("Route created"); setOpen(false); setName(""); setStops([{ name: "", lat: "", lng: "" }]); load();
    } catch (e) { toast.error(e.response?.data?.detail || "Failed"); }
  };

  const remove = async (id) => { if (!window.confirm("Delete this route?")) return; await api.delete(`/routes/${id}`); load(); };

  return (
    <div className="space-y-5" data-testid="routes-page">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div><h1 className="font-heading text-3xl font-extrabold tracking-tight">Routes</h1><p className="text-muted-foreground">Configure bus routes and stops.</p></div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button className="bg-vayu-sky hover:bg-vayu-skyDark text-white rounded-xl"><Plus size={16} className="mr-1" /> Add Route</Button></DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader><DialogTitle>New Route</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label>Route Name *</Label><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Route A - South" /></div>
              <Label>Stops (in order) *</Label>
              {stops.map((s, i) => (
                <div key={`stop-row-${i}`} className="grid grid-cols-12 gap-2 items-end">
                  <Input className="col-span-5" placeholder="Stop name" value={s.name} onChange={(e) => setStop(i, "name", e.target.value)} />
                  <Input className="col-span-3" placeholder="Lat" value={s.lat} onChange={(e) => setStop(i, "lat", e.target.value)} />
                  <Input className="col-span-3" placeholder="Lng" value={s.lng} onChange={(e) => setStop(i, "lng", e.target.value)} />
                  <Button variant="outline" size="sm" className="col-span-1 text-red-600" onClick={() => removeStop(i)}><Trash2 size={14} /></Button>
                </div>
              ))}
              <Button variant="outline" onClick={addStop}><Plus size={14} className="mr-1" /> Add stop</Button>
            </div>
            <DialogFooter><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={save} className="bg-vayu-sky text-white">Save</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        {routes.map((r) => (
          <Card key={r.id} className="rounded-2xl border-slate-200">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="font-heading">{r.name}</CardTitle>
              <Button size="sm" variant="outline" className="text-red-600" onClick={() => remove(r.id)}><Trash2 size={14} /></Button>
            </CardHeader>
            <CardContent>
              <ol className="relative border-l-2 border-vayu-sky/30 ml-2 space-y-3">
                {r.stops.map((s, idx) => (
                  <li key={s.id} className="ml-6">
                    <div className="absolute -left-[9px] w-4 h-4 rounded-full bg-vayu-sky border-2 border-white" />
                    <div className="font-semibold flex items-center gap-2"><MapPin size={14} className="text-vayu-sky" />Stop {idx + 1}: {s.name}</div>
                    <div className="text-xs text-muted-foreground">{s.lat.toFixed(4)}, {s.lng.toFixed(4)}</div>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
