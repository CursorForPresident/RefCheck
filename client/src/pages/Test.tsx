import { ArrowLeft, ArrowRight, Check, ChevronLeft, ChevronRight, Clock3, Info, LockKeyhole, LogOut, ShieldAlert, ShieldCheck, Timer, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "wouter";
import { VideoQuestion } from "@/components/VideoQuestion";
import { adminSessionValid, Attempt, Answer, createId, findExam, findRoom, formatDuration, formatTime, formatWindow, getActiveRoomId, getSession, isTestAvailable, loadState, questionsByKind, saveAttempt, scheduleFor, type TestKind } from "@/lib/store";

export default function Test() {
  const [, navigate] = useLocation();
  const participant = getSession();
  const [state] = useState(loadState());
  const roomId = getActiveRoomId();
  const params = new URLSearchParams(window.location.search);
  const probeAsked = params.get("probe") === "1";
  const [preview, setPreview] = useState(probeAsked);
  useEffect(() => { if (!probeAsked) return; void adminSessionValid().then(setPreview); }, [probeAsked]);
  const exam = findExam(state, params.get("id") ?? "");
  const testKind: TestKind = exam?.kind ?? (params.get("art") === "video" ? "video" : "text");
  const questions = useMemo(() => exam ? state.questions.filter(question => question.examId === exam.id).sort((a, b) => a.order - b.order) : questionsByKind(state, roomId, testKind), [state, roomId, testKind, exam]);
  const room = findRoom(state, exam?.roomId ?? roomId);
  const available = preview || isTestAvailable(exam ?? scheduleFor(room, testKind));
  const [attempt, setAttempt] = useState<Attempt | null>(() => {
    const loaded = loadState();
    const query = new URLSearchParams(window.location.search);
    const probe = query.get("probe") === "1";
    const chosen = findExam(loaded, query.get("id") ?? "");
    const kind: TestKind = chosen?.kind ?? (query.get("art") === "video" ? "video" : "text");
    if (!probe && (!participant || !isTestAvailable(chosen ?? scheduleFor(findRoom(loaded, getActiveRoomId()), kind)))) return null;
    const sameAttempt = (item: Attempt) => item.participant === participant && item.examId === chosen?.id && (item.testKind ?? "text") === kind;
    if (!probe) { const finished = loaded.attempts.find(item => sameAttempt(item) && item.submittedAt); if (finished) return finished; }
    if (!probe) { const existing = loaded.attempts.find(item => sameAttempt(item) && !item.submittedAt); if (existing) return existing; }
    const fresh: Attempt = { id: createId("attempt"), participant: participant || "Vorschau", roomId: chosen?.roomId ?? getActiveRoomId(), examId: chosen?.id, testKind: kind, startedAt: new Date().toISOString(), answers: [], violations: [], questionSeconds: {} };
    if (!probe) saveAttempt(fresh);
    return fresh;
  });
  const [current, setCurrent] = useState(() => {
    if (new URLSearchParams(window.location.search).get("art") !== "video" || !attempt) return 0;
    const list = questionsByKind(loadState(), getActiveRoomId(), "video");
    const index = list.findIndex(question => { const saved = attempt.answers.find(item => item.questionId === question.id); return !(saved && (saved.timedOut || (saved.restart && saved.card))); });
    return index < 0 ? Math.max(0, list.length - 1) : index;
  });
  const [showReturnWarning, setShowReturnWarning] = useState(false);
  const [showStartNotice, setShowStartNotice] = useState(Boolean(attempt && !attempt.submittedAt));
  const [testActive, setTestActive] = useState(false);
  const awayStarted = useRef<string | null>(null);
  const activeViolationId = useRef<string | null>(null);
  const lastQuestionTick = useRef(Date.now());
  const [isSubmitted, setIsSubmitted] = useState(Boolean(attempt?.submittedAt));

  useEffect(() => { if (attempt && !preview && participant) saveAttempt(attempt); }, [attempt, preview, participant]);

  useEffect(() => {
    if (testKind !== "video" || !testActive || isSubmitted || !attempt) return;
    const question = questions[current];
    const saved = attempt.answers.find(item => item.questionId === question?.id);
    const ready = Boolean(saved && (saved.timedOut || (saved.restart && saved.card)));
    if (!ready) return;
    const timer = window.setTimeout(() => {
      if (current < questions.length - 1) setCurrent(value => value + 1);
      else {
        setAttempt(previous => {
          if (!previous || previous.submittedAt) return previous;
          const submitted = { ...previous, submittedAt: new Date().toISOString() };
          saveAttempt(submitted);
          setIsSubmitted(true);
          setTestActive(false);
          return submitted;
        });
      }
    }, 700);
    return () => window.clearTimeout(timer);
  }, [attempt, current, isSubmitted, questions, testActive, testKind]);

  const [clock, setClock] = useState({ id: "", left: 0 });
  useEffect(() => {
    const question = questions[current];
    if (!question || question.kind === "video") { setClock({ id: question?.id ?? "", left: 0 }); return; }
    setClock({ id: question.id, left: question.secondsLimit ?? 120 });
  }, [current, questions]);
  useEffect(() => {
    if (!testActive || isSubmitted || !clock.id || clock.left <= 0) return;
    const timer = window.setInterval(() => setClock(previous => previous.left <= 1 ? { ...previous, left: 0 } : { ...previous, left: previous.left - 1 }), 1000);
    return () => window.clearInterval(timer);
  }, [clock.id, testActive, isSubmitted]);
  useEffect(() => {
    const question = questions[current];
    if (!testActive || isSubmitted || testKind === "video" || !question || question.kind === "video" || clock.id !== question.id || clock.left !== 0) return;
    const timer = window.setTimeout(() => {
      if (current < questions.length - 1) setCurrent(value => value + 1);
      else if (!preview) setAttempt(previous => { if (!previous || previous.submittedAt) return previous; const submitted = { ...previous, submittedAt: new Date().toISOString() }; saveAttempt(submitted); setIsSubmitted(true); setTestActive(false); return submitted; });
    }, 700);
    return () => window.clearTimeout(timer);
  }, [clock, current, isSubmitted, preview, questions, testActive, testKind]);

  useEffect(() => {
    if (!participant || !attempt || isSubmitted || !testActive) return;
    const markAway = () => {
      if (awayStarted.current) return;
      const leftAt = new Date().toISOString();
      const violationId = createId("violation");
      awayStarted.current = leftAt;
      activeViolationId.current = violationId;
      const violation = { id: violationId, leftAt, returnedAt: leftAt, durationSeconds: 0 };
      setAttempt(previous => {
        if (!previous) return previous;
        const next = { ...previous, violations: [...previous.violations, violation] };
        saveAttempt(next);
        return next;
      });
    };
    const markReturn = () => {
      if (!awayStarted.current || !activeViolationId.current) return;
      const returnedAt = new Date().toISOString();
      const durationSeconds = Math.max(1, Math.round((Date.parse(returnedAt) - Date.parse(awayStarted.current)) / 1000));
      const violationId = activeViolationId.current;
      setAttempt(previous => {
        if (!previous) return previous;
        const next = { ...previous, violations: previous.violations.map(item => item.id === violationId ? { ...item, returnedAt, durationSeconds } : item) };
        saveAttempt(next);
        return next;
      });
      setShowReturnWarning(true);
      awayStarted.current = null;
      activeViolationId.current = null;
    };
    const onVisibility = () => document.visibilityState === "hidden" ? markAway() : markReturn();
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", markAway);
    window.addEventListener("focus", markReturn);
    window.addEventListener("pagehide", markAway);
    return () => { document.removeEventListener("visibilitychange", onVisibility); window.removeEventListener("blur", markAway); window.removeEventListener("focus", markReturn); window.removeEventListener("pagehide", markAway); };
  }, [participant, attempt?.id, isSubmitted, testActive]);

  useEffect(() => {
    if (!attempt || !testActive || isSubmitted) return;
    const questionId = questions[current]?.id;
    if (!questionId) return;
    lastQuestionTick.current = Date.now();
    const timer = window.setInterval(() => {
      const now = Date.now();
      const elapsed = Math.max(1, Math.floor((now - lastQuestionTick.current) / 1000));
      lastQuestionTick.current = now;
      setAttempt(previous => {
        if (!previous) return previous;
        const next = { ...previous, questionSeconds: { ...previous.questionSeconds, [questionId]: (previous.questionSeconds[questionId] ?? 0) + elapsed } };
        saveAttempt(next);
        return next;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [attempt?.id, current, isSubmitted, questions, testActive]);

  if (!participant && !preview) { navigate("/"); return null; }
  if (!available) return <div className="app-shell"><header className="test-topbar"><Link href="/" className="brand"><span className="brand-mark">R/</span><span><strong>REFCHECK</strong><small>RULE TEST SYSTEM</small></span></Link><Link href="/" className="exit-test"><ArrowLeft size={15} /> Übersicht</Link></header><main className="closed-state"><div className="closed-icon"><Clock3 size={25} /></div><div className="eyebrow"><span className="eyebrow-line" /> TESTZEITRAUM</div><h1>Der Test ist<br /><em>gerade geschlossen.</em></h1><p className="muted">Die Prüfungsleitung hat dieses Zeitfenster festgelegt:</p><div className="window-card"><span>VERFÜGBARKEIT</span><strong>{formatWindow(scheduleFor(room, testKind))}</strong></div><Link href="/" className="secondary-button">Zur Übersicht <ArrowRight size={16} /></Link></main></div>;
  if (!attempt || questions.length < 1) return <div className="center-state">{testKind === "video" ? "Für den Videotest sind noch keine Sequenzen hinterlegt." : "Für den Regeltest sind noch keine Fragen hinterlegt."}</div>;

  const question = questions[current];
  const answer = attempt.answers.find(item => item.questionId === question.id)?.text ?? "";
  const isAnswered = (item: Answer | undefined, kind: string | undefined) => kind === "video" ? Boolean(item && (item.timedOut || (item.restart && item.card))) : Boolean(item?.text.trim());
  const answeredCount = questions.filter(item => isAnswered(attempt.answers.find(answer => answer.questionId === item.id), item.kind)).length;
  const videoLinear = testKind === "video";
  const questionTime = attempt.questionSeconds[question.id] ?? 0;

  const updateAnswer = (patch: Partial<Answer> & { text?: string }) => setAttempt(previous => {
    if (!previous) return previous;
    const answers = [...previous.answers];
    const index = answers.findIndex(item => item.questionId === question.id);
    const currentAnswer = index >= 0 ? answers[index] : { questionId: question.id, text: "" };
    const next: Answer = { ...currentAnswer, ...patch, questionId: question.id };
    if (question.kind === "video") next.text = [next.card, next.restart].filter(Boolean).join(" · ") || (next.timedOut ? "Zeit abgelaufen" : "");
    if (index >= 0) answers[index] = next; else answers.push(next);
    return { ...previous, answers };
  });

  const submit = () => {
    const submitted = { ...attempt, submittedAt: new Date().toISOString() };
    saveAttempt(submitted); setAttempt(submitted); setIsSubmitted(true); setTestActive(false);
  };

  if (isSubmitted) return <div className="app-shell test-shell"><header className="test-topbar"><Link href="/" className="brand"><span className="brand-mark">R/</span><span><strong>REFCHECK</strong><small>RULE TEST SYSTEM</small></span></Link><span className="test-mode-label"><Check size={15} /> TEST ABGEGEBEN</span><Link href="/" className="exit-test"><LogOut size={15} /> Übersicht</Link></header><main className="submitted-state"><div className="success-orb"><Check size={34} /></div><div className="eyebrow"><span className="eyebrow-line" /> ABGABE ERFOLGREICH</div><h1>Dein Test ist<br /><em>bei der Auswertung.</em></h1><p className="muted">Danke, {participant}. Deine Antworten wurden verbindlich gespeichert.</p><div className="submission-summary"><div><span>ABGEGEBEN AM</span><strong>{formatTime(attempt.submittedAt ?? new Date().toISOString())}</strong></div><div><span>BEANTWORTET</span><strong>{answeredCount} / {questions.length} Fragen</strong></div><div><span>VERSTÖSSE</span><strong className={attempt.violations.length ? "danger-text" : "success-text"}>{attempt.violations.length}x</strong></div></div><Link href="/" className="primary-button">Zur Übersicht <ArrowRight size={17} /></Link></main></div>;

  return <div className="app-shell test-shell"><header className="test-topbar"><Link href="/" className="brand"><span className="brand-mark">R/</span><span><strong>REFCHECK</strong><small>RULE TEST SYSTEM</small></span></Link><span className="test-mode-label"><span className="pulse-dot" /> FOKUS-MODUS</span><div className="test-user"><span className="avatar">{(participant ?? "Admin").slice(0, 2).toUpperCase()}</span><strong>{participant ?? "Vorschau"}</strong><button className="icon-button" onClick={() => navigate("/")}><LogOut size={16} /></button></div></header>
    <main className="test-layout"><div className="test-heading-row"><div><div className="eyebrow"><span className="eyebrow-line" /> SCHIEDSRICHTERWESEN / GRUNDLAGEN 01</div><h1>{testKind === "video" ? "Videotest" : "Regeltest"} <span>/</span> <em>{testKind === "video" ? "Sequenzen" : "offene Situationen"}</em></h1></div><div className="test-meta"><Timer size={15} /> Frage {formatDuration(questionTime)}</div></div>
      {showReturnWarning && <div className="return-warning"><div className="warning-icon"><ShieldAlert size={18} /></div><div><strong>Tabwechsel erkannt und gespeichert</strong><span>Der Vorgang wurde sofort protokolliert. Dauer: {formatDuration(attempt.violations.at(-1)?.durationSeconds ?? 0)}.</span></div><button onClick={() => setShowReturnWarning(false)}><X size={15} /></button></div>}
      <div className="progress-wrap"><div className="progress-top"><span>FORTSCHRITT</span><strong>{String(current + 1).padStart(2, "0")} <i>/</i> {questions.length}</strong></div><div className="progress-segments">{questions.map((item, index) => <button key={item.id} className={`${index === current ? "active" : ""} ${isAnswered(attempt.answers.find(a => a.questionId === item.id), item.kind) ? "done" : ""}`} onClick={() => { if (!videoLinear) setCurrent(index); }} disabled={videoLinear} aria-label={`Frage ${index + 1}`}><span>{String(index + 1).padStart(2, "0")}</span></button>)}</div></div>
      <section className="question-panel" key={question.id}><div className="question-number">FRAGE <strong>{String(question.order).padStart(2, "0")}</strong><span className="question-time"><Timer size={12} /> {question.kind === "video" ? `${question.secondsLimit ?? 10}s nach dem Video` : `${formatDuration(clock.left)} von ${formatDuration(question.secondsLimit ?? 120)}`}</span></div><h2>{question.prompt}</h2>{question.hint && <p className="question-hint"><span>HINWEIS</span>{question.hint}</p>}{question.kind === "video" ? <VideoQuestion question={question} answer={attempt.answers.find(item => item.questionId === question.id)} active={testActive} seconds={question.secondsLimit ?? 10} onAnswer={updateAnswer} /> : <label className="answer-label">DEINE ENTSCHEIDUNG UND BEGRÜNDUNG<textarea value={answer} onChange={event => updateAnswer({ text: event.target.value })} placeholder="Deine Entscheidung mit Regelbezug …" autoFocus /></label>}{question.kind !== "video" && <div className="answer-footer"><span>{answer.length} Zeichen <i>·</i> Zeit für diese Frage: {formatDuration(questionTime)}</span><span className="autosave"><span className="save-dot" /> GESPEICHERT</span></div>}</section>
      <div className="question-nav">{videoLinear ? <span className="nav-counter">Nach der Entscheidung oder nach 10 Sekunden geht es automatisch weiter.</span> : <><button className="secondary-button" disabled={current === 0} onClick={() => setCurrent(value => Math.max(0, value - 1))}><ChevronLeft size={17} /> Zurück</button><span className="nav-counter">{answeredCount} / {questions.length} beantwortet</span>{current < questions.length - 1 ? <button className="primary-button" onClick={() => setCurrent(value => Math.min(questions.length - 1, value + 1))}>Nächste Frage <ChevronRight size={17} /></button> : <button className="submit-button" onClick={submit}><ShieldCheck size={17} /> Test verbindlich abgeben</button>}</>}</div><div className="test-footnote"><LockKeyhole size={13} /> Zeit pro Frage und Tabwechsel werden protokolliert</div>
    </main>{showStartNotice && <div className="start-overlay"><div className="start-modal"><div className="modal-top"><div className="modal-icon"><Info size={21} /></div><button className="icon-button" onClick={() => { setShowStartNotice(false); setTestActive(true); }}><X size={17} /></button></div><div className="eyebrow"><span className="eyebrow-line" /> VOR DEM START</div><h2>Bitte nimm dir<br /><em>die Zeit.</em></h2><p className="muted">Mit dem Klick auf „Test starten“ beginnt die Aufzeichnung.{testKind === "video" ? " Jedes Video startet danach automatisch. Nach dem Video bleiben zehn Sekunden. Sobald beide Kreuze gesetzt sind oder die Zeit um ist, kommt die nächste Sequenz von selbst." : ""}</p><div className="start-rules"><div><Timer size={16} /><span><strong>Zeit pro Frage</strong><small>Jede Frage erhält einen eigenen Zeitwert. Wechselst du zurück, läuft die Zeit weiter.</small></span></div><div><ShieldAlert size={16} /><span><strong>Tabwechsel</strong><small>Verlassen des Tabs oder Fensters wird sofort mit Zeitpunkt und Dauer gespeichert.</small></span></div><div><Check size={16} /><span><strong>Antworten</strong><small>Zwischenstände werden automatisch gesichert. Am Ende gibst du verbindlich ab.</small></span></div>{testKind === "video" && <div><Info size={16} /><span><strong>Videosequenzen</strong><small>Das Video startet von selbst. Danach laufen zehn Sekunden. Zurückgehen ist nicht möglich, und der Videotest gilt nur einmal.</small></span></div>}</div><button className="primary-button full" onClick={() => { setShowStartNotice(false); setTestActive(true); }}>Test starten <ArrowRight size={17} /></button></div></div>}</div>;
}
