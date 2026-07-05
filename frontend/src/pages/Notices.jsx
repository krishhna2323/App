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
import { Plus, Trash2, Megaphone } from "lucide-react";
import { toast } from "sonner";

const ROLES = ["all", "admin", "driver", "attender", "parent"];

export default function Notices() {
  const { user } = useAuth();
  const [list, setList] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: "", body: "", target_role: "all" });
  const isAdmin = user?.role === "admin";

  const load = async () => { const { data } = await api.get("/notices"); setList(data); };
  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!form.title || !form.body) return toast.error("Title & body required");
    try { await api.post("/notices", form); toast.success("Posted"); setOpen(false); setForm({ title: "", body: "", target_role: "all" }); load(); }
    catch (e) { toast.error(e.response?.data?.detail || "Failed"); }
  };
  const remove = async (id) => { if (!window.confirm("Delete?")) return; await api.delete(`/notices/${id}`); load(); };

  return (
    <div className="space-y-5" data-testid="notices-page">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div><h1 className="font-heading text-3xl font-extrabold tracking-tight">Notices</h1><p className="text-muted-foreground">School-wide announcements.</p></div>
        {isAdmin && <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button className="bg-vayu-sky hover:bg-vayu-skyDark text-white rounded-xl" data-testid="add-notice-btn"><Plus size={16} className="mr-1" /> New Notice</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Post Notice</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label>Title *</Label><Input value={form.title} onChange={(e) => setForm({...form, title: e.target.value})} /></div>
              <div><Label>Body *</Label><Textarea rows={5} value={form.body} onChange={(e) => setForm({...form, body: e.target.value})} /></div>
              <div><Label>Audience</Label>
                <Select value={form.target_role} onValueChange={(v) => setForm({...form, target_role: v})}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{ROLES.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={save} className="bg-vayu-sky text-white">Publish</Button></DialogFooter>
          </DialogContent>
        </Dialog>}
      </div>
      <div className="grid md:grid-cols-2 gap-4">
        {list.map((n) => (
          <Card key={n.id} className="rounded-2xl border-slate-200" data-testid={`notice-${n.id}`}>
            <CardHeader className="flex flex-row items-start justify-between">
              <div>
                <CardTitle className="font-heading flex items-center gap-2"><Megaphone size={18} className="text-vayu-sky" /> {n.title}</CardTitle>
                <div className="text-xs text-muted-foreground mt-1">{new Date(n.created_at).toLocaleString()} • {n.target_role.toUpperCase()}</div>
              </div>
              {isAdmin && <Button size="sm" variant="ghost" className="text-red-600" onClick={() => remove(n.id)}><Trash2 size={14} /></Button>}
            </CardHeader>
            <CardContent><p className="whitespace-pre-wrap text-sm">{n.body}</p></CardContent>
          </Card>
        ))}
        {!list.length && <p className="text-muted-foreground">No notices yet.</p>}
      </div>
    </div>
  );
}
