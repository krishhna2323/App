import React, { useEffect, useMemo, useState } from "react";
import api from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Table, TableHeader, TableHead, TableBody, TableRow, TableCell } from "@/components/ui/table";
import { Plus, Search, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";

const EMPTY = {
  name: "", student_class: "", section: "",
  pickup_stop_id: "", drop_stop_id: "",
  bus_id: "", attender_id: "", driver_id: "",
  parent_contact: "", photo_url: "",
};

export default function Students() {
  const [students, setStudents] = useState([]);
  const [buses, setBuses] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [attenders, setAttenders] = useState([]);
  const [q, setQ] = useState("");
  const [cls, setCls] = useState("all");
  const [sec, setSec] = useState("all");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [alertedIds, setAlertedIds] = useState(new Set());

  const load = async () => {
    const [st, bs, rt, dr, at] = await Promise.all([
      api.get("/students"), api.get("/buses"), api.get("/routes"),
      api.get("/drivers"), api.get("/attenders"),
    ]);
    setStudents(st.data); setBuses(bs.data); setRoutes(rt.data);
    setDrivers(dr.data); setAttenders(at.data);
  };
  useEffect(() => { load(); }, []);

  useEffect(() => {
    const handler = (e) => {
      const id = e.detail.student_id;
      setAlertedIds((s) => new Set([...s, id]));
      setTimeout(() => setAlertedIds((s) => { const c = new Set(s); c.delete(id); return c; }), 10000);
    };
    window.addEventListener("vayu-alert", handler);
    return () => window.removeEventListener("vayu-alert", handler);
  }, []);

  const selectedBus = buses.find((b) => b.id === form.bus_id);
  const stopOptions = useMemo(() => {
    if (!selectedBus) return [];
    const r = routes.find((x) => x.id === selectedBus.route_id);
    return r?.stops || [];
  }, [selectedBus, routes]);

  const classes = Array.from(new Set(students.map((s) => s.student_class))).sort();
  const sections = Array.from(new Set(students.map((s) => s.section))).sort();

  const filtered = students.filter((s) => {
    if (q && !s.name.toLowerCase().includes(q.toLowerCase())) return false;
    if (cls !== "all" && s.student_class !== cls) return false;
    if (sec !== "all" && s.section !== sec) return false;
    return true;
  });

  const reset = () => { setForm(EMPTY); setEditing(null); };

  const submit = async () => {
    const required = ["name","student_class","section","pickup_stop_id","drop_stop_id","bus_id","attender_id","driver_id"];
    for (const k of required) if (!form[k]) return toast.error(`Missing: ${k.replace("_"," ")}`);
    try {
      if (editing) await api.put(`/students/${editing}`, form);
      else await api.post("/students", form);
      toast.success("Saved"); setOpen(false); reset(); load();
    } catch (e) { toast.error(e.response?.data?.detail || "Save failed"); }
  };

  const remove = async (id) => {
    if (!window.confirm("Delete this student?")) return;
    await api.delete(`/students/${id}`); toast.success("Deleted"); load();
  };

  const stopName = (id) => {
    for (const r of routes) { const s = r.stops.find((x) => x.id === id); if (s) return s.name; }
    return "—";
  };

  return (
    <div className="space-y-5" data-testid="students-page">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-heading text-3xl font-extrabold tracking-tight">Students</h1>
          <p className="text-muted-foreground">Manage student transport records.</p>
        </div>
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) reset(); }}>
          <DialogTrigger asChild>
            <Button data-testid="add-student-btn" className="bg-vayu-sky hover:bg-vayu-skyDark text-white rounded-xl">
              <Plus size={16} className="mr-1" /> Add Student
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader><DialogTitle>{editing ? "Edit Student" : "Add Student"}</DialogTitle></DialogHeader>
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <Label>Name *</Label>
                <Input data-testid="form-name" value={form.name} onChange={(e) => setForm({...form, name: e.target.value})} />
              </div>
              <div><Label>Class *</Label><Input data-testid="form-class" value={form.student_class} onChange={(e) => setForm({...form, student_class: e.target.value})} /></div>
              <div><Label>Section *</Label><Input data-testid="form-section" value={form.section} onChange={(e) => setForm({...form, section: e.target.value})} /></div>
              <div className="col-span-2">
                <Label>Bus *</Label>
                <Select value={form.bus_id} onValueChange={(v) => setForm({...form, bus_id: v, pickup_stop_id: "", drop_stop_id: ""})}>
                  <SelectTrigger data-testid="form-bus"><SelectValue placeholder="Select bus" /></SelectTrigger>
                  <SelectContent>{buses.map((b) => <SelectItem key={b.id} value={b.id}>{b.bus_number}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>Pickup Stop *</Label>
                <Select value={form.pickup_stop_id} onValueChange={(v) => setForm({...form, pickup_stop_id: v})}>
                  <SelectTrigger data-testid="form-pickup"><SelectValue placeholder="Pickup stop" /></SelectTrigger>
                  <SelectContent>{stopOptions.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>Drop Stop *</Label>
                <Select value={form.drop_stop_id} onValueChange={(v) => setForm({...form, drop_stop_id: v})}>
                  <SelectTrigger data-testid="form-drop"><SelectValue placeholder="Drop stop" /></SelectTrigger>
                  <SelectContent>{stopOptions.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>Driver *</Label>
                <Select value={form.driver_id} onValueChange={(v) => setForm({...form, driver_id: v})}>
                  <SelectTrigger data-testid="form-driver"><SelectValue placeholder="Driver" /></SelectTrigger>
                  <SelectContent>{drivers.map((d) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>Attender *</Label>
                <Select value={form.attender_id} onValueChange={(v) => setForm({...form, attender_id: v})}>
                  <SelectTrigger data-testid="form-attender"><SelectValue placeholder="Attender" /></SelectTrigger>
                  <SelectContent>{attenders.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="col-span-2"><Label>Parent Contact</Label><Input value={form.parent_contact} onChange={(e) => setForm({...form, parent_contact: e.target.value})} /></div>
              <div className="col-span-2"><Label>Photo URL</Label><Input value={form.photo_url} onChange={(e) => setForm({...form, photo_url: e.target.value})} /></div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button data-testid="form-save" onClick={submit} className="bg-vayu-sky hover:bg-vayu-skyDark text-white">Save</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="rounded-2xl border-slate-200">
        <CardHeader>
          <div className="flex flex-wrap gap-3 items-center">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="absolute left-3 top-2.5 text-slate-400" size={16} />
              <Input data-testid="search-input" placeholder="Search by name…" className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            <Select value={cls} onValueChange={setCls}>
              <SelectTrigger className="w-[140px]" data-testid="filter-class"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="all">All classes</SelectItem>{classes.map((c) => <SelectItem key={c} value={c}>Class {c}</SelectItem>)}</SelectContent>
            </Select>
            <Select value={sec} onValueChange={setSec}>
              <SelectTrigger className="w-[140px]" data-testid="filter-section"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="all">All sections</SelectItem>{sections.map((c) => <SelectItem key={c} value={c}>Section {c}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Class</TableHead>
                <TableHead>Bus</TableHead>
                <TableHead>Pickup</TableHead>
                <TableHead>Drop</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((s, i) => {
                const bus = buses.find((b) => b.id === s.bus_id);
                const flash = alertedIds.has(s.id);
                return (
                  <TableRow key={s.id} data-testid={`student-row-${s.id}`}
                    className={`${i % 2 ? "bg-slate-50/50" : ""} ${flash ? "animate-pulse-glow ring-2 ring-vayu-sky" : ""}`}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        {s.photo_url ? <img src={s.photo_url} alt="" className="w-9 h-9 rounded-full object-cover" /> :
                          <div className="w-9 h-9 rounded-full bg-vayu-sun text-slate-900 font-bold flex items-center justify-center">{s.name[0]}</div>}
                        <div>
                          <div className="font-semibold">{s.name}</div>
                          <div className="text-xs text-muted-foreground">{s.parent_contact}</div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>{s.student_class}-{s.section}</TableCell>
                    <TableCell>{bus?.bus_number || "—"}</TableCell>
                    <TableCell>{stopName(s.pickup_stop_id)}</TableCell>
                    <TableCell>{stopName(s.drop_stop_id)}</TableCell>
                    <TableCell>
                      <span className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full ${
                        s.pickup_status === "picked" ? "bg-emerald-100 text-emerald-700" :
                        s.pickup_status === "dropped" ? "bg-violet-100 text-violet-700" :
                        "bg-slate-100 text-slate-700"}`}>{s.pickup_status}</span>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" variant="ghost" data-testid={`edit-${s.id}`}
                        onClick={() => { setForm(s); setEditing(s.id); setOpen(true); }}><Pencil size={14} /></Button>
                      <Button size="sm" variant="ghost" className="text-red-600" data-testid={`delete-${s.id}`}
                        onClick={() => remove(s.id)}><Trash2 size={14} /></Button>
                    </TableCell>
                  </TableRow>
                );
              })}
              {!filtered.length && <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">No students.</TableCell></TableRow>}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
