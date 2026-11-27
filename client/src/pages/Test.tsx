import { AlertTriangle, ArrowLeft, ArrowRight, Check, ChevronLeft, ChevronRight, Clock3, LockKeyhole, LogOut, ShieldAlert, ShieldCheck } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "wouter";
import { Attempt, Answer, createId, formatTime, formatWindow, getSession, isTestAvailable, loadState, saveAttempt } from "@/lib/store";

export default function Test() {
  const [, navigate] = useLocation();
  const participant = getSession();
  const [state] = useState(loadState());
  const questions = useMemo(() => state.questions.slice(0, 10).sort((a, b) => a.order - b.order), [state.questions]);
  const available = isTestAvailable(state.settings);
  const [attempt, setAttempt] = useState<Attempt | null>(() => {
    if (!participant || !isTestAvailable(loadState().settings)) return null;
    const existing = loadState().attempts.find(item => item.participant === participant && !item.submittedAt);
    if (existing) return existing;
    const fresh: Attempt = { id: createId("attempt"), participant, startedAt: new Date().toISOString(), answers: [], violations: [] };
    saveAttempt(fresh);
    return fresh;
  });
  const [current, setCurrent] = useState(0);
  const [showReturnWarning, setShowReturnWarning] = useState(false);
  const awayStarted = useRef<string | null>(null);
  const attemptRef = useRef<Attempt | null>(attempt);
  const [isSubmitted, setIsSubmitted] = useState(Boolean(attempt?.submittedAt));

  useEffect(() => { attemptRef.current = attempt; if (attempt) saveAttempt(attempt); }, [attempt]);

  useEffect(() => {
    if (!participant || !attempt || isSubmitted) return;
    const markAway = () => {
      if (!awayStarted.current) awayStarted.current = new Date().toISOString();
    };
    const markReturn = () => {
      if (!awayStarted.current) return;
      const leftAt = awayStarted.current;
      const returnedAt = new Date().toISOString();
      const durationSeconds = Math.max(1, Math.round((Date.parse(returnedAt) - Date.parse(leftAt)) / 1000));
      setAttempt(previous => previous ? { ...previous, violations: [...previous.violations, { id: createId("violation"), leftAt, returnedAt, durationSeconds }] } : previous);
      setShowReturnWarning(true);
      awayStarted.current = null;
    };
    const onVisibility = () => document.visibilityState === "hidden" ? markAway() : markReturn();
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", markAway);
    window.addEventListener("focus", markReturn);
    return () => { document.removeEventListener("visibilitychange", onVisibility); window.removeEventListener("blur", markAway); window.removeEventListener("focus", markReturn); };
  }, [participant, attempt, isSubmitted]);

  if (!participant) { navigate("/"); return null; }
  if (!available) return <div className="app-shell"><header className="test-topbar"><Link href="/" className="brand"><span className="brand-mark">R/</span><span><strong>REFCHECK</strong><small>RULE TEST SYSTEM</small></span></Link><Link href="/" className="exit-test"><ArrowLeft size={15} /> Übersicht</Link></header><main className="closed-state"><div className="closed-icon"><Clock3 size={25} /></div><div className="eyebrow"><span className="eyebrow-line" /> TESTZEITRAUM</div><h1>Der Test ist<br /><em>gerade geschlossen.</em></h1><p className="muted">Die Prüfungsleitung hat dieses Zeitfenster festgelegt:</p><div className="window-card"><span>VERFÜGBARKEIT</span><strong>{formatWindow(state.settings)}</strong></div><Link href="/" className="secondary-button">Zur Übersicht <ArrowRight size={16} /></Link></main></div>;
  if (!attempt || questions.length < 10) return <div className="center-state">Test wird vorbereitet …</div>;

  const question = questions[current];
  const answer = attempt.answers.find(item => item.questionId === question.id)?.text ?? "";
  const answeredCount = attempt.answers.filter(item => item.text.trim()).length;

  const updateAnswer = (text: string) => {
    setAttempt(previous => {
      if (!previous) return previous;
      const answers = [...previous.answers];
      const index = answers.findIndex(item => item.questionId === question.id);
      const next: Answer = { questionId: question.id, text };
      if (index >= 0) answers[index] = { ...answers[index], ...next };
      else answers.push(next);
      return { ...previous, answers };
    });
  };

  const submit = () => {
    const submitted = { ...attempt, submittedAt: new Date().toISOString() };
    saveAttempt(submitted);
    setAttempt(submitted);
    setIsSubmitted(true);
  };

  if (isSubmitted) return <div className="app-shell test-shell"><header className="test-topbar"><Link href="/" className="brand"><span className="brand-mark">R/</span><span><strong>REFCHECK</strong><small>RULE TEST SYSTEM</small></span></Link><span className="test-mode-label"><Check size={15} /> TEST ABGEGEBEN</span><Link href="/" className="exit-test"><LogOut size={15} /> Übersicht</Link></header><main className="submitted-state"><div className="success-orb"><Check size={34} /></div><div className="eyebrow"><span className="eyebrow-line" /> ABGABE ERFOLGREICH</div><h1>Dein Test ist<br /><em>bei der Auswertung.</em></h1><p className="muted">Danke, {participant}. Deine Antworten wurden verbindlich gespeichert. Die Auswertung erfolgt durch die Administration.</p><div className="submission-summary"><div><span>ABGEGEBEN AM</span><strong>{formatTime(attempt.submittedAt ?? new Date().toISOString())}</strong></div><div><span>BEANTWORTET</span><strong>{answeredCount} / 10 Fragen</strong></div><div><span>VERSTÖSSE</span><strong className={attempt.violations.length ? "danger-text" : "success-text"}>{attempt.violations.length}x</strong></div></div><Link href="/" className="primary-button">Zur Übersicht <ArrowRight size={17} /></Link></main></div>;

  return <div className="app-shell test-shell"><header className="test-topbar"><Link href="/" className="brand"><span className="brand-mark">R/</span><span><strong>REFCHECK</strong><small>RULE TEST SYSTEM</small></span></Link><span className="test-mode-label"><span className="pulse-dot" /> FOKUS-MODUS</span><div className="test-user"><span className="avatar">{participant.slice(0, 2).toUpperCase()}</span><strong>{participant}</strong><button className="icon-button" onClick={() => navigate("/")}><LogOut size={16} /></button></div></header>
    <main className="test-layout"><div className="test-heading-row"><div><div className="eyebrow"><span className="eyebrow-line" /> SCHIEDSRICHTERWESEN / GRUNDLAGEN 01</div><h1>Regeltest <span>/</span> <em>offene Situationen</em></h1></div><div className="test-meta"><Clock3 size={15} /> Fortschritt wird automatisch gespeichert</div></div>
      {showReturnWarning && <div className="return-warning"><div className="warning-icon"><ShieldAlert size={18} /></div><div><strong>Tab verlassen erkannt</strong><span>Dein Verlassen der Seite wurde mit Zeitstempel protokolliert. Bitte bleibe für die weiteren Fragen im Test.</span></div><button onClick={() => setShowReturnWarning(false)}>Verstanden</button></div>}
      <div className="progress-wrap"><div className="progress-top"><span>FORTSCHRITT</span><strong>{String(current + 1).padStart(2, "0")} <i>/</i> 10</strong></div><div className="progress-segments">{questions.map((item, index) => <button key={item.id} className={`${index === current ? "active" : ""} ${attempt.answers.find(a => a.questionId === item.id)?.text.trim() ? "done" : ""}`} onClick={() => setCurrent(index)} aria-label={`Frage ${index + 1}`}><span>{String(index + 1).padStart(2, "0")}</span></button>)}</div></div>
      <section className="question-panel"><div className="question-number">FRAGE <strong>{String(question.order).padStart(2, "0")}</strong></div><h2>{question.prompt}</h2><p className="question-hint"><span>HINWEIS</span>{question.hint}</p><label className="answer-label">DEINE ENTSCHEIDUNG UND BEGRÜNDUNG<textarea value={answer} onChange={event => updateAnswer(event.target.value)} placeholder="Formuliere deine Entscheidung mit Regelbezug …" autoFocus /></label><div className="answer-footer"><span>{answer.length} Zeichen <i>·</i> Deine Antwort wird automatisch gespeichert</span><span className="autosave"><span className="save-dot" /> GESPEICHERT</span></div></section>
      <div className="question-nav"><button className="secondary-button" disabled={current === 0} onClick={() => setCurrent(value => Math.max(0, value - 1))}><ChevronLeft size={17} /> Zurück</button><span className="nav-counter">{answeredCount} / 10 beantwortet</span>{current < questions.length - 1 ? <button className="primary-button" onClick={() => setCurrent(value => Math.min(9, value + 1))}>Nächste Frage <ChevronRight size={17} /></button> : <button className="submit-button" onClick={submit}><ShieldCheck size={17} /> Test verbindlich abgeben</button>}</div>
      <div className="test-footnote"><LockKeyhole size={13} /> Anti-Cheat aktiv — Tab-Wechsel und Fensterfokus werden protokolliert</div>
    </main>
  </div>;
}
