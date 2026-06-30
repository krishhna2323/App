import React, { useEffect, useState } from "react";
import api from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Download, FileText } from "lucide-react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";

function toCSV(rows, headers) {
  const head = headers.map((h) => h.label).join(",");
  const body = rows.map((r) => headers.map((h) => `"${String(r[h.key] ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
  return head + "\n" + body;
}
function download(name, content, type = "text/csv") {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}
function exportPDF(title, rows, headers) {
  const doc = new jsPDF();
  doc.setFontSize(16); doc.text(title, 14, 16);
  doc.setFontSize(10); doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 22);
  autoTable(doc, {
    startY: 28,
    head: [headers.map((h) => h.label)],
    body: rows.map((r) => headers.map((h) => String(r[h.key] ?? ""))),
    styles: { fontSize: 9 },
    headStyles: { fillColor: [14, 165, 233] },
  });
  doc.save(`${title.toLowerCase().replace(/\s+/g, "-")}.pdf`);
}
function exportXLSX(name, rows) {
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Report");
  XLSX.writeFile(wb, `${name}.xlsx`);
}

export default function Reports() {
  const [students, setStudents] = useState([]);
  const [buses, setBuses] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [history, setHistory] = useState([]);
  const [alerts, setAlerts] = useState([]);

  useEffect(() => {
    (async () => {
      const [s, b, r, h, a] = await Promise.all([
        api.get("/students"), api.get("/buses"), api.get("/routes"),
        api.get("/history"), api.get("/alerts?active=false"),
      ]);
      setStudents(s.data); setBuses(b.data); setRoutes(r.data); setHistory(h.data); setAlerts(a.data);
    })();
  }, []);

  const stopName = (id) => { for (const r of routes) { const s = r.stops.find((x) => x.id === id); if (s) return s.name; } return "—"; };

  const pickupRows = students.map((s) => ({
    id: s.id, name: s.name, class: `${s.student_class}-${s.section}`,
    bus: buses.find((b) => b.id === s.bus_id)?.bus_number,
    pickup: stopName(s.pickup_stop_id), drop: stopName(s.drop_stop_id),
    status: s.pickup_status,
  }));

  return (
    <div className="space-y-6" data-testid="reports-page">
      <div>
        <h1 className="font-heading text-3xl font-extrabold tracking-tight">Reports & Analytics</h1>
        <p className="text-muted-foreground">Daily attendance, transport activity, delays.</p>
      </div>

      <Card className="rounded-2xl border-slate-200">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="font-heading flex items-center gap-2"><FileText size={18} /> Pickup & Drop Summary</CardTitle>
          <div className="flex gap-2 flex-wrap">
            <Button variant="outline" size="sm" data-testid="export-csv"
              onClick={() => download("pickup-drop.csv", toCSV(pickupRows, [
                { key: "name", label: "Name" }, { key: "class", label: "Class" }, { key: "bus", label: "Bus" },
                { key: "pickup", label: "Pickup" }, { key: "drop", label: "Drop" }, { key: "status", label: "Status" },
              ]))}>
              <Download size={14} className="mr-1" /> CSV
            </Button>
            <Button variant="outline" size="sm" data-testid="export-xlsx"
              onClick={() => exportXLSX("pickup-drop", pickupRows.map(({ id, ...rest }) => rest))}>
              <Download size={14} className="mr-1" /> Excel
            </Button>
            <Button variant="outline" size="sm" data-testid="export-pdf"
              onClick={() => exportPDF("Pickup & Drop Summary", pickupRows, [
                { key: "name", label: "Name" }, { key: "class", label: "Class" }, { key: "bus", label: "Bus" },
                { key: "pickup", label: "Pickup" }, { key: "drop", label: "Drop" }, { key: "status", label: "Status" },
              ])}>
              <Download size={14} className="mr-1" /> PDF
            </Button>
            <Button variant="outline" size="sm" data-testid="export-json"
              onClick={() => download("pickup-drop.json", JSON.stringify(pickupRows, null, 2), "application/json")}>
              <Download size={14} className="mr-1" /> JSON
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Class</TableHead><TableHead>Bus</TableHead><TableHead>Pickup</TableHead><TableHead>Drop</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
            <TableBody>
              {pickupRows.map((r, i) => (
                <TableRow key={r.id} className={i % 2 ? "bg-slate-50/50" : ""}>
                  <TableCell className="font-semibold">{r.name}</TableCell>
                  <TableCell>{r.class}</TableCell>
                  <TableCell>{r.bus || "—"}</TableCell>
                  <TableCell>{r.pickup}</TableCell>
                  <TableCell>{r.drop}</TableCell>
                  <TableCell><span className="text-xs uppercase tracking-wider">{r.status}</span></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="grid lg:grid-cols-2 gap-5">
        <Card className="rounded-2xl border-slate-200">
          <CardHeader><CardTitle className="font-heading">Transport History (latest 20)</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHeader><TableRow><TableHead>Time</TableHead><TableHead>Student</TableHead><TableHead>Status</TableHead><TableHead>By</TableHead></TableRow></TableHeader>
              <TableBody>
                {history.slice(0, 20).map((h) => {
                  const s = students.find((x) => x.id === h.student_id);
                  return (
                    <TableRow key={h.id}>
                      <TableCell className="text-xs">{new Date(h.timestamp).toLocaleString()}</TableCell>
                      <TableCell>{s?.name || h.student_id}</TableCell>
                      <TableCell>{h.status}</TableCell>
                      <TableCell className="text-xs">{h.actor}</TableCell>
                    </TableRow>
                  );
                })}
                {!history.length && <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground py-6">No history yet.</TableCell></TableRow>}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-slate-200">
          <CardHeader><CardTitle className="font-heading">Recent Alerts</CardTitle></CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {alerts.slice(0, 12).map((a) => (
                <li key={a.id} className="p-3 border rounded-xl">
                  <div className="text-sm font-semibold">{a.message}</div>
                  <div className="text-xs text-muted-foreground">{new Date(a.created_at).toLocaleString()} • Bus {a.bus_number}</div>
                </li>
              ))}
              {!alerts.length && <p className="text-sm text-muted-foreground">No alerts yet.</p>}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
