import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";
import { dateTimeLocal, formatDate } from "@/lib/store";

const WEEKDAYS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
const MONTHS = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];

function parts(value?: string) {
  const local = dateTimeLocal(value);
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(local);
  if (!match) return null;
  return { year: Number(match[1]), month: Number(match[2]) - 1, day: Number(match[3]), time: `${match[4]}:${match[5]}`, key: match[1] + match[2] + match[3] };
}

function stamp(year: number, month: number, day: number, time: string) {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${year}-${pad(month + 1)}-${pad(day)}T${time}`;
}

function cellsFor(year: number, month: number) {
  const offset = (new Date(year, month, 1).getDay() + 6) % 7;
  const count = new Date(year, month + 1, 0).getDate();
  const cells: Array<number | null> = Array.from({ length: offset }, () => null);
  for (let day = 1; day <= count; day += 1) cells.push(day);
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

export function StayCalendar({ mode, start, end, onStart, onEnd, onRange }: { mode: "range" | "day"; start: string; end?: string; onStart: (value: string) => void; onEnd?: (value: string) => void; onRange?: (start: string, end: string) => void }) {
  const startParts = parts(start);
  const endParts = parts(end);
  const today = new Date();
  const [cursor, setCursor] = useState(() => ({ year: startParts?.year ?? today.getFullYear(), month: startParts?.month ?? today.getMonth() }));
  const [awaitingEnd, setAwaitingEnd] = useState(false);
  const cells = useMemo(() => cellsFor(cursor.year, cursor.month), [cursor]);

  const choose = (day: number) => {
    const time = "12:00";
    if (mode === "day") {
      onStart(stamp(cursor.year, cursor.month, day, startParts?.time ?? time));
      return;
    }
    const picked = stamp(cursor.year, cursor.month, day, "00:00").slice(0, 10);
    const commit = (from: string, to: string) => { if (onRange) onRange(from, to); else { onStart(from); onEnd?.(to); } };
    if (!awaitingEnd || !startParts) {
      commit(stamp(cursor.year, cursor.month, day, "00:00"), stamp(cursor.year, cursor.month, day, "23:59"));
      setAwaitingEnd(true);
      return;
    }
    const startKey = `${startParts.year}-${String(startParts.month + 1).padStart(2, "0")}-${String(startParts.day).padStart(2, "0")}`;
    const from = picked < startKey ? stamp(cursor.year, cursor.month, day, "00:00") : stamp(startParts.year, startParts.month, startParts.day, "00:00");
    const to = picked < startKey ? stamp(startParts.year, startParts.month, startParts.day, "23:59") : stamp(cursor.year, cursor.month, day, "23:59");
    commit(from, to);
    setAwaitingEnd(false);
  };

  const setTime = (which: "start" | "end", time: string) => {
    const source = which === "start" ? startParts : endParts;
    if (!source || !/^\d{2}:\d{2}$/.test(time)) return;
    const next = stamp(source.year, source.month, source.day, time);
    if (mode === "range" && onRange && startParts && endParts) onRange(which === "start" ? next : start, which === "end" ? next : end ?? start);
    else if (which === "start") onStart(next);
    else onEnd?.(next);
  };

  return <div className="stay-calendar">
    <div className="stay-calendar-head"><strong>{MONTHS[cursor.month]} {cursor.year}</strong><div><button type="button" aria-label="Vorheriger Monat" onClick={() => setCursor(current => current.month === 0 ? { year: current.year - 1, month: 11 } : { ...current, month: current.month - 1 })}><ChevronLeft size={16} /></button><button type="button" aria-label="Nächster Monat" onClick={() => setCursor(current => current.month === 11 ? { year: current.year + 1, month: 0 } : { ...current, month: current.month + 1 })}><ChevronRight size={16} /></button></div></div>
    <div className="stay-weekdays">{WEEKDAYS.map(day => <span key={day}>{day}</span>)}</div>
    <div className="stay-grid">{cells.map((day, index) => {
      if (!day) return <span key={`empty-${index}`} />;
      const key = `${cursor.year}${String(cursor.month + 1).padStart(2, "0")}${String(day).padStart(2, "0")}`;
      const rawStart = startParts ? `${startParts.year}${String(startParts.month + 1).padStart(2, "0")}${String(startParts.day).padStart(2, "0")}` : "";
      const rawEnd = endParts ? `${endParts.year}${String(endParts.month + 1).padStart(2, "0")}${String(endParts.day).padStart(2, "0")}` : "";
      const startKey = rawStart && rawEnd && rawStart > rawEnd ? rawEnd : rawStart;
      const endKey = rawStart && rawEnd && rawStart > rawEnd ? rawStart : rawEnd;
      const edge = key === startKey || (mode === "range" && key === endKey);
      const inside = mode === "range" && startKey && endKey && key > startKey && key < endKey;
      const isToday = cursor.year === today.getFullYear() && cursor.month === today.getMonth() && day === today.getDate();
      return <span key={key} className={`stay-day ${inside ? "inside" : ""} ${key === startKey ? "range-start" : ""} ${mode === "range" && key === endKey ? "range-end" : ""}`}><button type="button" className={`${edge ? "edge" : ""} ${isToday ? "today" : ""}`} onClick={() => choose(day)}>{day}</button></span>;
    })}</div>
    <div className="stay-foot"><span>{mode === "day" ? (startParts ? formatDate(start) : "Tag wählen") : awaitingEnd ? "Endtag wählen" : startParts && endParts ? `${formatDate(start)} bis ${formatDate(end)}` : "Starttag wählen"}</span></div>
    <div className="stay-times">{mode === "range" ? <><label>Von<input type="time" value={startParts?.time ?? ""} onChange={event => setTime("start", event.target.value)} /></label><label>Bis<input type="time" value={endParts?.time ?? ""} onChange={event => setTime("end", event.target.value)} /></label></> : <label>Uhrzeit<input type="time" value={startParts?.time ?? ""} onChange={event => setTime("start", event.target.value)} /></label>}</div>
  </div>;
}
