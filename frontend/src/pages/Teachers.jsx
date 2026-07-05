import React, { useEffect, useState } from "react";
import api from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Plus, Trash2, Pencil, Phone, BookOpen } from "lucide-react";
import { toast } from "sonner";

const EMPTY = { name: "", employee_id: "", mobile: "", email: "", subjects_csv: "", classes_csv: "", photo_url: "" };

export default function Teachers() {
  const [list, setList] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);

  const load = async () => { const { data } = await api.get("/teachers"); setList(data); };
  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!form.name || !form.employee_id || !form.mobile) return toast.error("Name, ID, mobile required");
    const payload = {
      name: form.name, employee_id: form.employee_id, mobile: form.mobile, email: form.email,
      photo_url: form.photo_url,
      subjects: form.subjects_csv.split(",").map((s) => s.trim()).filter(Boolean),
      classes_assigned: form.classes_csv.split(",").map((s) => s.trim()).filter(Boolean),
    };
    try {
      if (editing) await api.put(`/teachers/${editing}`, payload); else await api.post("/teachers", payload);
      toast.success("Saved"); setOpen(false); setForm(EMPTY); setEditing(null); load();
    } catch (e) { toast.error(e.response?.data?.detail || "Failed"); }
  };
  const remove = async (id) => { if (!window.confirm("Delete?")) return; await api.delete(`/teachers/${id}`); load(); };

  const openEdit = (t) => {
    setForm({ ...t, subjects_csv: (t.subjects || []).join(", "), classes_csv: (t.classes_assigned || []).join(", ") });
    setEditing(t.id); setOpen(true);
  };

  return (
    <div className="space-y-5" data-testid="teachers-page">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div><h1 className="font-heading text-3xl font-extrabold tracking-tight">Teachers</h1><p className="text-muted-foreground">Faculty directory &amp; class assignments.</p></div>
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) { setForm(EMPTY); setEditing(null); } }}>
          <DialogTrigger asChild><Button className="bg-vayu-sky hover:bg-vayu-skyDark text-white rounded-xl" data-testid="add-teacher-btn"><Plus size={16} className="mr-1" /> Add Teacher</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>{editing ? "Edit" : "Add"} Teacher</DialogTitle></DialogHeader>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2"><Label>Name *</Label><Input value={form.name} onChange={(e) => setForm({...form, name: e.target.value})} /></div>
              <div><Label>Employee ID *</Label><Input value={form.employee_id} onChange={(e) => setForm({...form, employee_id: e.target.value})} /></div>
              <div><Label>Mobile *</Label><Input value={form.mobile} onChange={(e) => setForm({...form, mobile: e.target.value})} /></div>
              <div className="col-span-2"><Label>Email</Label><Input type="email" value={form.email} onChange={(e) => setForm({...form, email: e.target.value})} /></div>
              <div className="col-span-2"><Label>Subjects (comma-separated)</Label><Input value={form.subjects_csv} onChange={(e) => setForm({...form, subjects_csv: e.target.value})} placeholder="Math, Physics" /></div>
              <div className="col-span-2"><Label>Classes assigned (comma-separated)</Label><Input value={form.classes_csv} onChange={(e) => setForm({...form, classes_csv: e.target.value})} placeholder="5-A, 6-B" /></div>
              <div className="col-span-2"><Label>Photo URL</Label><Input value={form.photo_url} onChange={(e) => setForm({...form, photo_url: e.target.value})} /></div>
            </div>
            <DialogFooter><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={save} className="bg-vayu-sky text-white">Save</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {list.map((t) => (
          <Card key={t.id} className="rounded-2xl border-slate-200" data-testid={`teacher-${t.id}`}>
            <div className="h-24 bg-gradient-to-br from-violet-100 to-sky-100 relative">
              {t.photo_url && <img src={t.photo_url} alt="" className="absolute inset-0 w-full h-full object-cover" />}
            </div>
            <CardContent className="p-5 -mt-8 relative">
              <div className="w-14 h-14 rounded-2xl border-4 border-white bg-vayu-sky flex items-center justify-center text-xl font-bold text-white overflow-hidden">
                {t.photo_url ? <img src={t.photo_url} alt="" className="w-full h-full object-cover" /> : t.name[0]}
              </div>
              <div className="mt-3 font-heading font-bold text-lg">{t.name}</div>
              <div className="text-xs text-muted-foreground">{t.employee_id}</div>
              <div className="mt-2 text-sm space-y-1">
                <div className="flex items-center gap-2"><Phone size={14} className="text-vayu-sky" /> {t.mobile}</div>
                <div className="flex items-center gap-2"><BookOpen size={14} className="text-vayu-sky" /> {(t.subjects || []).join(", ") || "—"}</div>
                <div className="text-xs text-muted-foreground">Classes: {(t.classes_assigned || []).join(", ") || "—"}</div>
              </div>
              <div className="flex gap-2 mt-3">
                <Button size="sm" variant="outline" onClick={() => openEdit(t)}><Pencil size={14} /></Button>
                <Button size="sm" variant="outline" className="text-red-600" onClick={() => remove(t.id)}><Trash2 size={14} /></Button>
              </div>
            </CardContent>
          </Card>
        ))}
        {!list.length && <p className="text-muted-foreground">No teachers yet.</p>}
      </div>
    </div>
  );
}
