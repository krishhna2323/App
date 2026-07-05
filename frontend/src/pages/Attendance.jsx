import React, { useEffect, useState } from "react";
import api from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CheckCircle2, XCircle, Clock } from "lucide-react";
import { toast } from "sonner";

const STATUSES = [
  { key: "present", label: "Present", color: "bg-vayu-moving text-white", icon: CheckCircle2 },
  { key: "absent", label: "Absent", color: "bg-vayu-stopped text-white", icon: XCircle },
  { key: "late", label: "Late", color: "bg-vayu-slowing text-white", icon: Clock },
];

export default function Attendance() {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [students, setStudents] = useState([]);
  const [records, setRecords] = useState({});
  const [cls, setCls] = useState("all");

  const load = async () => {
    const [s, a] = await Promise.all([api.get("/students"), api.get(`/attendance?date=${date}`)]);
    setStudents(s.data);
    const map = {}; a.data.forEach((r) => { map[r.student_id] = r.status; }); setRecords(map);
  };
  useEffect(() => { load(); }, [date]);

  const mark = async (studentId, status) => {
    try { await api.post("/attendance", { student_id: studentId, date, status });
      setRecords((r) => ({ ...r, [studentId]: status })); toast.success("Marked");
    } catch (e) { toast.error(e.response?.data?.detail || "Failed"); }
  };

  const classes = Array.from(new Set(students.map((s) => s.student_class))).sort();
  const filtered = cls === "all" ? students : students.filter((s) => s.student_class === cls);
  const counts = { present: 0, absent: 0, late: 0, pending: 0 };
  filtered.forEach((s) => { const st = records[s.id]; counts[st || "pending"]++; });

  return (
    <div className="space-y-5" data-testid="attendance-page">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div><h1 className="font-heading text-3xl font-extrabold tracking-tight">Attendance</h1><p className="text-muted-foreground">Mark daily class attendance.</p></div>
        <div className="flex gap-3 items-end">
          <div><Label>Date</Label><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-[160px]" data-testid="attendance-date" /></div>
          <div><Label>Class</Label>
            <Select value={cls} onValueChange={setCls}>
              <SelectTrigger className="w-[130px]"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="all">All</SelectItem>{classes.map((c) => <SelectItem key={c} value={c}>Class {c}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-4 gap-3">
        {[["Present", counts.present, "text-vayu-moving"], ["Absent", counts.absent, "text-vayu-stopped"], ["Late", counts.late, "text-vayu-slowing"], ["Pending", counts.pending, "text-slate-500"]].map(([l, v, c]) => (
          <Card key={l} className="rounded-2xl"><CardContent className="p-4"><div className="text-xs uppercase tracking-widest text-slate-500 font-bold">{l}</div><div className={`font-heading text-3xl font-extrabold ${c}`}>{v}</div></CardContent></Card>
        ))}
      </div>
      <Card className="rounded-2xl">
        <CardHeader><CardTitle className="font-heading">Students ({filtered.length})</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {filtered.map((s) => (
            <div key={s.id} data-testid={`att-${s.id}`} className="flex items-center justify-between p-3 rounded-xl border">
              <div className="flex items-center gap-3">
                {s.photo_url ? <img src={s.photo_url} alt="" className="w-10 h-10 rounded-full object-cover" /> :
                  <div className="w-10 h-10 rounded-full bg-vayu-sun text-slate-900 font-bold flex items-center justify-center">{s.name[0]}</div>}
                <div>
                  <div className="font-semibold">{s.name}</div>
                  <div className="text-xs text-muted-foreground">Class {s.student_class}-{s.section}</div>
                </div>
              </div>
              <div className="flex gap-2">
                {STATUSES.map((st) => (
                  <Button key={st.key} size="sm" variant={records[s.id] === st.key ? "default" : "outline"}
                    className={records[s.id] === st.key ? st.color : ""}
                    data-testid={`mark-${s.id}-${st.key}`}
                    onClick={() => mark(s.id, st.key)}><st.icon size={14} className="mr-1" /> {st.label}</Button>
                ))}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
