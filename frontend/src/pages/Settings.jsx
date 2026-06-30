import React, { useState } from "react";
import api from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { KeyRound } from "lucide-react";
import { toast } from "sonner";

export default function Settings() {
  const { user } = useAuth();
  const [cur, setCur] = useState("");
  const [nxt, setNxt] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (nxt.length < 4) return toast.error("New password must be at least 4 characters");
    if (nxt !== confirm) return toast.error("Passwords do not match");
    setBusy(true);
    try {
      await api.post("/auth/change-password", { current_password: cur, new_password: nxt });
      toast.success("Password updated");
      setCur(""); setNxt(""); setConfirm("");
    } catch (err) {
      toast.error(err.response?.data?.detail || "Failed to update password");
    } finally { setBusy(false); }
  };

  return (
    <div className="space-y-5 max-w-2xl" data-testid="settings-page">
      <div>
        <h1 className="font-heading text-3xl font-extrabold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">Manage your account.</p>
      </div>

      <Card className="rounded-2xl border-slate-200">
        <CardHeader><CardTitle className="font-heading flex items-center gap-2"><KeyRound size={18} /> Account</CardTitle></CardHeader>
        <CardContent>
          <div className="text-sm space-y-1 mb-4">
            <div><span className="text-muted-foreground">Name:</span> <b>{user?.name}</b></div>
            <div><span className="text-muted-foreground">Email:</span> {user?.email}</div>
            <div><span className="text-muted-foreground">Role:</span> <span className="uppercase tracking-wider text-xs">{user?.role}</span></div>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-slate-200">
        <CardHeader><CardTitle className="font-heading">Change Password</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={submit} className="space-y-3 max-w-md">
            <div>
              <Label>Current password</Label>
              <Input data-testid="cur-pwd" type="password" value={cur} onChange={(e) => setCur(e.target.value)} required />
            </div>
            <div>
              <Label>New password</Label>
              <Input data-testid="new-pwd" type="password" value={nxt} onChange={(e) => setNxt(e.target.value)} required />
            </div>
            <div>
              <Label>Confirm new password</Label>
              <Input data-testid="confirm-pwd" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
            </div>
            <Button data-testid="save-pwd" type="submit" disabled={busy} className="bg-vayu-sky hover:bg-vayu-skyDark text-white">
              {busy ? "Saving…" : "Update password"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
