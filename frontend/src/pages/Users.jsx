import React, { useEffect, useState } from "react";
import api from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Pencil, Trash2, KeyRound } from "lucide-react";
import { toast } from "sonner";

const ROLES = ["admin", "driver", "attender", "parent"];
const ROLE_COLORS = {
  admin: "bg-sky-100 text-vayu-sky",
  driver: "bg-blue-100 text-blue-700",
  attender: "bg-pink-100 text-pink-700",
  parent: "bg-amber-100 text-amber-700",
};
const EMPTY_CREATE = { email: "", password: "", name: "", role: "driver", student_id: "" };

export default function Users() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState([]);
  const [students, setStudents] = useState([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [pwdOpen, setPwdOpen] = useState(false);
  const [target, setTarget] = useState(null);
  const [createForm, setCreateForm] = useState(EMPTY_CREATE);
  const [editForm, setEditForm] = useState({});
  const [newPwd, setNewPwd] = useState("");

  const load = async () => {
    const [u, s] = await Promise.all([api.get("/users"), api.get("/students")]);
    setUsers(u.data); setStudents(s.data);
  };
  useEffect(() => { load(); }, []);

  const create = async () => {
    if (!createForm.email || !createForm.password || !createForm.name) return toast.error("Email, password, name required");
    try {
      const payload = { ...createForm };
      if (payload.role !== "parent") delete payload.student_id;
      else if (!payload.student_id) return toast.error("Parent must be linked to a student");
      await api.post("/users", payload);
      toast.success("User created"); setCreateOpen(false); setCreateForm(EMPTY_CREATE); load();
    } catch (e) { toast.error(e.response?.data?.detail || "Failed"); }
  };

  const update = async () => {
    try {
      const payload = { ...editForm };
      if (payload.role !== "parent") payload.student_id = null;
      await api.put(`/users/${target.id}`, payload);
      toast.success("Updated"); setEditOpen(false); load();
    } catch (e) { toast.error(e.response?.data?.detail || "Failed"); }
  };

  const resetPwd = async () => {
    if (newPwd.length < 4) return toast.error("Password must be 4+ chars");
    try {
      await api.post(`/users/${target.id}/reset-password`, { new_password: newPwd });
      toast.success("Password reset"); setPwdOpen(false); setNewPwd("");
    } catch (e) { toast.error(e.response?.data?.detail || "Failed"); }
  };

  const remove = async (u) => {
    if (!window.confirm(`Delete ${u.email}?`)) return;
    try { await api.delete(`/users/${u.id}`); toast.success("Deleted"); load(); }
    catch (e) { toast.error(e.response?.data?.detail || "Failed"); }
  };

  const studentName = (id) => students.find((s) => s.id === id)?.name || "—";

  return (
    <div className="space-y-5" data-testid="users-page">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-heading text-3xl font-extrabold tracking-tight">Users & Access</h1>
          <p className="text-muted-foreground">Create accounts, change roles, reset passwords.</p>
        </div>
        <Dialog open={createOpen} onOpenChange={(v) => { setCreateOpen(v); if (!v) setCreateForm(EMPTY_CREATE); }}>
          <DialogTrigger asChild>
            <Button data-testid="add-user-btn" className="bg-vayu-sky hover:bg-vayu-skyDark text-white rounded-xl">
              <Plus size={16} className="mr-1" /> Add User
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Create User</DialogTitle></DialogHeader>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2"><Label>Name *</Label><Input data-testid="user-name" value={createForm.name} onChange={(e) => setCreateForm({...createForm, name: e.target.value})} /></div>
              <div><Label>Email *</Label><Input data-testid="user-email" type="email" value={createForm.email} onChange={(e) => setCreateForm({...createForm, email: e.target.value})} /></div>
              <div><Label>Password *</Label><Input data-testid="user-password" type="password" value={createForm.password} onChange={(e) => setCreateForm({...createForm, password: e.target.value})} /></div>
              <div><Label>Role *</Label>
                <Select value={createForm.role} onValueChange={(v) => setCreateForm({...createForm, role: v})}>
                  <SelectTrigger data-testid="user-role"><SelectValue /></SelectTrigger>
                  <SelectContent>{ROLES.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              {createForm.role === "parent" && (
                <div><Label>Linked Student *</Label>
                  <Select value={createForm.student_id} onValueChange={(v) => setCreateForm({...createForm, student_id: v})}>
                    <SelectTrigger data-testid="user-student"><SelectValue placeholder="Pick student" /></SelectTrigger>
                    <SelectContent>{students.map((s) => <SelectItem key={s.id} value={s.id}>{s.name} ({s.student_class}-{s.section})</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button data-testid="user-save" onClick={create} className="bg-vayu-sky hover:bg-vayu-skyDark text-white">Create</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="rounded-2xl border-slate-200">
        <CardHeader />
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow><TableHead>Name</TableHead><TableHead>Email</TableHead><TableHead>Role</TableHead><TableHead>Linked Student</TableHead><TableHead className="text-right">Actions</TableHead></TableRow>
            </TableHeader>
            <TableBody>
              {users.map((u, i) => (
                <TableRow key={u.id} data-testid={`user-row-${u.id}`} className={i % 2 ? "bg-slate-50/50" : ""}>
                  <TableCell className="font-semibold">{u.name}{u.id === me?.id && <span className="ml-2 text-[10px] uppercase tracking-wider text-vayu-sky">(you)</span>}</TableCell>
                  <TableCell>{u.email}</TableCell>
                  <TableCell><span className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full ${ROLE_COLORS[u.role]}`}>{u.role}</span></TableCell>
                  <TableCell>{u.role === "parent" ? studentName(u.student_id) : "—"}</TableCell>
                  <TableCell className="text-right">
                    <Button size="sm" variant="ghost" data-testid={`edit-${u.id}`} onClick={() => { setTarget(u); setEditForm({ name: u.name, email: u.email, role: u.role, student_id: u.student_id || "" }); setEditOpen(true); }}><Pencil size={14} /></Button>
                    <Button size="sm" variant="ghost" data-testid={`pwd-${u.id}`} onClick={() => { setTarget(u); setNewPwd(""); setPwdOpen(true); }}><KeyRound size={14} /></Button>
                    {u.id !== me?.id && <Button size="sm" variant="ghost" className="text-red-600" data-testid={`del-${u.id}`} onClick={() => remove(u)}><Trash2 size={14} /></Button>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Edit */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit User</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2"><Label>Name</Label><Input data-testid="edit-name" value={editForm.name || ""} onChange={(e) => setEditForm({...editForm, name: e.target.value})} /></div>
            <div><Label>Email</Label><Input data-testid="edit-email" type="email" value={editForm.email || ""} onChange={(e) => setEditForm({...editForm, email: e.target.value})} /></div>
            <div><Label>Role</Label>
              <Select value={editForm.role} onValueChange={(v) => setEditForm({...editForm, role: v})}>
                <SelectTrigger data-testid="edit-role"><SelectValue /></SelectTrigger>
                <SelectContent>{ROLES.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            {editForm.role === "parent" && (
              <div className="col-span-2"><Label>Linked Student</Label>
                <Select value={editForm.student_id} onValueChange={(v) => setEditForm({...editForm, student_id: v})}>
                  <SelectTrigger data-testid="edit-student"><SelectValue placeholder="Pick student" /></SelectTrigger>
                  <SelectContent>{students.map((s) => <SelectItem key={s.id} value={s.id}>{s.name} ({s.student_class}-{s.section})</SelectItem>)}</SelectContent>
                </Select>
              </div>
            )}
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button><Button data-testid="edit-save" onClick={update} className="bg-vayu-sky text-white">Save</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reset password */}
      <Dialog open={pwdOpen} onOpenChange={setPwdOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Reset password for {target?.email}</DialogTitle></DialogHeader>
          <div><Label>New password</Label><Input data-testid="reset-pwd" type="password" value={newPwd} onChange={(e) => setNewPwd(e.target.value)} /></div>
          <DialogFooter><Button variant="outline" onClick={() => setPwdOpen(false)}>Cancel</Button><Button data-testid="reset-save" onClick={resetPwd} className="bg-vayu-sky text-white">Reset</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
