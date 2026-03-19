'use client';

import { useEffect, useRef, useState, Fragment, type ReactNode } from "react";
import { usePlayerLiveData } from "@/app/hooks/usePlayerLiveData";
import { classifyTransition, computeOverallLevel } from "@/app/alerting/engine";
import type { AthleteAlert, AthleteSnapshot, Level } from "@/app/alerting/types";

// ─── Mock Data ───
const ATHLETES = [
  { id: 1, name: "Marcus Johnson", position: "QB", number: 7, sleep: 8.2, soreness: 2, nutrition: 92, readiness: 94, status: "green", notes: "Peak form. 3-day upward trend in HRV.", img: "MJ" },
  { id: 2, name: "DeAndre Williams", position: "WR", number: 14, sleep: 5.1, soreness: 7, nutrition: 68, readiness: 42, status: "red", notes: "Flagged: sleep deficit 3 consecutive nights. Reported hamstring tightness.", img: "DW" },
  { id: 3, name: "Caleb Rivera", position: "LB", number: 55, sleep: 7.4, soreness: 4, nutrition: 85, readiness: 78, status: "yellow", notes: "Moderate soreness post yesterday's session. Hydration below target.", img: "CR" },
  { id: 4, name: "Isaiah Thompson", position: "RB", number: 22, sleep: 7.8, soreness: 3, nutrition: 90, readiness: 88, status: "green", notes: "Consistent metrics. Ready for full-contact drills.", img: "IT" },
  { id: 5, name: "Jaylen Carter", position: "CB", number: 3, sleep: 6.2, soreness: 6, nutrition: 74, readiness: 55, status: "yellow", notes: "Recovery day recommended. Elevated resting heart rate.", img: "JC" },
  { id: 6, name: "Tyler Brooks", position: "OL", number: 72, sleep: 8.0, soreness: 2, nutrition: 88, readiness: 91, status: "green", notes: "Strong recovery. Weight stable at target.", img: "TB" },
  { id: 7, name: "Andre Mitchell", position: "DE", number: 90, sleep: 4.8, soreness: 8, nutrition: 60, readiness: 31, status: "red", notes: "Critical: insomnia reported. Missed nutrition check-in. Schedule 1-on-1.", img: "AM" },
  { id: 8, name: "Malik Davis", position: "S", number: 21, sleep: 7.0, soreness: 5, nutrition: 82, readiness: 72, status: "yellow", notes: "Returning from ankle sprain. Cleared for non-contact only.", img: "MD" },
];

const EVENTS_TODAY = [
  { time: "7:00 AM", title: "Morning Walkthrough", location: "Indoor Practice Facility", type: "practice" },
  { time: "9:30 AM", title: "Position Meetings", location: "Film Room A-D", type: "meeting" },
  { time: "11:00 AM", title: "Team Lunch", location: "Nutrition Center", type: "meal" },
  { time: "1:00 PM", title: "Full Practice", location: "Outdoor Field 1", type: "practice" },
  { time: "3:30 PM", title: "Recovery & Treatment", location: "Athletic Training Room", type: "recovery" },
];

const MESSAGES_PREVIEW = [
  { from: "Coach Williams", preview: "Updated practice script for tomorrow's walkthrough is in Files", time: "9:12 AM", unread: true },
  { from: "Athletic Training", preview: "DeAndre Williams cleared for individual drills only today", time: "8:45 AM", unread: true },
  { from: "Operations", preview: "Bus departure for Saturday's game moved to 12:30 PM", time: "Yesterday", unread: false },
];

// ─── SVG Icons (matching Teamworks icon style) ───
const Icons = {
  dashboard: <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><rect x="2" y="2" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.6" /><rect x="11" y="2" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.6" /><rect x="2" y="11" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.6" /><rect x="11" y="11" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.6" /></svg>,
  messages: <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M3 4h14a1 1 0 011 1v8a1 1 0 01-1 1H6l-3 3V5a1 1 0 011-1z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /></svg>,
  calendar: <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><rect x="2.5" y="3.5" width="15" height="14" rx="1.5" stroke="currentColor" strokeWidth="1.6" /><path d="M2.5 7.5h15M6.5 2v3M13.5 2v3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>,
  forms: <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><rect x="3" y="2" width="14" height="16" rx="1.5" stroke="currentColor" strokeWidth="1.6" /><path d="M6.5 6.5h7M6.5 9.5h7M6.5 12.5h4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>,
  files: <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M4 2.5h7l5 5V17a.5.5 0 01-.5.5H4a.5.5 0 01-.5-.5V3a.5.5 0 01.5-.5z" stroke="currentColor" strokeWidth="1.6" /><path d="M11 2.5V7h4.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  profiles: <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="7" r="3.5" stroke="currentColor" strokeWidth="1.6" /><path d="M3.5 17.5c0-3.5 3-6 6.5-6s6.5 2.5 6.5 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>,
  travel: <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M10 2l2.5 5.5H18l-4.5 3.5 1.8 5.5L10 13l-5.3 3.5 1.8-5.5L2 7.5h5.5z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /></svg>,
  videos: <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><rect x="2" y="4" width="11" height="12" rx="1.5" stroke="currentColor" strokeWidth="1.6" /><path d="M13 8.5l5-3v9l-5-3z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /></svg>,
  ai: <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M10 2l1.2 3.6L15 4.4l-1.2 3.6L17.4 10l-3.6 1.2L15 15l-3.8-1.2L10 17.4l-1.2-3.6L5 15l1.2-3.8L2.6 10l3.6-1.2L5 5l3.8 1.2z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" /><circle cx="10" cy="10" r="2" stroke="currentColor" strokeWidth="1.4" /></svg>,
  help: <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><circle cx="9" cy="9" r="7" stroke="currentColor" strokeWidth="1.5" /><path d="M6.5 7a2.5 2.5 0 014.6 1.3c0 1.7-2.6 1.7-2.6 3.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /><circle cx="9" cy="14" r=".8" fill="currentColor" /></svg>,
  chevron: <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M5 3l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  send: <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M2 9l14-7-4 16-3.5-6.5z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" /><path d="M16 2l-8.5 8.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>,
  grid: <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><rect x="1.5" y="1.5" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.4" /><rect x="9.5" y="1.5" width="7" height="5" rx="1" stroke="currentColor" strokeWidth="1.4" /><rect x="1.5" y="9.5" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="1.4" /><rect x="11.5" y="9.5" width="5" height="7" rx="1" stroke="currentColor" strokeWidth="1.4" /></svg>,
  app: (letter: string, color: string) => <div style={{ width: 28, height: 28, borderRadius: 6, backgroundColor: color, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700, color: "#fff", fontFamily: "'Inter', sans-serif" }}>{letter}</div>,
};

// ─── Sidebar Nav Item ───
function NavItem({
  icon,
  label,
  active,
  onClick,
  badge,
  collapsed,
}: {
  icon: React.ReactNode;
  label: string;
  active: boolean;
  onClick: () => void;
  badge?: string;
  collapsed: boolean;
}) {
  return (
    <button onClick={onClick} title={label} style={{
      display: "flex", alignItems: "center", gap: 12,
      width: "100%", padding: collapsed ? "10px 0" : "10px 14px",
      justifyContent: collapsed ? "center" : "flex-start",
      border: "none", cursor: "pointer", borderRadius: 8,
      backgroundColor: active ? "#253A56" : "transparent",
      color: active ? "#fff" : "#8CA3BD",
      fontSize: 13.5, fontWeight: active ? 600 : 500,
      transition: "all 0.15s ease", position: "relative",
      fontFamily: "'Inter', sans-serif",
    }}>
      <span style={{ flexShrink: 0, display: "flex" }}>{icon}</span>
      {!collapsed && <span style={{ whiteSpace: "nowrap" }}>{label}</span>}
      {badge && <span style={{
        position: collapsed ? "absolute" : "relative",
        top: collapsed ? 4 : "auto", right: collapsed ? 8 : 0,
        marginLeft: collapsed ? 0 : "auto",
        width: 18, height: 18, borderRadius: 9,
        backgroundColor: "#E5484D", color: "#fff",
        fontSize: 10, fontWeight: 700, display: "flex",
        alignItems: "center", justifyContent: "center",
      }}>{badge}</span>}
    </button>
  );
}

// ─── Chat Message ───
function ChatMsg({ role, content, isTyping }: { role: "user" | "assistant"; content: string; isTyping?: boolean }) {
  const renderInline = (text: string, keyPrefix: string) => {
    const nodes: ReactNode[] = [];
    let pos = 0;
    let n = 0;

    const pushText = (t: string) => {
      if (!t) return;
      nodes.push(<Fragment key={`${keyPrefix}-t-${n++}`}>{t}</Fragment>);
    };

    while (pos < text.length) {
      // Find the next token start among:
      //  - code spans: `...`
      //  - bold spans: **...**
      //  - italic spans: *...*
      const idxCode = text.indexOf("`", pos);
      const idxBold = text.indexOf("**", pos);

      let idxItalic = -1;
      for (let j = text.indexOf("*", pos); j !== -1; j = text.indexOf("*", j + 1)) {
        if (text[j + 1] !== "*") {
          idxItalic = j;
          break;
        }
      }

      const candidates = [
        { type: "code" as const, idx: idxCode },
        { type: "bold" as const, idx: idxBold },
        { type: "italic" as const, idx: idxItalic },
      ].filter((c) => c.idx !== -1);

      if (candidates.length === 0) {
        pushText(text.slice(pos));
        break;
      }

      candidates.sort((a, b) => a.idx - b.idx);
      const next = candidates[0];

      if (next.idx > pos) pushText(text.slice(pos, next.idx));

      if (next.type === "code") {
        const end = text.indexOf("`", next.idx + 1);
        if (end === -1) {
          pushText(text.slice(next.idx, next.idx + 1));
          pos = next.idx + 1;
          continue;
        }
        const code = text.slice(next.idx + 1, end);
        nodes.push(
          <code
            key={`${keyPrefix}-c-${n++}`}
            style={{
              backgroundColor: "#E9ECEF",
              padding: "2px 6px",
              borderRadius: 6,
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: 12,
              color: "#1A2236",
            }}
          >
            {code}
          </code>,
        );
        pos = end + 1;
      } else if (next.type === "bold") {
        const end = text.indexOf("**", next.idx + 2);
        if (end === -1) {
          pushText(text.slice(next.idx, next.idx + 2));
          pos = next.idx + 2;
          continue;
        }
        const bold = text.slice(next.idx + 2, end);
        nodes.push(
          <strong key={`${keyPrefix}-b-${n++}`} style={{ fontWeight: 800, color: "inherit" }}>
            {bold}
          </strong>,
        );
        pos = end + 2;
      } else {
        const end = text.indexOf("*", next.idx + 1);
        if (end === -1) {
          pushText(text.slice(next.idx, next.idx + 1));
          pos = next.idx + 1;
          continue;
        }
        const italic = text.slice(next.idx + 1, end);
        nodes.push(
          <em key={`${keyPrefix}-i-${n++}`} style={{ color: "#5E6C84", fontStyle: "italic" }}>
            {italic}
          </em>,
        );
        pos = end + 1;
      }
    }

    return nodes;
  };

  const renderRichText = () => {
    const lines = content.split(/\r?\n/);
    const out: ReactNode[] = [];
    let i = 0;
    let block = 0;

    const isUnorderedItem = (l: string) => {
      const m = l.match(/^\s*(?:•|-|\*)\s+(.+)\s*$/);
      return m ? m[1] : null;
    };

    const isOrderedItem = (l: string) => {
      const m = l.match(/^\s*\d+[\.)]\s+(.+)\s*$/);
      return m ? m[1] : null;
    };

    const isHeading = (l: string) => {
      const m = l.match(/^(#{1,6})\s+(.+)\s*$/);
      return m ? { level: m[1].length, text: m[2] } : null;
    };

    const isHr = (l: string) => /^(\s*-{3,}\s*|\s*_{3,}\s*|\s*\*{3,}\s*)$/.test(l);

    while (i < lines.length) {
      const raw = lines[i];
      const t = raw.trim();
      if (!t) {
        i++;
        continue;
      }

      // Fenced code blocks
      if (t.startsWith("```")) {
        const lang = t.slice(3).trim();
        const codeLines: string[] = [];
        i++;
        while (i < lines.length && !lines[i].trim().startsWith("```")) {
          codeLines.push(lines[i]);
          i++;
        }
        // Skip closing fence if present
        if (i < lines.length && lines[i].trim().startsWith("```")) i++;

        out.push(
          <div
            key={`code-${block++}`}
            style={{
              margin: "10px 0",
              padding: 12,
              borderRadius: 10,
              backgroundColor: "#0B1220",
              border: "1px solid rgba(255,255,255,0.08)",
              overflowX: "auto",
            }}
          >
            {lang ? (
              <div style={{ fontSize: 11, color: "#93C5FD", fontWeight: 700, marginBottom: 6 }}>{lang}</div>
            ) : null}
            <pre style={{ margin: 0, fontFamily: "'JetBrains Mono', monospace", fontSize: 12.5, color: "#E5E7EB" }}>
              {codeLines.join("\n")}
            </pre>
          </div>,
        );
        continue;
      }

      const heading = isHeading(t);
      if (heading) {
        const size = heading.level === 1 ? 18 : heading.level === 2 ? 16 : heading.level === 3 ? 14.5 : 13.5;
        out.push(
          <div
            key={`h-${block++}`}
            style={{
              fontWeight: 900,
              color: "#1A2236",
              margin: "10px 0 6px",
              fontSize: size,
              letterSpacing: "-0.01em",
            }}
          >
            {renderInline(heading.text, `h-${block}`)}
          </div>,
        );
        i++;
        continue;
      }

      if (isHr(t)) {
        out.push(<div key={`hr-${block++}`} style={{ height: 1, backgroundColor: "#E2E5EA", margin: "12px 0" }} />);
        i++;
        continue;
      }

      const uItem = isUnorderedItem(raw);
      if (uItem) {
        const items: string[] = [uItem];
        i++;
        while (i < lines.length) {
          const next = lines[i];
          const nextItem = isUnorderedItem(next);
          if (!nextItem) break;
          items.push(nextItem);
          i++;
        }

        out.push(
          <ul key={`ul-${block++}`} style={{ margin: "6px 0 10px", paddingLeft: 18 }}>
            {items.map((it, idx) => (
              <li key={`ul-${block}-${idx}`} style={{ marginBottom: 6, color: "inherit" }}>
                {renderInline(it, `ul-${block}-${idx}`)}
              </li>
            ))}
          </ul>,
        );
        continue;
      }

      const oItem = isOrderedItem(raw);
      if (oItem) {
        const items: string[] = [oItem];
        i++;
        while (i < lines.length) {
          const next = lines[i];
          const nextItem = isOrderedItem(next);
          if (!nextItem) break;
          items.push(nextItem);
          i++;
        }

        out.push(
          <ol key={`ol-${block++}`} style={{ margin: "6px 0 10px", paddingLeft: 20 }}>
            {items.map((it, idx) => (
              <li key={`ol-${block}-${idx}`} style={{ marginBottom: 6, color: "inherit" }}>
                {renderInline(it, `ol-${block}-${idx}`)}
              </li>
            ))}
          </ol>,
        );
        continue;
      }

      // Paragraph: collect until blank line or a block that can start a new one
      const paraLines: string[] = [raw];
      i++;
      while (i < lines.length) {
        const l = lines[i];
        const lt = l.trim();
        if (!lt) break;
        if (lt.startsWith("```")) break;
        if (isHr(lt)) break;
        if (isHeading(lt)) break;
        if (isUnorderedItem(l)) break;
        if (isOrderedItem(l)) break;
        paraLines.push(l);
        i++;
      }

      out.push(
        <p key={`p-${block++}`} style={{ margin: "8px 0", color: "inherit", fontSize: 13.5, lineHeight: 1.65 }}>
          {paraLines.map((pl, idx) => (
            <Fragment key={`p-${block}-${idx}`}>
              {idx > 0 ? <br /> : null}
              {renderInline(pl, `p-${block}-${idx}`)}
            </Fragment>
          ))}
        </p>,
      );
    }

    return out.length ? out : <span style={{ color: "#5E6C84" }}>(No response)</span>;
  };

  return (
    <div style={{
      display: "flex", gap: 10, marginBottom: 16,
      flexDirection: role === "user" ? "row-reverse" : "row",
      animation: "twFadeIn 0.25s ease",
    }}>
      {role === "assistant" && (
        <div style={{
          width: 32, height: 32, borderRadius: 8, flexShrink: 0,
          background: "linear-gradient(135deg, #1A6DFF, #0052CC)",
          display: "flex", alignItems: "center", justifyContent: "center",
          marginTop: 2,
        }}>
          <svg width="16" height="16" viewBox="0 0 20 20" fill="none"><path d="M10 2l1.2 3.6L15 4.4l-1.2 3.6L17.4 10l-3.6 1.2L15 15l-3.8-1.2L10 17.4l-1.2-3.6L5 15l1.2-3.8L2.6 10l3.6-1.2L5 5l3.8 1.2z" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" /></svg>
        </div>
      )}
      <div style={{
        maxWidth: "85%", padding: "10px 14px", borderRadius: 12,
        backgroundColor: role === "user" ? "#0052CC" : "#F4F5F7",
        color: role === "user" ? "#fff" : "#1A2236",
        fontSize: 13.5, lineHeight: 1.65, whiteSpace: "pre-wrap",
        border: role === "user" ? "none" : "1px solid #E2E5EA",
      }}>
        {isTyping ? (
          <div style={{ display: "flex", gap: 5, padding: "4px 8px" }}>
            {[0, 1, 2].map(i => <span key={i} style={{ width: 6, height: 6, borderRadius: "50%", backgroundColor: "#9CA3B0", animation: `twBounce 1.2s infinite ${i * 0.15}s` }} />)}
          </div>
        ) : (
          renderRichText()
        )}
      </div>
    </div>
  );
}

// ─── Main App ───
export default function TeamworksHub() {
  type Message = { role: "user" | "assistant"; content: string };

  const [activeNav, setActiveNav] = useState("ai");
  const [collapsed, setCollapsed] = useState(false);

  const [isSimulationPlaying, setIsSimulationPlaying] = useState(false);
  const { athletes: liveAthletes } = usePlayerLiveData({ intervalMs: 4000, enabled: isSimulationPlaying });
  const [athletes, setAthletes] = useState<AthleteSnapshot[]>(() =>
    ATHLETES.map((a) => ({
      ...a,
      // Keep the UI consistent with the threshold engine.
      status: computeOverallLevel(a),
    })),
  );
  const [selectedAthlete, setSelectedAthlete] = useState<AthleteSnapshot | null>(null);
  const [sessionAlerts, setSessionAlerts] = useState<AthleteAlert[]>([]);
  const [lastCheckAt, setLastCheckAt] = useState<number | null>(null);
  const prevOverallLevelByAthleteIdRef = useRef<Record<number, Level>>({});
  const rosterTopRef = useRef<HTMLDivElement | null>(null);
  const [toastViewTargetAthleteId, setToastViewTargetAthleteId] = useState<number | null>(null);
  const [aiTab, setAiTab] = useState("briefing");
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", content: `Good morning, Coach. Here's your AI briefing for today.\n\nI have real-time data across sleep, nutrition, soreness, and readiness for 8 active roster athletes.\n\nTry:\n• *"Pre-practice briefing"*\n• *"Who's flagged for fatigue?"*\n• *"Defensive unit status"*\n• *"Nutrition compliance report"*` },
  ]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, isTyping]);

  // Swap in live snapshots as they arrive.
  useEffect(() => {
    if (!liveAthletes.length) return;
    setAthletes(liveAthletes);
  }, [liveAthletes]);

  // Generate alerts only on overall level threshold crossings.
  useEffect(() => {
    if (!athletes.length) return;

    const newAlerts: AthleteAlert[] = [];

    for (const a of athletes) {
      const prev = prevOverallLevelByAthleteIdRef.current[a.id];
      const next = a.status;

      if (prev === undefined) {
        prevOverallLevelByAthleteIdRef.current[a.id] = next;
        continue;
      }

      if (prev === next) continue;

      const severity = classifyTransition(prev, next);
      if (severity) {
        const id =
          typeof crypto !== "undefined" && "randomUUID" in crypto
            ? crypto.randomUUID()
            : `${Date.now()}-${a.id}-${Math.random().toString(16).slice(2)}`;

        newAlerts.push({
          id,
          athleteId: a.id,
          athleteName: a.name,
          athleteNumber: a.number,
          athletePosition: a.position,
          fromLevel: prev,
          toLevel: next,
          severity,
          transitionAt: Date.now(),
          acked: false,
          metricsAtTransition: { readiness: a.readiness, soreness: a.soreness, sleep: a.sleep, nutrition: a.nutrition },
          recommendationStatus: "pending",
        });
      }

      prevOverallLevelByAthleteIdRef.current[a.id] = next;
    }

    if (newAlerts.length) setSessionAlerts((p) => [...p, ...newAlerts]);
  }, [athletes]);

  const recommendationFetchInFlightRef = useRef<Record<string, boolean>>({});

  // Fetch AI recommendations once per alert.
  useEffect(() => {
    const pending = sessionAlerts.filter(a => a.recommendationStatus === "pending");
    if (!pending.length) return;

    const teamContext = JSON.stringify({ eventsToday: EVENTS_TODAY });

    for (const a of pending) {
      if (recommendationFetchInFlightRef.current[a.id]) continue;
      recommendationFetchInFlightRef.current[a.id] = true;

      (async () => {
        try {
          const res = await fetch("/api/alert/recommendation", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              athlete: {
                id: a.athleteId,
                name: a.athleteName,
                position: a.athletePosition,
                number: a.athleteNumber,
                sleep: a.metricsAtTransition.sleep,
                soreness: a.metricsAtTransition.soreness,
                nutrition: a.metricsAtTransition.nutrition,
                readiness: a.metricsAtTransition.readiness,
              },
              alert: {
                severity: a.severity,
                fromLevel: a.fromLevel,
                toLevel: a.toLevel,
                transitionAt: a.transitionAt,
              },
              context: teamContext,
            }),
          });

          const data = (await res.json()) as { recommendation?: string; why?: string; error?: string };
          if (!res.ok || !data.recommendation) throw new Error(data.error || "AI recommendation failed");

          setSessionAlerts((prev) =>
            prev.map((x) =>
              x.id === a.id
                ? {
                    ...x,
                    recommendationStatus: "ready",
                    recommendation: {
                      recommendation: data.recommendation!,
                      why: typeof data.why === "string" ? data.why : undefined,
                    },
                  }
                : x,
            ),
          );
        } catch {
          setSessionAlerts((prev) =>
            prev.map((x) => (x.id === a.id ? { ...x, recommendationStatus: "error" } : x)),
          );
        } finally {
          recommendationFetchInFlightRef.current[a.id] = false;
        }
      })();
    }
  }, [sessionAlerts]);

  // Keep the detail panel in sync with the latest live snapshot.
  useEffect(() => {
    if (!selectedAthlete) return;
    const updated = athletes.find(a => a.id === selectedAthlete.id);
    if (updated) setSelectedAthlete(updated);
  }, [athletes, selectedAthlete]);

  // When the user clicks a toast action, switch to the roster tab and scroll it into view.
  useEffect(() => {
    if (toastViewTargetAthleteId === null) return;
    if (activeNav !== "ai" || aiTab !== "roster") return;

    const t = window.setTimeout(() => {
      rosterTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      setToastViewTargetAthleteId(null);
    }, 0);

    return () => window.clearTimeout(t);
  }, [toastViewTargetAthleteId, activeNav, aiTab]);

  const buildContext = () => {
    const roster = athletes.map((a) => ({
      id: a.id,
      name: a.name,
      position: a.position,
      number: a.number,
      sleepHours: a.sleep,
      soreness10: a.soreness,
      nutritionPct: a.nutrition,
      readinessPct: a.readiness,
      status: a.status,
      notes: a.notes,
    }));
    return JSON.stringify(
      {
        date: new Date().toISOString(),
        roster,
        eventsToday: EVENTS_TODAY,
        recentMessagesPreview: MESSAGES_PREVIEW,
      },
      null,
      2,
    );
  };

  const handleSend = async (text?: string) => {
    const msg = (text || input).trim();
    if (!msg) return;
    const lower = msg.toLowerCase();
    const isChangeQuery = lower.includes("last check") && (lower.includes("changed") || lower.includes("what changed") || lower.includes("what's changed"));

    setMessages(p => [...p, { role: "user", content: msg }]);
    setInput("");
    setIsTyping(true);

    try {
      const alertsSinceLastCheck = isChangeQuery
        ? (() => {
            const since = lastCheckAt ?? 0;
            const relevant = sessionAlerts.filter(a => a.transitionAt > since);

            if (!relevant.length) {
              return "No threshold-crossing alerts since your last check.";
            }

            return relevant
              .slice(-25)
              .map(a => {
                const timeLabel = new Date(a.transitionAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
                const rec =
                  a.recommendationStatus === "ready" && a.recommendation
                    ? a.recommendation.recommendation
                    : a.recommendationStatus === "error"
                      ? "Recommendation unavailable."
                      : "Generating recommendation...";
                return `- ${timeLabel}: ${a.athleteName} (#${a.athleteNumber}, ${a.athletePosition}) ${a.severity} (${a.fromLevel.toUpperCase()} → ${a.toLevel.toUpperCase()}). Metrics at transition: readiness ${a.metricsAtTransition.readiness}, soreness ${a.metricsAtTransition.soreness}/10, sleep ${a.metricsAtTransition.sleep}h, nutrition ${a.metricsAtTransition.nutrition}%. Recommendation: ${rec}`;
              })
              .join("\n");
          })()
        : undefined;

      const nextMessages = [...messages, { role: "user" as const, content: msg }];
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextMessages,
          context: buildContext(),
          alertsSinceLastCheck,
        }),
      });

      const data = (await res.json()) as { content?: string; error?: string };
      if (!res.ok || !data.content) {
        throw new Error(data.error || "AI request failed");
      }

      setMessages((p) => [...p, { role: "assistant", content: data.content! }]);
      if (isChangeQuery) setLastCheckAt(Date.now());
    } catch (e) {
      const errMsg = e instanceof Error ? e.message : "Unknown error";
      setMessages((p) => [
        ...p,
        {
          role: "assistant",
          content: `I couldn’t reach the AI service.\n\n**Error:** ${errMsg}\n\nIf you haven’t yet, add \`ANTHROPIC_API_KEY\` to \`.env.local\` and restart \`npm run dev\`.`,
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const greenCount = athletes.filter(a => a.status === "green").length;
  const yellowCount = athletes.filter(a => a.status === "yellow").length;
  const redCount = athletes.filter(a => a.status === "red").length;
  const avgReadiness = Math.round(athletes.reduce((s, a) => s + a.readiness, 0) / Math.max(athletes.length, 1));
  const criticalUnackedCount = sessionAlerts.filter(a => !a.acked && a.severity === "Critical").length;

  const sidebarW = collapsed ? 60 : 220;

  const NAV_ITEMS = [
    { id: "dashboard", icon: Icons.dashboard, label: "Dashboard" },
    { id: "messages", icon: Icons.messages, label: "Messages", badge: "2" },
    { id: "calendar", icon: Icons.calendar, label: "Calendar" },
    { id: "forms", icon: Icons.forms, label: "Forms" },
    { id: "files", icon: Icons.files, label: "Files" },
    { id: "videos", icon: Icons.videos, label: "Videos" },
    { id: "profiles", icon: Icons.profiles, label: "Profiles" },
    { id: "travel", icon: Icons.travel, label: "Travel" },
    { id: "ai", icon: Icons.ai, label: "AI Briefing", isNew: true, badge: criticalUnackedCount ? String(criticalUnackedCount) : undefined },
  ] as const;

  // ─── Dashboard Content ───
  const DashboardContent = () => (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 22, fontWeight: 700, color: "#1A2236", margin: 0 }}>Dashboard</h2>
        <p style={{ fontSize: 13.5, color: "#5E6C84", margin: "4px 0 0" }}>Welcome back, Coach. Here&apos;s what&apos;s happening today.</p>
      </div>
      {/* Quick Links Row */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginBottom: 24 }}>
        {[
          { label: "Messages", count: "2 unread", color: "#0052CC", icon: Icons.messages },
          { label: "Calendar", count: "5 events today", color: "#00875A", icon: Icons.calendar },
          { label: "Forms", count: "1 pending", color: "#FF991F", icon: Icons.forms },
          { label: "AI Briefing", count: "2 alerts", color: "#E5484D", icon: Icons.ai },
        ].map(q => (
          <button key={q.label} onClick={() => setActiveNav(q.label === "AI Briefing" ? "ai" : q.label.toLowerCase())} style={{
            padding: 16, borderRadius: 10, border: "1px solid #E2E5EA",
            backgroundColor: "#fff", cursor: "pointer", textAlign: "left",
            transition: "all 0.15s ease",
          }}>
            <div style={{ color: q.color, marginBottom: 8 }}>{q.icon}</div>
            <div style={{ fontSize: 14, fontWeight: 600, color: "#1A2236" }}>{q.label}</div>
            <div style={{ fontSize: 12.5, color: "#5E6C84", marginTop: 2 }}>{q.count}</div>
          </button>
        ))}
      </div>
      {/* Today's Schedule + Messages */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <div style={{ backgroundColor: "#fff", borderRadius: 10, border: "1px solid #E2E5EA", padding: 20 }}>
          <div style={{ fontSize: 15, fontWeight: 700, color: "#1A2236", marginBottom: 14 }}>Today&apos;s Schedule</div>
          {EVENTS_TODAY.map((e, i) => (
            <div key={i} style={{ display: "flex", gap: 12, padding: "10px 0", borderTop: i > 0 ? "1px solid #F4F5F7" : "none" }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: "#5E6C84", minWidth: 64, fontFamily: "'JetBrains Mono', monospace" }}>{e.time}</div>
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 600, color: "#1A2236" }}>{e.title}</div>
                <div style={{ fontSize: 12, color: "#8993A4" }}>{e.location}</div>
              </div>
            </div>
          ))}
        </div>
        <div style={{ backgroundColor: "#fff", borderRadius: 10, border: "1px solid #E2E5EA", padding: 20 }}>
          <div style={{ fontSize: 15, fontWeight: 700, color: "#1A2236", marginBottom: 14 }}>Recent Messages</div>
          {MESSAGES_PREVIEW.map((m, i) => (
            <div key={i} style={{ display: "flex", gap: 10, padding: "10px 0", borderTop: i > 0 ? "1px solid #F4F5F7" : "none", cursor: "pointer" }}>
              <div style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: "#E9ECEF", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, color: "#5E6C84", flexShrink: 0 }}>
                {m.from.split(" ").map(w => w[0]).join("")}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: 13.5, fontWeight: m.unread ? 700 : 500, color: "#1A2236" }}>{m.from}</span>
                  <span style={{ fontSize: 11, color: "#8993A4" }}>{m.time}</span>
                </div>
                <div style={{ fontSize: 12.5, color: "#5E6C84", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{m.preview}</div>
              </div>
              {m.unread && <span style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: "#0052CC", flexShrink: 0, marginTop: 8 }} />}
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  // ─── AI Briefing Content ───
  const AIBriefingContent = () => (
    <div style={{ height: "100%", display: "flex", flexDirection: "column" }}>
      {/* Module Header */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
          <h2 style={{ fontSize: 22, fontWeight: 700, color: "#1A2236", margin: 0 }}>AI Briefing</h2>
          <span style={{ fontSize: 10.5, fontWeight: 700, padding: "2px 8px", borderRadius: 10, backgroundColor: "#E6F0FF", color: "#0052CC", textTransform: "uppercase", letterSpacing: "0.05em" }}>Beta</span>
        </div>
        <p style={{ fontSize: 13.5, color: "#5E6C84", margin: 0 }}>AI-powered readiness insights across sleep, nutrition, soreness, and performance.</p>
      </div>
      {/* Tab Nav (Teamworks style) */}
      <div style={{ display: "flex", gap: 0, borderBottom: "2px solid #E2E5EA", marginBottom: 20 }}>
        {[
          { id: "briefing", label: "Briefing Agent" },
          { id: "roster", label: "Readiness Overview" },
        ].map(t => (
          <button key={t.id} onClick={() => setAiTab(t.id)} style={{
            padding: "10px 20px", fontSize: 13.5, fontWeight: 600,
            color: aiTab === t.id ? "#0052CC" : "#5E6C84",
            backgroundColor: "transparent", border: "none", cursor: "pointer",
            borderBottom: aiTab === t.id ? "2px solid #0052CC" : "2px solid transparent",
            marginBottom: -2, transition: "all 0.15s ease",
            fontFamily: "'Inter', sans-serif",
          }}>{t.label}</button>
        ))}
      </div>

      {aiTab === "roster" ? (
        /* ─── Readiness Overview Tab ─── */
        <div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 12 }}>
            <div>
              <div style={{ fontSize: 14.5, fontWeight: 800, color: "#1A2236", marginBottom: 4 }}>Live Simulation</div>
              <div style={{ fontSize: 12.5, color: "#5E6C84" }}>
                {isSimulationPlaying ? "Running (polling live data)..." : "Paused (no updates)"} 
              </div>
            </div>
            <button
              onClick={() => setIsSimulationPlaying(p => !p)}
              style={{
                padding: "10px 14px",
                borderRadius: 12,
                border: "1px solid #E2E5EA",
                backgroundColor: isSimulationPlaying ? "#F4F5F7" : "#0052CC",
                color: isSimulationPlaying ? "#1A2236" : "#fff",
                cursor: "pointer",
                fontSize: 12.5,
                fontWeight: 800,
                letterSpacing: "-0.01em",
              }}
            >
              {isSimulationPlaying ? "Pause" : "Play"}
            </button>
          </div>
          {/* Metric Cards */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginBottom: 20 }}>
            {[
              { label: "Team Readiness", value: `${avgReadiness}%`, color: avgReadiness >= 75 ? "#00875A" : "#FF991F" },
              { label: "Cleared", value: greenCount, color: "#00875A" },
              { label: "Modified", value: yellowCount, color: "#FF991F" },
              { label: "Flagged", value: redCount, color: "#E5484D" },
            ].map(m => (
              <div key={m.label} style={{ padding: 16, borderRadius: 10, backgroundColor: "#fff", border: "1px solid #E2E5EA" }}>
                <div style={{ fontSize: 11, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em", color: "#8993A4", marginBottom: 6 }}>{m.label}</div>
                <div style={{ fontSize: 26, fontWeight: 700, color: m.color, fontFamily: "'JetBrains Mono', monospace" }}>{m.value}</div>
              </div>
            ))}
          </div>
          {/* Roster Table */}
          <div ref={rosterTopRef} style={{ backgroundColor: "#fff", borderRadius: 10, border: "1px solid #E2E5EA", overflow: "hidden" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5 }}>
              <thead>
                <tr style={{ borderBottom: "1px solid #E2E5EA" }}>
                  {["Athlete", "Pos", "Status", "Sleep", "Soreness", "Nutrition", "Readiness"].map(h => (
                    <th key={h} style={{ padding: "12px 14px", textAlign: "left", fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "#8993A4" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {athletes.map(a => (
                  <tr key={a.id} onClick={() => setSelectedAthlete(selectedAthlete?.id === a.id ? null : a)} style={{ borderBottom: "1px solid #F4F5F7", cursor: "pointer", backgroundColor: selectedAthlete?.id === a.id ? "#F4F8FF" : "transparent", transition: "background-color 0.12s" }}>
                    <td style={{ padding: "12px 14px", fontWeight: 600, color: "#1A2236" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: "#E9ECEF", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700, color: "#5E6C84" }}>{a.img}</div>
                        {a.name}
                      </div>
                    </td>
                    <td style={{ padding: "12px 14px", color: "#5E6C84" }}>{a.position} #{a.number}</td>
                    <td style={{ padding: "12px 14px" }}>
                      <span style={{
                        display: "inline-flex", alignItems: "center", gap: 6,
                        padding: "3px 10px", borderRadius: 12, fontSize: 12, fontWeight: 600,
                        backgroundColor: a.status === "green" ? "#E3FCEF" : a.status === "yellow" ? "#FFFAE6" : "#FFEBE6",
                        color: a.status === "green" ? "#006644" : a.status === "yellow" ? "#FF8B00" : "#BF2600",
                      }}>
                        <span style={{ width: 7, height: 7, borderRadius: "50%", backgroundColor: a.status === "green" ? "#00875A" : a.status === "yellow" ? "#FF991F" : "#E5484D" }} />
                        {a.status === "green" ? "Cleared" : a.status === "yellow" ? "Modified" : "Flagged"}
                      </span>
                    </td>
                    <td style={{ padding: "12px 14px", fontFamily: "'JetBrains Mono', monospace", fontSize: 13, color: a.sleep >= 7 ? "#00875A" : a.sleep >= 6 ? "#FF991F" : "#E5484D" }}>{a.sleep}h</td>
                    <td style={{ padding: "12px 14px", fontFamily: "'JetBrains Mono', monospace", fontSize: 13, color: a.soreness <= 3 ? "#00875A" : a.soreness <= 5 ? "#FF991F" : "#E5484D" }}>{a.soreness}/10</td>
                    <td style={{ padding: "12px 14px", fontFamily: "'JetBrains Mono', monospace", fontSize: 13, color: a.nutrition >= 80 ? "#00875A" : a.nutrition >= 70 ? "#FF991F" : "#E5484D" }}>{a.nutrition}%</td>
                    <td style={{ padding: "12px 14px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <div style={{ flex: 1, height: 6, backgroundColor: "#E9ECEF", borderRadius: 3, overflow: "hidden" }}>
                          <div style={{ width: `${a.readiness}%`, height: "100%", borderRadius: 3, backgroundColor: a.readiness >= 80 ? "#00875A" : a.readiness >= 60 ? "#FF991F" : "#E5484D", transition: "width 0.8s ease" }} />
                        </div>
                        <span style={{ fontSize: 12, fontWeight: 600, fontFamily: "'JetBrains Mono', monospace", color: "#5E6C84", minWidth: 32 }}>{a.readiness}%</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {/* Detail Panel */}
          {selectedAthlete && (
            <div style={{ marginTop: 16, padding: 20, backgroundColor: "#fff", borderRadius: 10, border: "1px solid #E2E5EA", animation: "twFadeIn 0.25s ease" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                <div>
                  <div style={{ fontSize: 17, fontWeight: 700, color: "#1A2236" }}>{selectedAthlete.name}</div>
                  <div style={{ fontSize: 13, color: "#5E6C84" }}>{selectedAthlete.position} #{selectedAthlete.number}</div>
                </div>
                <span style={{
                  padding: "4px 12px", borderRadius: 12, fontSize: 12, fontWeight: 600,
                  backgroundColor: selectedAthlete.status === "green" ? "#E3FCEF" : selectedAthlete.status === "yellow" ? "#FFFAE6" : "#FFEBE6",
                  color: selectedAthlete.status === "green" ? "#006644" : selectedAthlete.status === "yellow" ? "#FF8B00" : "#BF2600",
                }}>{selectedAthlete.status === "green" ? "Cleared" : selectedAthlete.status === "yellow" ? "Modified" : "Flagged"}</span>
              </div>
              <div style={{ padding: 14, backgroundColor: "#FAFBFC", borderRadius: 8, border: "1px solid #E9ECEF", fontSize: 13.5, color: "#1A2236", lineHeight: 1.6 }}>
                <span style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "#8993A4" }}>AI Notes: </span>
                {selectedAthlete.notes}
              </div>

              <div style={{ marginTop: 14 }}>
                <div style={{ fontSize: 11, fontWeight: 900, textTransform: "uppercase", letterSpacing: "0.06em", color: "#8993A4", marginBottom: 10 }}>
                  Recent Alerts
                </div>

                {(() => {
                  const recent = sessionAlerts
                    .filter(x => x.athleteId === selectedAthlete.id)
                    .slice(-5)
                    .reverse();

                  if (!recent.length) {
                    return (
                      <div style={{ padding: 12, borderRadius: 10, backgroundColor: "#F4F5F7", border: "1px solid #E2E5EA", color: "#5E6C84", fontSize: 12.5 }}>
                        No threshold-crossing alerts yet in this session.
                      </div>
                    );
                  }

                  return (
                    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                      {recent.map((al) => {
                        const isCritical = al.severity === "Critical";
                        const accent = isCritical ? "#E5484D" : al.severity === "Warning" ? "#FF991F" : "#00875A";
                        const bg = isCritical ? "#FFEBE6" : al.severity === "Warning" ? "#FFFAE6" : "#E3FCEF";
                        const border = isCritical ? "rgba(229,72,77,0.35)" : al.severity === "Warning" ? "rgba(255,153,31,0.35)" : "rgba(0,135,90,0.25)";

                        const timeLabel = new Date(al.transitionAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
                        const recText =
                          al.recommendationStatus === "ready" && al.recommendation
                            ? al.recommendation.recommendation
                            : al.recommendationStatus === "error"
                              ? "Recommendation unavailable."
                              : "Generating recommendation...";

                        return (
                          <div key={al.id} style={{ borderRadius: 12, padding: 12, backgroundColor: bg, border: `1px solid ${border}` }}>
                            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start" }}>
                              <div style={{ minWidth: 0 }}>
                                <div style={{ fontSize: 11, fontWeight: 900, textTransform: "uppercase", letterSpacing: "0.06em", color: accent }}>
                                  {al.severity}
                                </div>
                                <div style={{ fontSize: 12.5, color: "#5E6C84", marginTop: 3 }}>
                                  {timeLabel} • {al.fromLevel.toUpperCase()} → {al.toLevel.toUpperCase()}
                                </div>
                              </div>
                              {al.acked ? (
                                <span style={{ fontSize: 11, fontWeight: 800, color: "#5E6C84", backgroundColor: "#fff", border: "1px solid #E2E5EA", padding: "4px 8px", borderRadius: 10 }}>
                                  Acknowledged
                                </span>
                              ) : null}
                            </div>

                            <div style={{ marginTop: 8, fontSize: 12.5, lineHeight: 1.45, color: "#1A2236" }}>
                              {recText}
                              {al.recommendationStatus === "ready" && al.recommendation?.why ? (
                                <div style={{ fontSize: 12, color: "#5E6C84", marginTop: 6 }}>
                                  <em>{al.recommendation.why}</em>
                                </div>
                              ) : null}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* ─── Briefing Agent Tab ─── */
        <div style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }}>
          <div style={{ flex: 1, overflowY: "auto", paddingRight: 4 }}>
            {messages.map((m, i) => <ChatMsg key={i} role={m.role} content={m.content} />)}
            {isTyping && <ChatMsg role="assistant" content="" isTyping />}
            <div ref={chatEndRef} />
          </div>
          {/* Quick Actions */}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", padding: "10px 0" }}>
            {["Pre-practice briefing", "Who's flagged for fatigue?", "Defensive unit status", "Nutrition report"].map(q => (
              <button
                key={q}
                onClick={() => handleSend(q)}
                style={{
                  padding: "6px 14px", borderRadius: 16, fontSize: 12.5, fontWeight: 500,
                  backgroundColor: "#F4F5F7", color: "#5E6C84", border: "1px solid #E2E5EA",
                  cursor: "pointer", transition: "all 0.15s ease",
                  fontFamily: "'Inter', sans-serif",
                }}
                onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.backgroundColor = "#E6F0FF"; (e.currentTarget as HTMLButtonElement).style.color = "#0052CC"; (e.currentTarget as HTMLButtonElement).style.borderColor = "#B3D4FF"; }}
                onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.backgroundColor = "#F4F5F7"; (e.currentTarget as HTMLButtonElement).style.color = "#5E6C84"; (e.currentTarget as HTMLButtonElement).style.borderColor = "#E2E5EA"; }}
              >{q}</button>
            ))}
          </div>
          {/* Input */}
          <div style={{
            display: "flex", gap: 8, alignItems: "center",
            padding: "10px 14px", borderRadius: 10,
            backgroundColor: "#fff", border: "1px solid #E2E5EA",
          }}>
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handleSend()}
              placeholder="Ask about your team's readiness..."
              style={{ flex: 1, border: "none", outline: "none", fontSize: 13.5, color: "#1A2236", fontFamily: "'Inter', sans-serif", backgroundColor: "transparent" }}
            />
            <button onClick={() => handleSend()} disabled={!input.trim()} style={{
              width: 34, height: 34, borderRadius: 8, border: "none",
              backgroundColor: input.trim() ? "#0052CC" : "#F4F5F7",
              color: input.trim() ? "#fff" : "#B3BAC5",
              cursor: input.trim() ? "pointer" : "default",
              display: "flex", alignItems: "center", justifyContent: "center",
              transition: "all 0.15s ease",
            }}>{Icons.send}</button>
          </div>
        </div>
      )}
    </div>
  );

  // ─── Placeholder for other modules ───
  const PlaceholderContent = ({ title }: { title: string }) => (
    <div>
      <h2 style={{ fontSize: 22, fontWeight: 700, color: "#1A2236", margin: "0 0 8px" }}>{title}</h2>
      <p style={{ fontSize: 13.5, color: "#8993A4" }}>This module is part of Teamworks Hub. Select <strong style={{ color: "#0052CC", cursor: "pointer" }} onClick={() => setActiveNav("ai")}>AI Briefing</strong> in the sidebar to view the demo.</p>
    </div>
  );

  return (
    <div style={{ display: "flex", height: "100vh", fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif", backgroundColor: "#F4F5F7", overflow: "hidden" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;600;700&display=swap');
        @keyframes twFadeIn { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes twBounce { 0%,60%,100% { transform: translateY(0); } 30% { transform: translateY(-4px); } }
        @keyframes twPulse { 0%,100% { opacity: 1; } 50% { opacity: .5; } }
        @keyframes twToastIn { from { opacity: 0; transform: translate(10px, -10px); } to { opacity: 1; transform: translate(0,0); } }
        input::placeholder { color: #B3BAC5; }
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 5px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #D5DAE1; border-radius: 3px; }
        button:hover { filter: brightness(0.97); }
      `}</style>

      {/* ─── Toasts (Critical/Warning) ─── */}
      <div style={{
        position: "fixed",
        top: 16,
        right: 16,
        zIndex: 9999,
        display: "flex",
        flexDirection: "column",
        gap: 12,
        width: 360,
        pointerEvents: "none",
      }}>
        {sessionAlerts
          .filter(a => !a.acked && (a.severity === "Critical" || a.severity === "Warning"))
          .slice(-4)
          .reverse()
          .map((a) => {
            const isCritical = a.severity === "Critical";
            const accent = isCritical ? "#E5484D" : "#FF991F";
            const bg = isCritical ? "#FFEBE6" : "#FFFAE6";
            const border = isCritical ? "rgba(229,72,77,0.35)" : "rgba(255,153,31,0.35)";
            const transitionText = `${a.fromLevel.toUpperCase()} → ${a.toLevel.toUpperCase()}`;
            const recText =
              a.recommendationStatus === "ready" && a.recommendation
                ? a.recommendation.recommendation
                : a.recommendationStatus === "error"
                  ? "Recommendation unavailable."
                  : "Generating recommendation...";

            return (
              <div
                key={a.id}
                style={{
                  pointerEvents: "auto",
                  animation: "twToastIn 0.25s ease",
                  backgroundColor: bg,
                  border: `1px solid ${border}`,
                  borderRadius: 12,
                  padding: 14,
                  boxShadow: "0 14px 35px rgba(0,0,0,0.10)",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, marginBottom: 8 }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 11, fontWeight: 900, textTransform: "uppercase", letterSpacing: "0.06em", color: accent }}>
                      {a.severity}
                    </div>
                    <div style={{ fontSize: 13.5, fontWeight: 800, color: "#1A2236", marginTop: 4, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {a.athleteName} (#{a.athleteNumber})
                    </div>
                    <div style={{ fontSize: 12.5, color: "#5E6C84", marginTop: 3 }}>
                      {transitionText}
                    </div>
                  </div>
                </div>

                <div style={{ fontSize: 12.5, color: "#1A2236", lineHeight: 1.4, marginBottom: 10 }}>
                  {recText}
                  {a.recommendationStatus === "ready" && a.recommendation?.why ? (
                    <div style={{ fontSize: 12, color: "#5E6C84", marginTop: 6 }}>
                      <em>{a.recommendation.why}</em>
                    </div>
                  ) : null}
                </div>

                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button
                    onClick={() => {
                      const updated = athletes.find(x => x.id === a.athleteId);
                      if (updated) setSelectedAthlete(updated);
                      setToastViewTargetAthleteId(a.athleteId);
                      setActiveNav("ai");
                      setAiTab("roster");
                    }}
                    style={{
                      padding: "7px 10px",
                      borderRadius: 10,
                      fontSize: 12.5,
                      fontWeight: 700,
                      border: `1px solid ${border}`,
                      backgroundColor: "#fff",
                      cursor: "pointer",
                      color: "#1A2236",
                    }}
                  >
                    View in Roster
                  </button>
                  <button
                    onClick={() => {
                      setSessionAlerts(prev => prev.map(x => (x.id === a.id ? { ...x, acked: true } : x)));
                    }}
                    style={{
                      padding: "7px 10px",
                      borderRadius: 10,
                      fontSize: 12.5,
                      fontWeight: 800,
                      border: "none",
                      backgroundColor: accent,
                      cursor: "pointer",
                      color: "#fff",
                    }}
                  >
                    Acknowledge
                  </button>
                </div>
              </div>
            );
          })}
      </div>

      {/* ═══ LEFT SIDEBAR ═══ */}
      <div style={{
        width: sidebarW, height: "100vh", backgroundColor: "#132240",
        display: "flex", flexDirection: "column", transition: "width 0.2s ease",
        flexShrink: 0, overflow: "hidden",
      }}>
        {/* Logo + Collapse */}
        <div style={{ padding: collapsed ? "16px 10px" : "16px 16px", display: "flex", alignItems: "center", justifyContent: collapsed ? "center" : "space-between", borderBottom: "1px solid #1E3A5F" }}>
          {!collapsed && (
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <svg width="26" height="26" viewBox="0 0 26 26" fill="none"><rect width="26" height="26" rx="6" fill="#0052CC" /><text x="13" y="18" textAnchor="middle" fill="#fff" fontSize="14" fontWeight="800" fontFamily="Inter">T</text></svg>
              <span style={{ fontSize: 15, fontWeight: 700, color: "#fff", letterSpacing: "-0.02em" }}>Teamworks</span>
            </div>
          )}
          <button onClick={() => setCollapsed(!collapsed)} style={{
            width: 28, height: 28, borderRadius: 6, border: "none",
            backgroundColor: "#1E3A5F", color: "#8CA3BD", cursor: "pointer",
            display: "flex", alignItems: "center", justifyContent: "center",
            transform: collapsed ? "rotate(0deg)" : "rotate(180deg)",
            transition: "transform 0.2s ease",
          }}>{Icons.chevron}</button>
        </div>

        {/* Team Switcher */}
        <div style={{ padding: collapsed ? "12px 10px" : "12px 14px", borderBottom: "1px solid #1E3A5F" }}>
          <button style={{
            width: "100%", display: "flex", alignItems: "center", gap: 10,
            padding: collapsed ? "8px 0" : "8px 10px",
            justifyContent: collapsed ? "center" : "flex-start",
            borderRadius: 8, border: "none", backgroundColor: "#1E3A5F",
            color: "#fff", cursor: "pointer", fontSize: 13, fontWeight: 600,
            fontFamily: "'Inter', sans-serif",
          }}>
            <div style={{ width: 28, height: 28, borderRadius: 6, backgroundColor: "#FF5630", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 800, flexShrink: 0 }}>W</div>
            {!collapsed && (
              <>
                <span style={{ flex: 1, textAlign: "left" }}>Warriors Football</span>
                <span style={{ color: "#8CA3BD", transform: "rotate(90deg)" }}>{Icons.chevron}</span>
              </>
            )}
          </button>
        </div>

        {/* Nav Items */}
        <div style={{ flex: 1, padding: collapsed ? "12px 8px" : "12px 10px", display: "flex", flexDirection: "column", gap: 2, overflowY: "auto" }}>
          {NAV_ITEMS.map(item => (
            <div key={item.id} style={{ position: "relative" }}>
              <NavItem
                icon={item.icon}
                label={item.label}
                active={activeNav === item.id}
                badge={("badge" in item && item.badge) ? item.badge : undefined}
                collapsed={collapsed}
                onClick={() => setActiveNav(item.id)}
              />
              {"isNew" in item && item.isNew && !collapsed && (
                <span style={{
                  position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)",
                  fontSize: 9, fontWeight: 700, padding: "2px 6px", borderRadius: 8,
                  backgroundColor: "#0052CC", color: "#fff", textTransform: "uppercase",
                  letterSpacing: "0.05em",
                }}>New</span>
              )}
            </div>
          ))}
        </div>

        {/* App Switcher */}
        <div style={{ borderTop: "1px solid #1E3A5F", padding: collapsed ? "10px 8px" : "10px 14px" }}>
          {!collapsed && <div style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "#5A7899", marginBottom: 8, paddingLeft: 4 }}>Apps</div>}
          <div style={{ display: "flex", gap: 6, justifyContent: collapsed ? "center" : "flex-start", flexWrap: "wrap" }}>
            {[
              { letter: "H", color: "#0052CC", label: "Hub" },
              { letter: "A", color: "#00875A", label: "AMS" },
              { letter: "C", color: "#6554C0", label: "Compliance" },
              { letter: "N", color: "#FF991F", label: "Nutrition" },
            ].map(app => (
              <div key={app.letter} title={app.label} style={{ cursor: "pointer" }}>
                {Icons.app(app.letter, app.color)}
              </div>
            ))}
          </div>
        </div>

        {/* Help + User */}
        <div style={{ borderTop: "1px solid #1E3A5F", padding: collapsed ? "10px 8px" : "10px 14px", display: "flex", flexDirection: "column", gap: 4 }}>
          <button style={{
            display: "flex", alignItems: "center", gap: 10, width: "100%",
            padding: collapsed ? "8px 0" : "8px 10px",
            justifyContent: collapsed ? "center" : "flex-start",
            border: "none", backgroundColor: "transparent", color: "#8CA3BD",
            cursor: "pointer", borderRadius: 6, fontSize: 13,
            fontFamily: "'Inter', sans-serif",
          }}>
            {Icons.help}
            {!collapsed && <span>Help & Support</span>}
          </button>
          <div style={{
            display: "flex", alignItems: "center", gap: 10,
            padding: collapsed ? "8px 0" : "8px 10px",
            justifyContent: collapsed ? "center" : "flex-start",
          }}>
            <div style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: "#0052CC", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, color: "#fff", flexShrink: 0 }}>CW</div>
            {!collapsed && (
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, color: "#E2E8F0" }}>Coach Williams</div>
                <div style={{ fontSize: 11, color: "#5A7899" }}>Head Coach</div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ═══ MAIN CONTENT ═══ */}
      <div style={{ flex: 1, overflow: "auto", padding: 28 }}>
        {activeNav === "dashboard" && <DashboardContent />}
        {/* Call as a function to avoid remounting a nested component type on each keystroke */}
        {activeNav === "ai" && AIBriefingContent()}
        {!["dashboard", "ai"].includes(activeNav) && <PlaceholderContent title={NAV_ITEMS.find(n => n.id === activeNav)?.label || ""} />}
      </div>
    </div>
  );
}

