import React, { useEffect, useRef, useState } from "react";
import api from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Send, Search } from "lucide-react";
import { toast } from "sonner";

const ROLE_COLORS = { admin: "bg-sky-100 text-vayu-sky", driver: "bg-blue-100 text-blue-700", attender: "bg-pink-100 text-pink-700", parent: "bg-amber-100 text-amber-700" };

export default function Messages() {
  const { user } = useAuth();
  const [contacts, setContacts] = useState([]);
  const [threads, setThreads] = useState([]);
  const [active, setActive] = useState(null);
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState("");
  const [q, setQ] = useState("");
  const endRef = useRef(null);

  const loadSidebar = async () => {
    const [c, t] = await Promise.all([api.get("/messages/contacts"), api.get("/messages")]);
    setContacts(c.data); setThreads(t.data);
  };
  useEffect(() => { loadSidebar(); const i = setInterval(loadSidebar, 8000); return () => clearInterval(i); }, []);

  useEffect(() => {
    if (!active) return;
    const load = async () => { const { data } = await api.get(`/messages/${active.id}`); setMsgs(data); setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), 50); };
    load(); const i = setInterval(load, 4000); return () => clearInterval(i);
  }, [active]);

  const send = async () => {
    if (!text.trim() || !active) return;
    try { await api.post("/messages", { to_user_id: active.id, body: text }); setText(""); const { data } = await api.get(`/messages/${active.id}`); setMsgs(data); loadSidebar(); }
    catch (e) { toast.error(e.response?.data?.detail || "Failed"); }
  };

  const filtered = contacts.filter((c) => !q || c.name.toLowerCase().includes(q.toLowerCase()) || c.email.toLowerCase().includes(q.toLowerCase()));
  const unreadFor = (id) => threads.find((t) => t.other_id === id)?.unread || 0;

  return (
    <div className="space-y-4" data-testid="messages-page">
      <div><h1 className="font-heading text-3xl font-extrabold tracking-tight">Messages</h1><p className="text-muted-foreground">Direct messaging with staff, parents &amp; admins.</p></div>
      <Card className="rounded-2xl">
        <CardContent className="p-0 grid md:grid-cols-3 h-[600px]">
          <div className="border-r overflow-y-auto">
            <div className="p-3 border-b sticky top-0 bg-white">
              <div className="relative"><Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
                <Input placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} className="pl-8 h-9" data-testid="msg-search" />
              </div>
            </div>
            {filtered.map((c) => {
              const u = unreadFor(c.id);
              return (
                <button key={c.id} data-testid={`contact-${c.id}`} onClick={() => setActive(c)}
                  className={`w-full text-left px-4 py-3 border-b hover:bg-slate-50 transition ${active?.id === c.id ? "bg-sky-50" : ""}`}>
                  <div className="flex items-center justify-between">
                    <div className="font-semibold text-sm">{c.name}</div>
                    {u > 0 && <span className="text-[10px] bg-vayu-stopped text-white rounded-full px-2 py-0.5">{u}</span>}
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className={`text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded-full ${ROLE_COLORS[c.role]}`}>{c.role}</span>
                    <span className="text-xs text-muted-foreground truncate">{c.email}</span>
                  </div>
                </button>
              );
            })}
            {!filtered.length && <p className="p-4 text-sm text-muted-foreground">No contacts.</p>}
          </div>
          <div className="md:col-span-2 flex flex-col">
            {active ? <>
              <div className="p-4 border-b">
                <div className="font-heading font-bold">{active.name}</div>
                <div className="text-xs text-muted-foreground">{active.email} · <span className="uppercase tracking-wider">{active.role}</span></div>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
                {msgs.map((m) => {
                  const mine = m.from_id === user?.id;
                  return (
                    <div key={m.id} data-testid={`msg-${m.id}`} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                      <div className={`max-w-[75%] px-3 py-2 rounded-2xl ${mine ? "bg-vayu-sky text-white" : "bg-white border"}`}>
                        <div className="whitespace-pre-wrap text-sm">{m.body}</div>
                        <div className={`text-[10px] mt-1 ${mine ? "text-white/70" : "text-muted-foreground"}`}>{new Date(m.created_at).toLocaleTimeString()}</div>
                      </div>
                    </div>
                  );
                })}
                {!msgs.length && <p className="text-sm text-muted-foreground text-center mt-8">No messages yet — say hi 👋</p>}
                <div ref={endRef} />
              </div>
              <div className="p-3 border-t flex gap-2">
                <Input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()}
                  placeholder="Type a message…" data-testid="msg-input" />
                <Button onClick={send} className="bg-vayu-sky text-white" data-testid="msg-send"><Send size={16} /></Button>
              </div>
            </> : <div className="flex-1 flex items-center justify-center text-muted-foreground">Select a contact to start.</div>}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
