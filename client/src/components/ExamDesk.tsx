import { Play, Plus, Save, Trash2 } from "lucide-react";
import { useState } from "react";
import { useLocation } from "wouter";
import { StayCalendar } from "@/components/StayCalendar";
import { deleteVideo, saveVideo } from "@/lib/media";
import { acceptVideo } from "@/lib/safeFile";
import { createId, deleteExam, examQuestions, findExam, loadState, releaseAfter, roomExams, saveExam, type Exam, type Question, type TestKind } from "@/lib/store";

const emptyQuestion = (kind: TestKind, roomId: string): Question => ({ id: createId("q"), order: 1, prompt: "", hint: "", kind, roomId, maxPoints: 2, secondsLimit: kind === "video" ? 10 : 120 });

export function ExamDesk({ roomId, rooms, onRoom }: { roomId: string; rooms: { id: string; name: string }[]; onRoom: (id: string) => void }) {
  const [, navigate] = useLocation();
  const [state, setState] = useState(loadState());
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<Exam | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [count, setCount] = useState(5);
  const [saved, setSaved] = useState(false);
  const exams = roomExams(state, roomId);

  const begin = () => {
    const room = state.rooms.find(item => item.id === roomId) ?? state.rooms[0];
    const exam: Exam = { id: createId("exam"), roomId, name: "", kind: "text", availableFrom: room.availableFrom, availableUntil: room.availableUntil, resultsVisibleAt: room.resultsVisibleAt };
    setDraft(exam);
    setQuestions([]);
    setCount(5);
    setSaved(false);
    setEditing(exam.id);
  };

  const open = (id: string) => {
    const exam = findExam(state, id);
    if (!exam) return;
    setDraft(exam);
    setQuestions(examQuestions(state, id));
    setCount(Math.max(1, examQuestions(state, id).length));
    setSaved(false);
    setEditing(id);
  };

  const applyCount = (nextCount: number, kind: TestKind) => {
    const size = Math.max(1, Math.min(40, nextCount || 1));
    setCount(size);
    setQuestions(current => {
      const next = current.slice(0, size);
      while (next.length < size) next.push(emptyQuestion(kind, roomId));
      return next.map(question => ({ ...question, kind }));
    });
  };

  const save = () => {
    if (!draft || draft.name.trim().length < 2) return;
    const slots = questions.length ? questions : Array.from({ length: count }, () => emptyQuestion(draft.kind, roomId));
    saveExam({ ...draft, name: draft.name.trim() }, slots.map(question => ({ ...question, kind: draft.kind, roomId })));
    setState(loadState());
    setSaved(true);
    setEditing(null);
    setDraft(null);
  };

  const remove = async (id: string) => {
    const videos = deleteExam(id);
    await Promise.all(videos.map(videoId => deleteVideo(videoId)));
    setState(loadState());
    if (editing === id) setEditing(null);
  };

  if (!draft || !editing) {
    return <section className="question-manager">
      <div className="manager-toolbar"><div><h2>Tests</h2><p className="muted">Jeder Test ist eine eigene Karte. Neu anlegen, ausfüllen, speichern, danach öffnen oder probeweise starten.</p><label className="room-switch">Raum<select value={roomId} onChange={event => onRoom(event.target.value)}>{rooms.map(room => <option key={room.id} value={room.id}>{room.name}</option>)}</select></label></div><button className="primary-button" onClick={begin}><Plus size={16} /> Neuen Test erstellen</button></div>
      {saved && <p className="settings-note">Gespeichert. Die Karte liegt unten.</p>}
      <div className="exam-grid">{exams.map(exam => <article className="exam-card" key={exam.id}><button className="exam-open" onClick={() => open(exam.id)}><strong>{exam.name}</strong><span>{exam.kind === "video" ? "Videotest" : "Regeltest"} · {examQuestions(state, exam.id).length} Fragen</span></button><div className="exam-actions"><button className="secondary-button" onClick={() => navigate(`/test?id=${exam.id}&probe=1`)}><Play size={15} /> Testen</button><button className="danger-button" onClick={() => void remove(exam.id)} aria-label="Test löschen"><Trash2 size={15} /></button></div></article>)}{exams.length === 0 && <p className="muted">Noch kein Test in diesem Raum.</p>}</div>
    </section>;
  }

  return <section className="question-manager">
    <div className="manager-toolbar"><div><h2>{draft.name.trim() || "Neuer Test"}</h2><p className="muted">Zuerst Art, Anzahl und Termine. Die Fragen bleiben leer, bis du sie einträgst.</p></div><button className="secondary-button" onClick={() => setEditing(null)}>Zur Übersicht</button></div>
    <div className="test-schedule">
      <label>Name des Tests<input value={draft.name} onChange={event => setDraft({ ...draft, name: event.target.value })} placeholder="Zum Beispiel: Regeltest November" /></label>
      <label>Art<select value={draft.kind} onChange={event => { const kind = event.target.value as TestKind; setDraft({ ...draft, kind }); setQuestions(current => current.map(question => ({ ...question, kind, secondsLimit: kind === "video" ? 10 : question.secondsLimit || 120 }))); }}><option value="text">Regeltest, schriftlich</option><option value="video">Videotest</option></select></label>
      <label>Anzahl der Fragen<input type="number" min="1" max="40" value={count} onChange={event => applyCount(Number(event.target.value), draft.kind)} /></label>
    </div>
    <div className="test-schedule">
      <div><span className="label">Sichtbar von / Abgabe bis</span><StayCalendar mode="range" start={draft.availableFrom} end={draft.availableUntil} onStart={() => undefined} onRange={(availableFrom, availableUntil) => setDraft(current => current ? { ...current, availableFrom, availableUntil, resultsVisibleAt: releaseAfter(availableUntil, current.resultsVisibleAt) } : current)} /></div>
      <div><span className="label">Ergebnis einsehbar ab</span><p className="muted small">Das Datum liegt immer nach dem Ende des Testzeitraums.</p><StayCalendar mode="day" start={draft.resultsVisibleAt} onStart={resultsVisibleAt => setDraft(current => current ? { ...current, resultsVisibleAt: releaseAfter(current.availableUntil, resultsVisibleAt) } : current)} /></div>
    </div>
    <div className="manager-list">{questions.map((question, index) => <article className="manager-question" key={question.id}><div className="manager-number">{String(index + 1).padStart(2, "0")}</div><div className="manager-fields"><label>{draft.kind === "video" ? "Name der Sequenz" : "Frage"}<textarea value={question.prompt} onChange={event => setQuestions(items => items.map(item => item.id === question.id ? { ...item, prompt: event.target.value } : item))} placeholder="Frage hier eintragen" /></label><label>Hinweis<input value={question.hint} onChange={event => setQuestions(items => items.map(item => item.id === question.id ? { ...item, hint: event.target.value } : item))} /></label><label>Maximale Punkte<input type="number" min="0" max="100" value={question.maxPoints ?? 2} onChange={event => setQuestions(items => items.map(item => item.id === question.id ? { ...item, maxPoints: Math.max(0, Math.min(100, Number(event.target.value) || 0)) } : item))} /></label><label>Zeit in Sekunden<input type="number" min="5" max="3600" value={question.secondsLimit ?? 120} onChange={event => setQuestions(items => items.map(item => item.id === question.id ? { ...item, secondsLimit: Math.max(5, Number(event.target.value) || 5) } : item))} /></label>{draft.kind === "video" && <label className="video-upload">Video{question.videoName ? ` · ${question.videoName}` : ""}<input type="file" accept="video/mp4,video/webm,video/ogg" onChange={event => { const file = event.target.files?.[0]; event.target.value = ""; if (!file) return; void acceptVideo(file).then(error => { if (error) { window.alert(error); return; } void saveVideo(question.id, file); setQuestions(items => items.map(item => item.id === question.id ? { ...item, videoName: file.name } : item)); }); }} /></label>}</div></article>)}</div>
    <div className="settings-actions"><span className="muted small">{draft.name.trim().length < 2 ? "Gib dem Test einen Namen." : "Speichern legt die Karte an."}</span><button className="primary-button" onClick={save} disabled={draft.name.trim().length < 2}><Save size={16} /> Speichern</button></div>
  </section>;
}
