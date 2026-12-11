import * as React from "react";
import { RetroReviewView } from "./RetroReviewView";
import { TicketDeskApp } from "@/features/ticket-desk/TicketDeskApp";
import { MeetingMinutesApp } from "@/features/meeting-minutes/MeetingMinutesApp";
import { MeetingResolutionsApp } from "@/features/meeting-resolutions/MeetingResolutionsApp";
import { IncidentLogApp } from "@/features/incident-log/IncidentLogApp";
import { useNavigate } from "@tanstack/react-router";

function SafeRedirect({ to }: { to: string }) {
  const navigate = useNavigate();
  const redirectedRef = React.useRef<string | null>(null);

  React.useEffect(() => {
    if (redirectedRef.current === to) return;
    redirectedRef.current = to;
    navigate({ to: to as any, replace: true });
  }, [navigate, to]);

  return null;
}

interface StandaloneAppViewProps {
  appId: string;
}

export function StandaloneAppView({ appId }: StandaloneAppViewProps) {
  if (appId === "roadmap") {
    return <SafeRedirect to="/milestone-manager" />;
  }

  if (appId === "retro") {
    return <RetroReviewView />;
  }

  if (appId === "ticket-desk") {
    return <TicketDeskApp />;
  }

  if (appId === "minutes") {
    return <MeetingMinutesApp />;
  }

  if (appId === "meeting-resolutions") {
    return <MeetingResolutionsApp />;
  }

  if (appId === "incident-log") {
    return <IncidentLogApp />;
  }

  return (
    <div className="p-8 text-center bg-card rounded-2xl border">
      <h2 className="text-lg font-bold text-foreground">Modul Belum Tersedia</h2>
      <p className="text-sm text-muted-foreground mt-2">
        Modul dengan ID &ldquo;{appId}&rdquo; tidak aktif atau belum menjadi MVP.
      </p>
    </div>
  );
}
