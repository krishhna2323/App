import React, { useEffect, useRef } from "react";
import api from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { playBeep } from "@/lib/audio";
import { toast } from "sonner";

// Global event so other components (e.g., Students page) can react to alerts.
const seen = new Set();

export default function AlertWatcher() {
  const { user } = useAuth();
  const ref = useRef();

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    const tick = async () => {
      try {
        const { data } = await api.get("/alerts?active=true");
        for (const a of data) {
          if (seen.has(a.id)) continue;
          seen.add(a.id);
          playBeep(3);
          toast.warning(a.message, {
            description: `Bus ${a.bus_number}`,
            duration: 8000,
            action: {
              label: "Acknowledge",
              onClick: async () => {
                try {
                  await api.post(`/alerts/${a.id}/ack`);
                } catch (err) {
                  console.error("Acknowledge alert failed:", err);
                }
              },
            },
          });
          window.dispatchEvent(new CustomEvent("vayu-alert", { detail: a }));
        }
      } catch (err) {
        // Network blips during polling are non-fatal; log for visibility.
        console.debug("Alert poll failed:", err?.message || err);
      }
    };
    ref.current = setInterval(tick, 4000);
    tick();
    return () => { cancelled = true; clearInterval(ref.current); };
  }, [user]);

  return null;
}
