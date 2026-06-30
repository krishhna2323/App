import React, { useEffect, useState } from "react";
import api from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Plus, Bus as BusIcon, Trash2, Pencil } from "lucide-react";
import { toast } from "sonner";

const EMPTY = { bus_number: "", capacity: 40, route_id: "", driver_id: "", attender_id: "" };

export default function Buses() {
  const [list, setList] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [attenders, setAttenders] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);

  const load = async () => {
    const [b, r, d, a] = await Promise.all([api.get("/buses"), api.get("/routes"), api.get("/drivers"), api.get("/attenders")]);
    setList(b.data); setRoutes(r.data); setDrivers(d.data); setAttenders(a.data);
  };
  useEffect(() => { load(); const i = setInterval(load, 4000); return () => clearInterval(i); }, []);

  const save = async () => {
    if (!form.bus_number) return toast.error("Bus number required");
    try {
      const payload = { ...form, capacity: parseInt(form.capacity) || 40 };
      if (editing) await api.put(`/buses/${editing}`, payload); else await api.post("/buses", payload);
      toast.success("Saved"); setOpen(false); setForm(EMPTY); setEditing(null); load();
    } catch (e) { toast.error(e.response?.data?.detail || "Save failed"); }
  };
  const remove = async (id) => { if (!window.confirm("Delete?")) return; await api.delete(`/buses/${id}`); load(); };

  return (
    <div className="space-y-5" data-testid="buses-page">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div><h1 className="font-heading text-3xl font-extrabold tracking-tight">Buses</h1><p className="text-muted-foreground">Manage the fleet and assignments.</p></div>
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) { setForm(EMPTY); setEditing(null); } }}>
          <DialogTrigger asChild><Button data-testid="add-bus-btn" className="bg-vayu-sky hover:bg-vayu-skyDark text-white rounded-xl"><Plus size={16} className="mr-1" /> Add Bus</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>{editing ? "Edit" : "Add"} Bus</DialogTitle></DialogHeader>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Bus Number *</Label><Input value={form.bus_number} onChange={(e) => setForm({...form, bus_number: e.target.value})} /></div>
              <div><Label>Capacity</Label><Input type="number" value={form.capacity} onChange={(e) => setForm({...form, capacity: e.target.value})} /></div>
              <div className="col-span-2"><Label>Route</Label>
                <Select value={form.route_id} onValueChange={(v) => setForm({...form, route_id: v})}>
                  <SelectTrigger><SelectValue placeholder="None" /></SelectTrigger>
                  <SelectContent>{routes.map((r) => <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>Driver</Label>
                <Select value={form.driver_id} onValueChange={(v) => setForm({...form, driver_id: v})}>
                  <SelectTrigger><SelectValue placeholder="None" /></SelectTrigger>
                  <SelectContent>{drivers.map((d) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>Attender</Label>
                <Select value={form.attender_id} onValueChange={(v) => setForm({...form, attender_id: v})}>
                  <SelectTrigger><SelectValue placeholder="None" /></SelectTrigger>
                  <SelectContent>{attenders.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={save} className="bg-vayu-sky hover:bg-vayu-skyDark text-white">Save</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {list.map((b) => {
          const route = routes.find((r) => r.id === b.route_id);
          const driver = drivers.find((d) => d.id === b.driver_id);
          const attender = attenders.find((a) => a.id === b.attender_id);
          return (
            <Card key={b.id} data-testid={`bus-card-${b.bus_number}`} className="rounded-2xl border-slate-200 hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] transition">
              <CardContent className="p-5">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-white ${
                      b.status === "moving" ? "bg-vayu-moving" : b.status === "slowing" ? "bg-vayu-slowing" : "bg-vayu-stopped"}`}>
                      <BusIcon size={22} />
                    </div>
                    <div>
                      <div className="font-bold">{b.bus_number}</div>
                      <div className="text-xs text-muted-foreground">Capacity: {b.capacity}</div>
                    </div>
                  </div>
                  <span className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full text-white ${
                    b.status === "moving" ? "bg-vayu-moving" : b.status === "slowing" ? "bg-vayu-slowing" : "bg-vayu-stopped"}`}>{b.status}</span>
                </div>
                <div className="mt-4 grid grid-cols-2 text-sm gap-2">
                  <div><div className="text-xs text-muted-foreground">Route</div><div className="font-semibold">{route?.name || "—"}</div></div>
                  <div><div className="text-xs text-muted-foreground">Speed</div><div className="font-semibold">{Math.round(b.speed || 0)} km/h</div></div>
                  <div><div className="text-xs text-muted-foreground">Driver</div><div className="font-semibold">{driver?.name || "—"}</div></div>
                  <div><div className="text-xs text-muted-foreground">Attender</div><div className="font-semibold">{attender?.name || "—"}</div></div>
                </div>
                <div className="flex gap-2 mt-4">
                  <Button size="sm" variant="outline" onClick={() => { setForm({...b}); setEditing(b.id); setOpen(true); }}><Pencil size={14} /></Button>
                  <Button size="sm" variant="outline" className="text-red-600" onClick={() => remove(b.id)}><Trash2 size={14} /></Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
