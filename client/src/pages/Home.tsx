import { ArrowRight, Check, ClipboardCheck, Clock3, Film, LockKeyhole, LogOut, ShieldCheck, TimerReset, UserRound } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useEffect, useMemo, useState } from "react";
import { FlowLines } from "@/components/FlowLines";
import { LiquidGlass } from "@/components/LiquidGlass";
import { RoomFiles } from "@/components/RoomFiles";
import { checkAuthRateLimit, createGuardChallenge, type GuardChallenge, verifyGuardChallenge } from "@/lib/guard";
import { areResultsVisible, attemptQuestions, clearSession, examQuestions, findAccount, findExam, findRoom, findRoomByCode, formatDate, formatWindow, getActiveRoomId, getSession, isTestAvailable, loadState, maxPoints, questionsByKind, roomExams, saveAccount, setSession, totalPoints, verifyPassword } from "@/lib/store";

function Brand() { return <Link href="/" className="brand"><span className="brand-mark">R/</span><span><strong>REFCHECK</strong><small>Regeltest</small></span></Link>; }
function Header({ signedIn, onLogout }: { signedIn: boolean; onLogout: () => void }) { return <header className="topbar"><Brand /><nav className="topnav"><span className="live-dot"><i /> Bereit</span><Link href="/admin" className="nav-link">Leitung <ArrowRight size={14} /></Link>{signedIn && <button className="icon-button" onClick={onLogout} title="Abmelden"><LogOut size={17} /></button>}</nav></header>; }

export default function Home() {
  const [, navigate] = useLocation();
  const [session, setSessionState] = useState(getSession());
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [accessCode, setAccessCode] = useState("");
  const [error, setError] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [guardAnswer, setGuardAnswer] = useState("");
  const [challenge, setChallenge] = useState<GuardChallenge | null>(null);
  const [openResult, setOpenResult] = useState<string | null>(null);
  const [state] = useState(loadState());
  const roomId = getActiveRoomId();
  const room = findRoom(state, roomId);
  const exams = roomExams(state, roomId);
  const writtenCount = questionsByKind(state, roomId, "text").length;
  const videoCount = questionsByKind(state, roomId, "video").length;
  const ownAttempts = useMemo(() => state.attempts.filter(attempt => attempt.participant === session), [state.attempts, session]);
  const ownViolations = useMemo(() => ownAttempts.reduce((sum, item) => sum + item.violations.length, 0), [ownAttempts]);
  const videoDone = ownAttempts.some(item => Boolean(item.submittedAt) && item.testKind === "video" && (item.roomId ?? "room-default") === roomId);
  const resultsFor = (examId?: string) => { const exam = examId ? findExam(state, examId) : undefined; return exam ? areResultsVisible(exam) : false; };
  const shownAttempt = ownAttempts.find(item => item.id === openResult);

  useEffect(() => {
    void createGuardChallenge().then(setChallenge);
  }, [mode]);

  const enter = async (event: React.FormEvent) => {
    event.preventDefault(); setError("");
    const rate = checkAuthRateLimit();
    if (!rate.ok) return setError(rate.error);
    const guard = await verifyGuardChallenge(guardAnswer, honeypot);
    if (!guard.ok) {
      void createGuardChallenge().then(next => { setChallenge(next); setGuardAnswer(""); });
      return setError(guard.error);
    }
    if (username.trim().length < 2) return setError("Bitte gib deinen Namen ein.");
    if (password.length < 8) return setError("Das Passwort muss mindestens 8 Zeichen haben.");
    const known = findAccount(username);
    if (mode === "register") {
      if (known) return setError("Dieser Name ist schon vergeben. Bitte anmelden.");
      const room = findRoomByCode(state, accessCode);
      if (!room) return setError("Der Zugangscode passt zu keinem Admin-Raum.");
      await saveAccount(username.trim(), password, room.id);
      setSession(username.trim(), room.id); setSessionState(username.trim());
      return;
    }
    if (!known || !(await verifyPassword(password, known.password))) return setError("Name oder Passwort stimmt nicht. Beim ersten Mal bitte registrieren.");
    if (!known.password.startsWith("sha256$")) await saveAccount(known.name, password, known.roomId);
    setSession(known.name, known.roomId); setSessionState(known.name);
  };
  const logout = () => { clearSession(); setSessionState(null); };

  return <div className="app-shell"><Header signedIn={Boolean(session)} onLogout={logout} />{!session ? <main className="landing-grid"><FlowLines />
    <section className="landing-copy"><div className="eyebrow"><span className="eyebrow-line" /> REGELTEST / ZUGANG</div><h1>Regeln<br /><em>klar prüfen.</em></h1><p className="hero-lede">Schriftliche Situationen und Videosequenzen. Der Zugangscode öffnet den Raum der Prüfungsleitung.</p><div className="hero-proof"><span><ShieldCheck size={17} /> Fragen und Videotest</span><span><LockKeyhole size={17} /> Tabwechsel wird protokolliert</span></div><div className="hero-rule" /><div className="hero-note"><span className="note-index">HINWEIS</span><span>Halte deinen Namen, dein Passwort und den aktuellen Zugangscode bereit.</span></div></section>
    <section className="auth-card-wrap"><LiquidGlass className="auth-card"><div className="auth-card-head"><div><span className="label">TEILNEHMERBEREICH</span><h2>{mode === "login" ? "Zum Regeltest" : "Teilnahme einrichten"}</h2></div><div className="auth-icon"><UserRound size={19} /></div></div><p className="muted">{mode === "login" ? "Name und Passwort reichen. Der Raum ist schon mit deinem Konto verbunden." : "Der Zugangscode ordnet dich einmalig einem Raum zu."}</p><form onSubmit={enter} className="form-stack"><label>Name<input value={username} onChange={event => setUsername(event.target.value)} placeholder="Vor- und Nachname" autoComplete="name" /></label><label>Passwort<input value={password} onChange={event => setPassword(event.target.value)} placeholder="Mindestens 8 Zeichen" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} /></label>{mode === "register" && <label>Zugangscode<input value={accessCode} onChange={event => setAccessCode(event.target.value)} placeholder="Wird vom Admin vergeben" spellCheck={false} /></label>}<label className="auth-honeypot" aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" value={honeypot} onChange={event => setHoneypot(event.target.value)} /></label>{challenge && <label>Sicherheitsfrage: {challenge.a} + {challenge.b}?<input inputMode="numeric" value={guardAnswer} onChange={event => setGuardAnswer(event.target.value)} placeholder="Ergebnis" required /></label>}{error && <div className="form-error" role="alert">{error}</div>}<button className="primary-button full" type="submit">{mode === "login" ? "Anmelden" : "Zugang prüfen"}<ArrowRight size={17} /></button></form><div className="auth-switch">{mode === "login" ? "Zum ersten Mal hier?" : "Schon einmal angemeldet?"}<button type="button" onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); setGuardAnswer(""); }}>{mode === "login" ? "Registrierung" : "Anmeldung"}</button></div><div className="secure-line"><LockKeyhole size={13} /> Passwort und Name bleiben auf diesem Gerät</div></LiquidGlass><div className="auth-side-note"><span className="side-number">R/</span><span>KEIN EMAIL-ZWANG.<br />EIN CODE FÜR DEN TEST.</span></div></section>
  </main> : <main className="dashboard-wrap"><section className="welcome-row"><div><div className="eyebrow"><span className="eyebrow-line" /> TEILNEHMERBEREICH</div><h1 className="page-title">Hallo, {session.split(" ")[0]}.</h1><p className="muted">{room.note || `Du bist im Raum ${room.name}.`}</p></div><div className="session-chip"><span className="avatar">{session.slice(0, 2).toUpperCase()}</span><span><strong>{session}</strong><small>Teilnehmer:in</small></span></div></section><section className="metric-grid"><div className="metric-card"><span className="metric-icon blue"><ClipboardCheck size={18} /></span><strong>{writtenCount}</strong><span>Fragen im Regeltest</span></div><div className="metric-card"><span className="metric-icon amber"><TimerReset size={18} /></span><strong>~ 20</strong><span>Minuten Richtwert</span></div><div className="metric-card"><span className="metric-icon green"><ShieldCheck size={18} /></span><strong>{ownViolations}</strong><span>Verstöße bisher</span></div></section><section className="dashboard-main"><div className="start-card"><div className="card-kicker"><Clock3 size={15} /> ZWEI GETRENNTE BEREICHE</div><div className="exam-grid">{exams.map(exam => { const count = examQuestions(state, exam.id).length; const open = isTestAvailable(exam); const done = ownAttempts.some(item => item.examId === exam.id && item.submittedAt); const resume = ownAttempts.some(item => item.examId === exam.id && !item.submittedAt); return <article className="exam-card" key={exam.id}><span className="label">{exam.kind === "video" ? "VIDEOTEST" : "REGELTEST"}</span><h2>{exam.name}</h2><p className="muted">{count} Fragen · {open ? "Offen" : "Zu"} · {formatWindow(exam)}</p><button className="primary-button" disabled={!open || count === 0 || done} onClick={() => navigate(`/test?id=${exam.id}`)}>{done ? "Bereits abgegeben" : resume ? "Fortsetzen" : "Test starten"} <ArrowRight size={17} /></button></article>; })}{exams.length === 0 && <p className="muted">In diesem Raum ist noch kein Test gespeichert.</p>}</div><div className="start-meta"><span><Check size={14} /> Getrennte Abgaben</span><span><Check size={14} /> Zwischenstände gespeichert</span><span><Check size={14} /> Manuelle Bewertung</span></div></div><aside className="side-panel"><div className="side-panel-head"><span className="label">DEINE HISTORIE</span><span className="tiny-status">{ownAttempts.length} TEST{ownAttempts.length === 1 ? "" : "S"}</span></div>{ownAttempts.length === 0 ? <p className="muted small">Noch keine Abgabe. Wenn der Zeitraum geöffnet ist, kannst du hier starten.</p> : ownAttempts.slice(0, 8).map(item => <button type="button" className="history-row" key={item.id} disabled={!item.submittedAt || !resultsFor(item.examId)} onClick={() => setOpenResult(item.id)}><span className="history-dot" /><div><strong>{findExam(state, item.examId ?? "")?.name ?? (item.testKind === "video" ? "Videotest" : "Regeltest")}</strong><small>{item.submittedAt ? formatDate(item.submittedAt) : "Noch nicht abgegeben"}</small></div><b>{item.submittedAt && resultsFor(item.examId) ? `${totalPoints(item)}/${maxPoints(attemptQuestions(state, item))}` : item.submittedAt ? `Bewertung ab ${formatDate(findExam(state, item.examId ?? "")?.resultsVisibleAt)}` : "—"}</b></button>)}</aside></section>{shownAttempt && resultsFor(shownAttempt.examId) && <section className="result-sheet"><div className="manager-toolbar"><div><h2>Bewertung von {findExam(state, shownAttempt.examId ?? "")?.name}</h2><p className="muted">{totalPoints(shownAttempt)} von {maxPoints(attemptQuestions(state, shownAttempt))} Punkten{shownAttempt.adminComment ? ` · ${shownAttempt.adminComment}` : ""}</p></div><button className="secondary-button" onClick={() => setOpenResult(null)}>Schließen</button></div>{attemptQuestions(state, shownAttempt).map((question, index) => { const answer = shownAttempt.answers.find(entry => entry.questionId === question.id); return <article key={question.id}><strong>{index + 1}. {question.prompt}</strong><p>{answer?.text || "Keine Antwort abgegeben."}</p><b>{answer?.points ?? "—"} / {question.maxPoints ?? 2}</b>{answer?.comment && <small>{answer.comment}</small>}</article>; })}</section>}{(room.news ?? []).length > 0 && <section className="news-board">{room.news.map(item => <article className="news-card" key={item.id}><span className="label">NEUIGKEIT</span><h2>{item.title}</h2><p>{item.body}</p><small>{formatDate(item.createdAt)}</small></article>)}</section>}<RoomFiles files={room.files} /><section className="notice-banner"><ShieldCheck size={18} /><div><strong>Was aufgezeichnet wird</strong><span>Wenn du den Tab oder das Fenster verlässt, speichern wir Zeitpunkt und Dauer. Das siehst du später auch in der Abgabe.</span></div><span className="notice-code">TRANSPARENT / LOGGED</span></section></main>}<footer className="footer"><span>© 2026 REFCHECK</span><span className="footer-links"><Link href="/impressum">Impressum</Link><Link href="/datenschutz">Datenschutz</Link><span className="footer-dot" /></span></footer></div>;
}
