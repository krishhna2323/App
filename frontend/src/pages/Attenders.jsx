import React, { useEffect, useState } from "react";
import api from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Phone, Plus, Trash2, Pencil, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

const EMPTY = { name: "", employee_id: "", mobile: "", assigned_bus: "", emergency_contact: "", photo_url: "" };

export default function Attenders() {
  const [list, setList] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);

  const load = async () => { const { data } = await api.get("/attenders"); setList(data); };
  useEffect(() => { load(); }, []);

  const save = async () => {
    const req = ["name","employee_id","mobile","emergency_contact"];
    for (const k of req) if (!form[k]) return toast.error(`Missing: ${k}`);
    try {
      if (editing) await api.put(`/attenders/${editing}`, form); else await api.post("/attenders", form);
      toast.success("Saved"); setOpen(false); setForm(EMPTY); setEditing(null); load();
    } catch (e) { toast.error(e.response?.data?.detail || "Save failed"); }
  };
  const remove = async (id) => { if (!window.confirm("Delete?")) return; await api.delete(`/attenders/${id}`); load(); };

  return (
    <div className="space-y-5" data-testid="attenders-page">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div><h1 className="font-heading text-3xl font-extrabold tracking-tight">Bus Attenders</h1><p className="text-muted-foreground">Manage onboard attenders.</p></div>
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) { setForm(EMPTY); setEditing(null); } }}>
          <DialogTrigger asChild><Button data-testid="add-attender-btn" className="bg-vayu-sky hover:bg-vayu-skyDark text-white rounded-xl"><Plus size={16} className="mr-1" /> Add Attender</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>{editing ? "Edit" : "Add"} Attender</DialogTitle></DialogHeader>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2"><Label>Name *</Label><Input value={form.name} onChange={(e) => setForm({...form, name: e.target.value})} /></div>
              <div><Label>Employee ID *</Label><Input value={form.employee_id} onChange={(e) => setForm({...form, employee_id: e.target.value})} /></div>
              <div><Label>Mobile *</Label><Input value={form.mobile} onChange={(e) => setForm({...form, mobile: e.target.value})} /></div>
              <div><Label>Assigned Bus</Label><Input value={form.assigned_bus} onChange={(e) => setForm({...form, assigned_bus: e.target.value})} /></div>
              <div><Label>Emergency Contact *</Label><Input value={form.emergency_contact} onChange={(e) => setForm({...form, emergency_contact: e.target.value})} /></div>
              <div className="col-span-2"><Label>Photo URL</Label><Input value={form.photo_url} onChange={(e) => setForm({...form, photo_url: e.target.value})} /></div>
            </div>
            <DialogFooter><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={save} className="bg-vayu-sky hover:bg-vayu-skyDark text-white">Save</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {list.map((a) => (
          <Card key={a.id} className="rounded-2xl border-slate-200 overflow-hidden hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] transition" data-testid={`attender-card-${a.id}`}>
            <div className="h-32 bg-gradient-to-br from-amber-100 to-amber-200 relative">
              {a.photo_url && <img src={a.photo_url} alt="" className="absolute inset-0 w-full h-full object-cover" />}
            </div>
            <CardContent className="p-5 -mt-10 relative">
              <div className="w-16 h-16 rounded-2xl border-4 border-white bg-vayu-sky flex items-center justify-center text-xl font-bold text-white overflow-hidden">
                {a.photo_url ? <img src={a.photo_url} alt="" className="w-full h-full object-cover" /> : <ShieldCheck size={22} />}
              </div>
              <div className="mt-3 font-heading font-bold text-lg">{a.name}</div>
              <div className="text-xs text-muted-foreground">{a.employee_id} • Bus {a.assigned_bus || "—"}</div>
              <div className="mt-3 space-y-1 text-sm">
                <div className="flex items-center gap-2"><Phone size={14} className="text-vayu-sky" /> {a.mobile}</div>
                <div className="text-xs text-red-600">Emergency: {a.emergency_contact}</div>
              </div>
              <div className="flex gap-2 mt-4">
                <Button size="sm" variant="outline" onClick={() => { setForm(a); setEditing(a.id); setOpen(true); }}><Pencil size={14} /></Button>
                <Button size="sm" variant="outline" className="text-red-600" onClick={() => remove(a.id)}><Trash2 size={14} /></Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
