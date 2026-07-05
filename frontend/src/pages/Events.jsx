import React, { useEffect, useState } from "react";
import api from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Plus, Trash2, CalendarDays } from "lucide-react";
import { toast } from "sonner";

const TYPES = ["holiday", "meeting", "exam", "activity", "other"];
const COLORS = { holiday: "bg-emerald-100 text-emerald-700", meeting: "bg-sky-100 text-vayu-sky", exam: "bg-red-100 text-red-700", activity: "bg-amber-100 text-amber-700", other: "bg-slate-100 text-slate-700" };

export default function Events() {
  const { user } = useAuth();
  const [list, setList] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: "", date: "", description: "", event_type: "other" });
  const isAdmin = user?.role === "admin";

  const load = async () => { const { data } = await api.get("/events"); setList(data); };
  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!form.title || !form.date) return toast.error("Title & date required");
    try { await api.post("/events", form); toast.success("Event added"); setOpen(false); setForm({ title: "", date: "", description: "", event_type: "other" }); load(); }
    catch (e) { toast.error(e.response?.data?.detail || "Failed"); }
  };
  const remove = async (id) => { if (!window.confirm("Delete?")) return; await api.delete(`/events/${id}`); load(); };

  const today = new Date().toISOString().slice(0, 10);
  const upcoming = list.filter((e) => e.date >= today);
  const past = list.filter((e) => e.date < today);

  return (
    <div className="space-y-5" data-testid="events-page">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div><h1 className="font-heading text-3xl font-extrabold tracking-tight">Events</h1><p className="text-muted-foreground">School calendar &amp; important dates.</p></div>
        {isAdmin && <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button className="bg-vayu-sky hover:bg-vayu-skyDark text-white rounded-xl" data-testid="add-event-btn"><Plus size={16} className="mr-1" /> Add Event</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>New Event</DialogTitle></DialogHeader>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2"><Label>Title *</Label><Input value={form.title} onChange={(e) => setForm({...form, title: e.target.value})} /></div>
              <div><Label>Date *</Label><Input type="date" value={form.date} onChange={(e) => setForm({...form, date: e.target.value})} /></div>
              <div><Label>Type</Label>
                <Select value={form.event_type} onValueChange={(v) => setForm({...form, event_type: v})}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="col-span-2"><Label>Description</Label><Textarea rows={3} value={form.description} onChange={(e) => setForm({...form, description: e.target.value})} /></div>
            </div>
            <DialogFooter><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={save} className="bg-vayu-sky text-white">Save</Button></DialogFooter>
          </DialogContent>
        </Dialog>}
      </div>
      {[["Upcoming", upcoming], ["Past", past]].map(([label, items]) => (
        <div key={label}>
          <h2 className="font-heading font-bold text-xl mb-3">{label}</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.map((e) => (
              <Card key={e.id} data-testid={`event-${e.id}`} className="rounded-2xl border-slate-200">
                <CardHeader className="flex flex-row items-start justify-between">
                  <div>
                    <div className="text-xs font-semibold text-vayu-sky flex items-center gap-1"><CalendarDays size={14} /> {new Date(e.date).toDateString()}</div>
                    <CardTitle className="font-heading text-lg mt-1">{e.title}</CardTitle>
                    <span className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full mt-2 inline-block ${COLORS[e.event_type]}`}>{e.event_type}</span>
                  </div>
                  {isAdmin && <Button size="sm" variant="ghost" className="text-red-600" onClick={() => remove(e.id)}><Trash2 size={14} /></Button>}
                </CardHeader>
                <CardContent>{e.description && <p className="text-sm text-muted-foreground whitespace-pre-wrap">{e.description}</p>}</CardContent>
              </Card>
            ))}
            {!items.length && <p className="text-sm text-muted-foreground">Nothing here.</p>}
          </div>
        </div>
      ))}
    </div>
  );
}
