import React, { useEffect, useState } from "react";
import api from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Phone, IdCard as IdIcon, Plus, Trash2, Pencil } from "lucide-react";
import { toast } from "sonner";

const EMPTY = { name: "", driver_code: "", mobile: "", license_number: "", assigned_bus: "", emergency_contact: "", photo_url: "" };

export default function Drivers() {
  const [list, setList] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);

  const load = async () => { const { data } = await api.get("/drivers"); setList(data); };
  useEffect(() => { load(); }, []);

  const save = async () => {
    const req = ["name","driver_code","mobile","license_number","emergency_contact"];
    for (const k of req) if (!form[k]) return toast.error(`Missing: ${k}`);
    try {
      if (editing) await api.put(`/drivers/${editing}`, form); else await api.post("/drivers", form);
      toast.success("Saved"); setOpen(false); setForm(EMPTY); setEditing(null); load();
    } catch (e) { toast.error(e.response?.data?.detail || "Save failed"); }
  };
  const remove = async (id) => { if (!window.confirm("Delete?")) return; await api.delete(`/drivers/${id}`); load(); };

  return (
    <div className="space-y-5" data-testid="drivers-page">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-heading text-3xl font-extrabold tracking-tight">Drivers</h1>
          <p className="text-muted-foreground">Manage drivers and license details.</p>
        </div>
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) { setForm(EMPTY); setEditing(null); } }}>
          <DialogTrigger asChild>
            <Button data-testid="add-driver-btn" className="bg-vayu-sky hover:bg-vayu-skyDark text-white rounded-xl"><Plus size={16} className="mr-1" /> Add Driver</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>{editing ? "Edit" : "Add"} Driver</DialogTitle></DialogHeader>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2"><Label>Name *</Label><Input value={form.name} onChange={(e) => setForm({...form, name: e.target.value})} /></div>
              <div><Label>Driver ID *</Label><Input value={form.driver_code} onChange={(e) => setForm({...form, driver_code: e.target.value})} /></div>
              <div><Label>Mobile *</Label><Input value={form.mobile} onChange={(e) => setForm({...form, mobile: e.target.value})} /></div>
              <div><Label>License No. *</Label><Input value={form.license_number} onChange={(e) => setForm({...form, license_number: e.target.value})} /></div>
              <div><Label>Assigned Bus</Label><Input value={form.assigned_bus} onChange={(e) => setForm({...form, assigned_bus: e.target.value})} /></div>
              <div className="col-span-2"><Label>Emergency Contact *</Label><Input value={form.emergency_contact} onChange={(e) => setForm({...form, emergency_contact: e.target.value})} /></div>
              <div className="col-span-2"><Label>Photo URL</Label><Input value={form.photo_url} onChange={(e) => setForm({...form, photo_url: e.target.value})} /></div>
            </div>
            <DialogFooter><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={save} className="bg-vayu-sky hover:bg-vayu-skyDark text-white">Save</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {list.map((d) => (
          <Card key={d.id} data-testid={`driver-card-${d.id}`} className="rounded-2xl border-slate-200 overflow-hidden hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] transition">
            <div className="h-32 bg-gradient-to-br from-sky-100 to-sky-200 relative">
              {d.photo_url && <img src={d.photo_url} alt="" className="absolute inset-0 w-full h-full object-cover" />}
            </div>
            <CardContent className="p-5 -mt-10 relative">
              <div className="w-16 h-16 rounded-2xl border-4 border-white bg-vayu-sun flex items-center justify-center text-xl font-bold text-slate-900 overflow-hidden">
                {d.photo_url ? <img src={d.photo_url} alt="" className="w-full h-full object-cover" /> : d.name[0]}
              </div>
              <div className="mt-3 font-heading font-bold text-lg">{d.name}</div>
              <div className="text-xs text-muted-foreground">{d.driver_code} • Bus {d.assigned_bus || "—"}</div>
              <div className="mt-3 space-y-1 text-sm">
                <div className="flex items-center gap-2"><Phone size={14} className="text-vayu-sky" /> {d.mobile}</div>
                <div className="flex items-center gap-2"><IdIcon size={14} className="text-vayu-sky" /> {d.license_number}</div>
                <div className="text-xs text-red-600 mt-1">Emergency: {d.emergency_contact}</div>
              </div>
              <div className="flex gap-2 mt-4">
                <Button size="sm" variant="outline" onClick={() => { setForm(d); setEditing(d.id); setOpen(true); }}><Pencil size={14} /></Button>
                <Button size="sm" variant="outline" className="text-red-600" onClick={() => remove(d.id)}><Trash2 size={14} /></Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
