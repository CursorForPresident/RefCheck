import { ArrowLeft, ArrowRight, CalendarClock, Check, ClipboardList, Copy, Download, Edit3, FileText, Film, Filter, KeyRound, LayoutDashboard, LogOut, Plus, Printer, RotateCcw, Save, Search, ShieldAlert, ShieldCheck, SlidersHorizontal, Trash2, Upload, Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { FlowLines } from "@/components/FlowLines";
import { ExamDesk } from "@/components/ExamDesk";
import { RoomDesk } from "@/components/RoomDesk";
import { StayCalendar } from "@/components/StayCalendar";
import { deleteFile, deleteVideo, saveVideo } from "@/lib/media";
import { checkAuthRateLimit, createGuardChallenge, type GuardChallenge, verifyGuardChallenge } from "@/lib/guard";
import { printAttempts } from "@/lib/report";
import { Account, Answer, Attempt, DEFAULT_ROOM_ID, Question, Room, StaffAdmin, TestSchedule, areResultsVisible, attemptQuestions, createId, createRoom, deleteRoom, findRoom, formatDate, formatDuration, formatTime, formatWindow, adminGateMessage, adminSessionValid, closeAdmin, loadState, maxPoints, openAdmin, removeParticipant, resetAttempt, roomQuestions, roomWindow, saveAdmins, saveQuestions, saveReview, saveRoom, saveState, scheduleFor, totalPoints, totalSeconds, updateQuestion } from "@/lib/store";

function Brand() { return <Link href="/" className="brand"><span className="brand-mark">R/</span><span><strong>REFCHECK</strong><small>Leitung</small></span></Link>; }

type Tab = "overview" | "questions" | "rooms" | "settings" | "participants";

export default function Admin() {
  const [authenticated, setAuthenticated] = useState(false);
  const [adminError, setAdminError] = useState("");
  const [password, setPassword] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [guardAnswer, setGuardAnswer] = useState("");
  const [challenge, setChallenge] = useState<GuardChallenge | null>(null);
  const [importNote, setImportNote] = useState("");
  const [state, setState] = useState(loadState());
  const [tab, setTab] = useState<Tab>("overview");
  const [selected, setSelected] = useState<Attempt | null>(null);
  const [query, setQuery] = useState("");
  const [onlyOpen, setOnlyOpen] = useState(false);
  const [activeRoomId, setActiveRoomId] = useState(DEFAULT_ROOM_ID);
  const [questionDraft, setQuestionDraft] = useState<Question[]>(() => roomQuestions(loadState(), DEFAULT_ROOM_ID));
  const [roomDraft, setRoomDraft] = useState<Room>(() => findRoom(loadState(), DEFAULT_ROOM_ID));
  const [adminsDraft, setAdminsDraft] = useState<StaffAdmin[]>(() => loadState().admins);
  const [reviewAnswers, setReviewAnswers] = useState<Answer[]>([]);
  const [reviewComment, setReviewComment] = useState("");
  const attempts = useMemo(() => state.attempts.filter(item => item.submittedAt && item.participant.toLowerCase().includes(query.toLowerCase()) && (!onlyOpen || !item.answers.some(answer => answer.points !== undefined))), [state.attempts, query, onlyOpen]);
  const participants = useMemo(() => Array.from(new Set([...state.attempts.map(item => item.participant), ...state.accounts.map(item => item.name)])).sort((a, b) => a.localeCompare(b, "de")), [state.attempts, state.accounts]);

  useEffect(() => { void adminSessionValid().then(setAuthenticated); }, []);
  useEffect(() => { if (!authenticated) void createGuardChallenge().then(setChallenge); }, [authenticated]);
  const login = (event: React.FormEvent) => {
    event.preventDefault();
    const lockedUntil = Number(sessionStorage.getItem("refcheck-admin-lock") || 0);
    if (Date.now() < lockedUntil) { setAdminError("Zu viele Versuche. Bitte eine Minute warten."); return; }
    const rate = checkAuthRateLimit(8);
    if (!rate.ok) { setAdminError(rate.error); return; }
    void verifyGuardChallenge(guardAnswer, honeypot).then(guard => {
      if (!guard.ok) {
        void createGuardChallenge().then(next => { setChallenge(next); setGuardAnswer(""); });
        setAdminError(guard.error);
        return;
      }
      void openAdmin(password).then(name => {
        if (!name) {
          const fails = Number(sessionStorage.getItem("refcheck-admin-fails") || 0) + 1;
          sessionStorage.setItem("refcheck-admin-fails", String(fails));
          if (fails >= 5) {
            sessionStorage.setItem("refcheck-admin-lock", String(Date.now() + 60_000));
            sessionStorage.setItem("refcheck-admin-fails", "0");
          }
          setAdminError(adminGateMessage() || "Zugang abgelehnt.");
          void createGuardChallenge().then(next => { setChallenge(next); setGuardAnswer(""); });
          return;
        }
        sessionStorage.removeItem("refcheck-admin-fails");
        sessionStorage.removeItem("refcheck-admin-lock");
        setAdminError("");
        setPassword("");
        setAuthenticated(true);
      });
    });
  };
  const logout = () => { void closeAdmin().then(() => setAuthenticated(false)); };
  const openReview = (attempt: Attempt) => { setSelected(attempt); setReviewAnswers(attempt.answers); setReviewComment(attempt.adminComment ?? ""); };
  const chooseRoom = (id: string) => { const next = loadState(); setActiveRoomId(id); setQuestionDraft(roomQuestions(next, id)); const room = findRoom(next, id); if (room) setRoomDraft(room); };
  const patchQuestion = (id: string, patch: Partial<Question>) => setQuestionDraft(items => items.map(item => item.id === id ? { ...item, ...patch } : item));
  const addQuestion = (kind: Question["kind"]) => setQuestionDraft(items => [...items, { id: createId("q"), order: items.length + 1, prompt: kind === "video" ? "Videosequenz" : "Neue Regelfrage", hint: kind === "video" ? "Das Video startet automatisch. Danach bleiben 10 Sekunden für Spielfortsetzung und persönliche Strafe." : "Begründe deine Entscheidung.", kind: kind ?? "text", roomId: activeRoomId, maxPoints: 2 }]);
  const removeQuestion = (id: string) => setQuestionDraft(items => items.filter(item => item.id !== id).map((item, index) => ({ ...item, order: index + 1 })));
  const makeRoom = (name: string) => { const room = createRoom(name); setState(loadState()); chooseRoom(room.id); };
  const persistRoom = (room: Room) => { saveRoom(room); setRoomDraft(room); setState(loadState()); };
  const removeRoom = async (id: string) => { const removed = deleteRoom(id); if (!removed) return; await Promise.all([...removed.files.map(file => deleteFile(file.id)), ...removed.videoIds.map(id => deleteVideo(id))]); const next = loadState(); setState(next); chooseRoom(next.rooms[0].id); };
  const addStaff = (name: string) => { const account = state.accounts.find(item => item.name === name); if (!account || adminsDraft.some(admin => admin.name.toLowerCase() === account.name.toLowerCase())) return; const next = [...adminsDraft, { id: createId("admin"), name: account.name, password: account.password, enabled: true }]; setAdminsDraft(next); saveAdmins(next); setState(loadState()); };
  const patchStaff = (id: string, patch: Partial<StaffAdmin>) => { const next = adminsDraft.map(admin => admin.id === id ? { ...admin, ...patch } : admin); setAdminsDraft(next); saveAdmins(next); setState(loadState()); };
  const removeStaff = (id: string) => { const next = adminsDraft.filter(admin => admin.id !== id); setAdminsDraft(next); saveAdmins(next); setState(loadState()); };
  const saveAllQuestions = () => { saveQuestions(questionDraft.map((question, index) => ({ ...question, roomId: activeRoomId, order: index + 1 }))); saveRoom(roomDraft); setRoomDraft(findRoom(loadState(), roomDraft.id)); setState(loadState()); };
  const importVideos = async (files: File[]) => {
    const selected = files.slice(0, 15);
    const created: Question[] = [];
    for (const file of selected) {
      const id = createId("q");
      await saveVideo(id, file);
      created.push({ id, order: 0, prompt: file.name.replace(/\.[^.]+$/, ""), hint: "Das Video startet automatisch. Danach bleiben 10 Sekunden für Spielfortsetzung und persönliche Strafe.", kind: "video", videoName: file.name, roomId: activeRoomId });
    }
    const next = [...questionDraft, ...created].map((question, index) => ({ ...question, roomId: activeRoomId, order: index + 1 }));
    setQuestionDraft(next);
    saveQuestions(next);
    setState(loadState());
    if (files.length > 15) window.alert("Es werden höchstens 15 Videos auf einmal übernommen. Die ersten 15 sind im Videotest.");
  };
  const saveAllSettings = () => { saveRoom(roomDraft); setState(loadState()); };
  const updateReviewAnswer = (questionId: string, patch: Partial<Answer>) => setReviewAnswers(items => { const existing = items.find(item => item.questionId === questionId); if (existing) return items.map(item => item.questionId === questionId ? { ...item, ...patch } : item); return [...items, { questionId, text: "", ...patch }]; });
  const setPoints = (questionId: string, points: number) => updateReviewAnswer(questionId, { points });
  const setMax = (questionId: string, maxPoints: number) => { updateQuestion(questionId, { maxPoints }); setState(loadState()); };
  const setComment = (questionId: string, comment: string) => updateReviewAnswer(questionId, { comment });
  const saveAllReview = () => { if (!selected) return; saveReview(selected.id, reviewAnswers, reviewComment); setState(loadState()); setSelected(null); };
  const deleteParticipant = (participant: string) => { if (!window.confirm(`Teilnehmer „${participant}“ und alle zugehörigen Versuche löschen?`)) return; removeParticipant(participant); setState(loadState()); };
  const resetSubmission = (id: string) => { resetAttempt(id); setState(loadState()); setSelected(current => current?.id === id ? null : current); };
  const exportCsv = () => { const rows = [["Teilnehmer", "Abgabe", "Punkte", "Verstöße", "Gesamtzeit", "Bewertung"], ...state.attempts.filter(item => item.submittedAt).map(item => [item.participant, item.submittedAt ?? "", String(totalPoints(item)), String(item.violations.length), formatDuration(totalSeconds(item)), item.answers.some(answer => answer.points !== undefined) ? "Bewertet" : "Offen"])]; const csv = rows.map(row => row.map(value => `"${value.replaceAll('"', '""')}"`).join(";")).join("\n"); const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })); const link = document.createElement("a"); link.href = url; link.download = "refcheck-auswertung.csv"; link.click(); URL.revokeObjectURL(url); };
  const exportPdf = () => printAttempts(state, state.attempts.filter(item => item.submittedAt), "RefCheck — Testergebnisse");
  const exportOne = (attempt: Attempt) => printAttempts(state, [attempt], `RefCheck — ${attempt.testKind === "video" ? "Videotest" : "Regeltest"} ${attempt.participant}`);

  const exportJson = () => {
    const safe = structuredClone(loadState());
    safe.accounts = safe.accounts.map(account => ({ ...account, password: "[redacted]" }));
    safe.admins = safe.admins.map(admin => ({ ...admin, password: "[redacted]" }));
    const url = URL.createObjectURL(new Blob([JSON.stringify(safe, null, 2)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `refcheck-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setImportNote("Backup ohne Passwort-Hashes heruntergeladen.");
  };
  const importJson = async (file: File | undefined) => {
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as ReturnType<typeof loadState>;
      if (!parsed || !Array.isArray(parsed.rooms) || !Array.isArray(parsed.questions)) {
        setImportNote("Die Datei enthält keinen gültigen RefCheck-Stand.");
        return;
      }
      const current = loadState();
      const next = {
        ...current,
        ...parsed,
        accounts: current.accounts,
        admins: current.admins,
      };
      saveState(next);
      setState(loadState());
      setImportNote("Fragen, Räume und Versuche übernommen. Konten/Passwörter blieben unverändert.");
    } catch {
      setImportNote("Die Datei konnte nicht gelesen werden.");
    }
  };

  if (!authenticated) return <div className="app-shell"><header className="topbar"><Brand /><Link href="/" className="nav-link"><ArrowLeft size={14} /> Zur Teilnehmerseite</Link></header><main className="admin-login"><FlowLines /><div className="admin-login-mark"><SlidersHorizontal size={22} /></div><div className="eyebrow"><span className="eyebrow-line" /> REFCHECK / ADMIN</div><h1>Adminbereich<br /><em>nur für die Leitung.</em></h1><p className="muted">Das Leitungspasswort prüft der Server. Es steht nicht im Seiten-Skript.</p><form className="auth-card admin-auth-card" onSubmit={login}><label>Admin-Passwort<input type="password" value={password} onChange={event => setPassword(event.target.value)} placeholder="Admin-Passwort eingeben" autoFocus /></label><label className="auth-honeypot" aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" value={honeypot} onChange={event => setHoneypot(event.target.value)} /></label>{challenge && <label>Sicherheitsfrage: {challenge.a} + {challenge.b}?<input inputMode="numeric" value={guardAnswer} onChange={event => setGuardAnswer(event.target.value)} placeholder="Ergebnis" required /></label>}{adminError && <div className="form-error" role="alert">{adminError}</div>}<button className="primary-button full" type="submit">Adminbereich öffnen <ArrowRight size={17} /></button><div className="secure-line"><ShieldCheck size={13} /> Teilnehmerdaten dieses Geräts liegen weiter im Browser</div></form></main></div>;

  const selectTab = (next: Tab) => { setTab(next); setSelected(null); };
  return <div className="app-shell admin-shell"><aside className="admin-sidebar"><Brand /><div className="admin-sidebar-label">Bereich</div><button className={`side-nav ${tab === "overview" ? "active" : ""}`} onClick={() => selectTab("overview")}><LayoutDashboard size={17} /> Auswertung <span>{state.attempts.filter(item => item.submittedAt).length}</span></button><button className={`side-nav ${tab === "questions" ? "active" : ""}`} onClick={() => selectTab("questions")}><ClipboardList size={17} /> Tests <span>{roomQuestions(state, activeRoomId).length}</span></button><button className={`side-nav ${tab === "rooms" ? "active" : ""}`} onClick={() => selectTab("rooms")}><Users size={17} /> Admin-Räume <span>{state.rooms.length}</span></button><button className={`side-nav ${tab === "settings" ? "active" : ""}`} onClick={() => selectTab("settings")}><KeyRound size={17} /> Zugang & Zeit</button><button className={`side-nav ${tab === "participants" ? "active" : ""}`} onClick={() => selectTab("participants")}><Users size={17} /> Teilnehmer <span>{participants.length}</span></button><div className="sidebar-bottom"><div className="admin-profile"><span className="avatar">AD</span><span><strong>Admin</strong><small>Prüfer:in</small></span></div><button className="side-nav logout-side" onClick={logout}><LogOut size={16} /> Abmelden</button></div></aside><main className="admin-content"><header className="admin-topbar"><div><span className="label">REFCHECK / Leitung</span><h1>{selected ? "Detailauswertung" : tab === "overview" ? "Auswertung" : tab === "questions" ? "Fragenmanager" : tab === "rooms" ? "Admin-Räume" : tab === "settings" ? "Zugang & Zeitfenster" : "Teilnehmerverwaltung"}</h1></div><div className="admin-top-actions"><span className="live-dot"><i /> SYSTEM ONLINE</span><Link href="/" className="secondary-button"><ArrowLeft size={15} /> Teilnehmeransicht</Link></div></header>{selected ? <ReviewPanel attempt={selected} state={state} reviewAnswers={reviewAnswers} reviewComment={reviewComment} setReviewComment={setReviewComment} setPoints={setPoints} setMax={setMax} setComment={setComment} saveAllReview={saveAllReview} onClose={() => setSelected(null)} onReset={resetSubmission} /> : tab === "overview" ? <Overview state={state} attempts={attempts} query={query} setQuery={setQuery} onlyOpen={onlyOpen} setOnlyOpen={setOnlyOpen} openReview={openReview} exportCsv={exportCsv} exportPdf={exportPdf} onPdf={exportOne} onReset={resetSubmission} exportJson={exportJson} importJson={file => void importJson(file)} importNote={importNote} /> : tab === "questions" ? <ExamDesk roomId={activeRoomId} rooms={state.rooms} onRoom={chooseRoom} /> : tab === "rooms" ? <RoomDesk rooms={state.rooms} draft={roomDraft} onDraft={setRoomDraft} onSelect={chooseRoom} onCreate={makeRoom} onSave={persistRoom} onDelete={id => void removeRoom(id)} onOpenQuestions={id => { chooseRoom(id); setTab("questions"); }} admins={adminsDraft} accounts={state.accounts} onAddAdmin={addStaff} onPatchAdmin={patchStaff} onRemoveAdmin={removeStaff} /> : tab === "settings" ? <SettingsManager rooms={state.rooms} draft={roomDraft} onSelect={chooseRoom} onDraft={setRoomDraft} saveSettings={saveAllSettings} /> : <ParticipantsManager participants={participants} attempts={state.attempts} accounts={state.accounts} onDelete={deleteParticipant} onReset={resetSubmission} onPdf={exportOne} />}</main></div>;
}

function Overview({ state, attempts, query, setQuery, onlyOpen, setOnlyOpen, openReview, exportCsv, exportPdf, onPdf, onReset, exportJson, importJson, importNote }: { state: ReturnType<typeof loadState>; attempts: Attempt[]; query: string; setQuery: (value: string) => void; onlyOpen: boolean; setOnlyOpen: (value: boolean) => void; openReview: (attempt: Attempt) => void; exportCsv: () => void; exportPdf: () => void; onPdf: (attempt: Attempt) => void; onReset: (id: string) => void; exportJson: () => void; importJson: (file?: File) => void; importNote: string }) {
  const [pendingReset, setPendingReset] = useState<string | null>(null);
  return <><section className="admin-stats"><div className="admin-stat"><span>ABGEGEBENE TESTS</span><strong>{state.attempts.filter(item => item.submittedAt).length}</strong><small>insgesamt</small></div><div className="admin-stat"><span>OFFENE BEWERTUNGEN</span><strong>{state.attempts.filter(item => item.submittedAt && !item.answers.some(answer => answer.points !== undefined)).length}</strong><small>wartet auf Auswertung</small></div><div className="admin-stat"><span>ERGEBNISFREIGABE</span><strong>{areResultsVisible(roomWindow(state.rooms[0])) ? "LIVE" : "GEPLANT"}</strong><small>{state.rooms[0]?.name}: {formatDate(state.rooms[0]?.resultsVisibleAt)}</small></div><div className="admin-stat"><span>FRAGEN IM POOL</span><strong>{state.questions.length}</strong><small>aktiv</small></div></section><section className="table-card"><div className="table-toolbar"><div><h2>Backup & Wiederherstellung</h2><span className="muted small">JSON-Export ohne Passwort-Hashes. Import überschreibt Fragen/Räume/Versuche, lässt Konten unberührt.</span></div><div className="toolbar-actions"><button className="secondary-button" type="button" onClick={exportJson}><Download size={15} /> JSON exportieren</button><label className="secondary-button"><Upload size={15} /> JSON importieren<input type="file" accept="application/json,.json" hidden onChange={event => importJson(event.target.files?.[0] ?? undefined)} /></label></div></div>{importNote && <p className="muted small" role="status">{importNote}</p>}</section><section className="table-card"><div className="table-toolbar"><div><h2>Punkte nach Bewertung</h2><span className="muted small">Sortiert nach Punkten. Teilnehmer sehen das erst ab der Freigabe ihres Raums.</span></div></div><div className="table-wrap"><table><thead><tr><th>Teilnehmer</th><th>Test</th><th>Punkte</th><th>Status</th><th>Sichtbar ab</th></tr></thead><tbody>{state.attempts.filter(item => item.submittedAt).slice().sort((a, b) => totalPoints(b) - totalPoints(a)).map(item => { const room = findRoom(state, item.roomId); const graded = item.answers.some(answer => answer.points !== undefined); return <tr key={item.id}><td><strong>{item.participant}</strong></td><td>{item.testKind === "video" ? "Videotest" : "Regeltest"}</td><td>{graded ? `${totalPoints(item)} / ${maxPoints(attemptQuestions(state, item))}` : "noch offen"}</td><td>{graded ? "Bewertet" : "Wartet"}</td><td>{formatDate(scheduleFor(room, item.testKind ?? "text").resultsVisibleAt)}</td></tr>; })}{state.attempts.every(item => !item.submittedAt) && <tr><td colSpan={5}>Noch keine Abgabe.</td></tr>}</tbody></table></div></section><section className="table-card"><div className="table-toolbar"><div><h2>Eingereichte Tests</h2><span className="muted small">Verbindlich abgegebene Versuche</span></div><div className="toolbar-actions"><div className="search-box"><Search size={15} /><input placeholder="Teilnehmer suchen …" value={query} onChange={event => setQuery(event.target.value)} /></div><button className={`secondary-button ${onlyOpen ? "selected-filter" : ""}`} onClick={() => setOnlyOpen(!onlyOpen)}><Filter size={15} /> {onlyOpen ? "Nur offen" : "Alle"}</button><button className="secondary-button" onClick={exportCsv}><Download size={15} /> CSV</button><button className="secondary-button" onClick={exportPdf}><Printer size={15} /> PDF</button></div></div><div className="table-wrap"><table><thead><tr><th>TEILNEHMER</th><th>ABGEGEBEN</th><th>ANTI-CHEAT-STATUS</th><th>BEWERTUNG</th><th /></tr></thead><tbody>{attempts.map(attempt => { const graded = attempt.answers.some(answer => answer.points !== undefined); return <tr key={attempt.id} onClick={() => openReview(attempt)}><td><div className="participant-cell"><span className="avatar">{attempt.participant.slice(0, 2).toUpperCase()}</span><div><strong>{attempt.participant}</strong><small>ID {attempt.id.slice(-8).toUpperCase()}</small></div></div></td><td><strong className="table-date">{formatDate(attempt.submittedAt)}</strong><small>{formatTime(attempt.submittedAt ?? "")} · {formatDuration(totalSeconds(attempt))}</small></td><td>{attempt.violations.length === 0 ? <span className="status-badge clean"><ShieldCheck size={14} /> Sauber <b>0x verlassen</b></span> : <span className="status-badge warning"><ShieldAlert size={14} /> Warnung <b>{attempt.violations.length}x verlassen</b></span>}</td><td><span className={`review-status ${graded ? "graded" : "open"}`}><i /> {graded ? `${totalPoints(attempt)}/${maxPoints(attemptQuestions(state, attempt))} Punkte` : "Offen"}</span></td><td><button className="secondary-button" type="button" onClick={event => { event.stopPropagation(); onPdf(attempt); }}><Printer size={14} /> PDF</button><button className="secondary-button" type="button" onClick={event => { event.stopPropagation(); if (pendingReset === attempt.id) { onReset(attempt.id); setPendingReset(null); } else setPendingReset(attempt.id); }}><RotateCcw size={14} /> {pendingReset === attempt.id ? "Wirklich" : "Zurücksetzen"}</button><button className="row-arrow"><ArrowRight size={16} /></button></td></tr>})}</tbody></table>{attempts.length === 0 && <div className="empty-state"><FileText size={28} /><strong>Keine Tests gefunden</strong><span>Es liegen keine passenden Abgaben vor.</span></div>}</div></section></>;
}

function ReviewPanel({ attempt, state, reviewAnswers, reviewComment, setReviewComment, setPoints, setMax, setComment, saveAllReview, onClose, onReset }: { attempt: Attempt; state: ReturnType<typeof loadState>; reviewAnswers: Answer[]; reviewComment: string; setReviewComment: (value: string) => void; setPoints: (id: string, points: number) => void; setMax: (id: string, maxPoints: number) => void; setComment: (id: string, comment: string) => void; saveAllReview: () => void; onClose: () => void; onReset: (id: string) => void }) {
  const [confirmReset, setConfirmReset] = useState(false);
  return <div className="review-view"><div className="review-back"><button className="text-button" onClick={onClose}><ArrowLeft size={15} /> Zur Übersicht</button><span className="review-id">VERSUCH {attempt.id.slice(-8).toUpperCase()}</span></div><section className="review-head"><div className="participant-cell large"><span className="avatar">{attempt.participant.slice(0, 2).toUpperCase()}</span><div><h2>{attempt.participant}</h2><span className="muted">Abgegeben am {formatDate(attempt.submittedAt)} · Gesamtzeit {formatDuration(totalSeconds(attempt))}</span></div></div><div className="review-head-status">{attempt.violations.length === 0 ? <span className="status-badge clean"><ShieldCheck size={14} /> Sauber · 0x verlassen</span> : <span className="status-badge warning"><ShieldAlert size={14} /> {attempt.violations.length}x verlassen</span>}<strong>{reviewAnswers.reduce((sum, item) => sum + (item.points ?? 0), 0)} <small>/ {maxPoints(attemptQuestions(state, attempt))} PUNKTE</small></strong></div></section>{attempt.violations.length > 0 && <div className="violation-log"><ShieldAlert size={17} /><div><strong>Anti-Cheat-Protokoll</strong><span>{attempt.violations.map(item => `Tab verlassen um ${formatTime(item.leftAt)} · ${item.durationSeconds}s`).join(" / ")}</span></div></div>}<div className="review-list">{attemptQuestions(state, attempt).map((question, index) => { const answer = reviewAnswers.find(item => item.questionId === question.id) ?? { questionId: question.id, text: "" }; return <article className="review-question" key={question.id}><div className="review-question-top"><span className="question-index">{String(index + 1).padStart(2, "0")}</span><h3>{question.prompt}</h3><span className="max-points">{formatDuration(attempt.questionSeconds[question.id] ?? 0)} genutzt · MAX. 2 PUNKTE</span></div><div className="answer-readonly">{answer.text || "Keine Antwort abgegeben."}</div><div className="score-row"><label>MAXIMUM<input type="number" min="0" max="100" value={question.maxPoints ?? 2} onChange={event => setMax(question.id, Math.max(0, Math.min(100, Number(event.target.value) || 0)))} /></label><label>PUNKTE<select value={answer.points ?? ""} onChange={event => setPoints(question.id, Number(event.target.value))}><option value="">—</option>{Array.from({ length: (question.maxPoints ?? 2) + 1 }, (_, points) => <option key={points} value={points}>{points} / {question.maxPoints ?? 2}</option>)}</select></label><div className="score-guide"><span>0 bis {question.maxPoints ?? 2} Punkte</span></div></div><label className="question-comment">Kommentar für diese Frage<textarea value={answer.comment ?? ""} onChange={event => setComment(question.id, event.target.value)} placeholder="Kurze Rückmeldung zur Begründung …" /></label></article>; })}</div><div className="review-final"><div><span className="label">ABSCHLIESSENDER KOMMENTAR</span><textarea value={reviewComment} onChange={event => setReviewComment(event.target.value)} placeholder="Zusammenfassung für die Teilnehmer:in …" /></div><div className="review-save"><span className="muted small">Alle Punkte und Kommentare werden gemeinsam gespeichert.</span><button className="secondary-button" type="button" onClick={() => { if (confirmReset) onReset(attempt.id); else setConfirmReset(true); }}><RotateCcw size={15} /> {confirmReset ? "Wirklich zurücksetzen" : "Abgabe zurücksetzen"}</button><button className="primary-button" onClick={saveAllReview}><Save size={16} /> Bewertung speichern</button></div></div></div>;
}

function TestTiming({ schedule, onChange }: { schedule: TestSchedule; onChange: (next: TestSchedule) => void }) { return <div className="test-schedule"><div><span className="label">Offen bis zur Abgabe</span><StayCalendar mode="range" start={schedule.availableFrom} end={schedule.availableUntil} onStart={() => undefined} onRange={(availableFrom, availableUntil) => onChange({ ...schedule, availableFrom, availableUntil })} /></div><div><span className="label">Bewertung wird frei</span><p className="muted small">Vorher korrigierst du. Ab diesem Termin sehen alle die Punkte gleichzeitig.</p><StayCalendar mode="day" start={schedule.resultsVisibleAt} onStart={resultsVisibleAt => onChange({ ...schedule, resultsVisibleAt })} /></div></div>; }
function QuestionsManager({ questions, rooms, activeRoomId, onRoom, patchQuestion, addQuestion, removeQuestion, importVideos, saveAllQuestions, textSchedule, videoSchedule, onSchedule }: { questions: Question[]; rooms: { id: string; name: string }[]; activeRoomId: string; onRoom: (id: string) => void; patchQuestion: (id: string, patch: Partial<Question>) => void; addQuestion: (kind: "text" | "video") => void; removeQuestion: (id: string) => void; importVideos: (files: File[]) => Promise<void>; saveAllQuestions: () => void; textSchedule: TestSchedule; videoSchedule: TestSchedule; onSchedule: (kind: "text" | "video", schedule: TestSchedule) => void }) {
  const written = questions.filter(question => (question.kind ?? "text") !== "video");
  const videos = questions.filter(question => question.kind === "video");
  const upload = async (id: string, file: File | undefined) => {
    if (!file) return;
    await saveVideo(id, file);
    patchQuestion(id, { kind: "video", videoName: file.name });
  };
  return <section className="question-manager"><div className="manager-toolbar"><div><h2>Zwei getrennte Tests</h2><p className="muted">Regeltest und Videotest laufen getrennt. Im Videotest kannst du bis zu 15 Dateien auf einmal ablegen und danach nur noch benennen.</p><label className="room-switch">Raum<select value={activeRoomId} onChange={event => onRoom(event.target.value)}>{rooms.map(room => <option key={room.id} value={room.id}>{room.name}</option>)}</select></label></div><button className="primary-button" onClick={saveAllQuestions}><Save size={16} /> Tests speichern</button></div>
    <div className="test-area"><div className="manager-toolbar"><div><h2>Regeltest</h2><p className="muted">{written.length} schriftliche Fragen</p></div><button className="secondary-button" onClick={() => addQuestion("text")}><Plus size={15} /> Frage</button></div><TestTiming schedule={textSchedule} onChange={schedule => onSchedule("text", schedule)} /><div className="manager-list">{written.map((question, index) => <article className="manager-question" key={question.id}><div className="manager-number">{String(index + 1).padStart(2, "0")}</div><div className="manager-fields"><label>Regelfrage<textarea value={question.prompt} onChange={event => patchQuestion(question.id, { prompt: event.target.value })} /></label><label>Hinweis für Teilnehmer<input value={question.hint} onChange={event => patchQuestion(question.id, { hint: event.target.value })} /></label><label>Punkte für diese Aufgabe<input type="number" min="0" max="20" value={question.maxPoints ?? 2} onChange={event => patchQuestion(question.id, { maxPoints: Math.max(0, Number(event.target.value) || 0) })} /></label></div><button className="danger-button" onClick={() => removeQuestion(question.id)} aria-label="Frage entfernen"><Trash2 size={15} /></button></article>)}{written.length === 0 && <p className="muted">Noch keine schriftliche Frage.</p>}</div></div>
    <div className="test-area"><div className="manager-toolbar"><div><h2>Videotest</h2><p className="muted">{videos.length} Sequenzen · bis zu 15 Dateien gleichzeitig</p></div><label className="secondary-button file-button"><Film size={15} /> Videos hochladen<input type="file" accept="video/*" multiple onChange={event => { void importVideos(Array.from(event.target.files ?? [])); event.target.value = ""; }} /></label></div><TestTiming schedule={videoSchedule} onChange={schedule => onSchedule("video", schedule)} /><div className="manager-list">{videos.map((question, index) => <article className="manager-question" key={question.id}><div className="manager-number">{String(index + 1).padStart(2, "0")}</div><div className="manager-fields"><label>Name der Sequenz<input value={question.prompt} onChange={event => patchQuestion(question.id, { prompt: event.target.value })} /></label><label>Punkte für diese Aufgabe<input type="number" min="0" max="20" value={question.maxPoints ?? 2} onChange={event => patchQuestion(question.id, { maxPoints: Math.max(0, Number(event.target.value) || 0) })} /></label><label className="video-upload">Video ersetzen<input type="file" accept="video/*" onChange={event => void upload(question.id, event.target.files?.[0])} />{question.videoName && <span>{question.videoName}</span>}</label></div><button className="danger-button" onClick={() => removeQuestion(question.id)} aria-label="Sequenz entfernen"><Trash2 size={15} /></button></article>)}{videos.length === 0 && <p className="muted">Noch keine Videodatei. Der Upload legt die Sequenzen direkt an.</p>}</div></div></section>;
}

function SettingsManager({ rooms, draft, onSelect, onDraft, saveSettings }: { rooms: Room[]; draft: Room; onSelect: (id: string) => void; onDraft: (room: Room) => void; saveSettings: () => void }) {
  const copyCode = () => void navigator.clipboard?.writeText(draft.accessCode);
  const schedule = roomWindow(draft);
  return <section className="settings-grid"><div className="settings-card"><div className="settings-card-head"><div><span className="label"><KeyRound size={13} /> RAUM</span><h2>{draft.name}</h2><p className="muted">Zeitraum, Code und Bestehensgrenze gelten nur für den gewählten Raum.</p></div></div><label className="room-switch">Raum<select value={draft.id} onChange={event => onSelect(event.target.value)}>{rooms.map(room => <option key={room.id} value={room.id}>{room.name}</option>)}</select></label><div className="code-control"><input value={draft.accessCode} readOnly spellCheck={false} /><button className="secondary-button" onClick={copyCode}><Copy size={15} /> Kopieren</button></div><p className="settings-note">Der Zugangscode bleibt fest. Neue Teilnehmer geben ihn nur bei der Registrierung ein.</p></div><div className="settings-card"><div className="settings-card-head"><div><span className="label"><CalendarClock size={13} /> ZEITEN</span><h2>Liegen am jeweiligen Test</h2><p className="muted">Regeltest und Videotest haben eigene Termine. Du stellst sie im Fragenmanager ein und speicherst den Test dort.</p></div></div></div><div className="settings-card"><div className="settings-card-head"><div><span className="label"><CalendarClock size={13} /> HINWEIS</span><h2>Nicht mehr ein Fenster für alles</h2></div></div><div className="window-preview"><span className="save-dot" /> Status: <strong>{areResultsVisible(schedule) ? "sichtbar" : "noch verborgen"}</strong></div></div><div className="settings-card"><label>Mindestpunktzahl<input type="number" min="0" value={draft.passMark} onChange={event => onDraft({ ...draft, passMark: Number(event.target.value) })} /></label></div><div className="settings-actions"><span className="muted small">Gespeichert wird nur {draft.name}.</span><button className="primary-button" onClick={saveSettings}><Save size={16} /> Raum speichern</button></div></section>;
}

function ParticipantsManager({ participants, attempts, accounts, onDelete, onReset, onPdf }: { participants: string[]; attempts: Attempt[]; accounts: Account[]; onDelete: (participant: string) => void; onReset: (id: string) => void; onPdf: (attempt: Attempt) => void }) {
  const [pending, setPending] = useState<string | null>(null);
  const names = Array.from(new Set([...participants, ...accounts.map(account => account.name)])).sort((a, b) => a.localeCompare(b, "de"));
  return <section className="participants-panel"><div className="manager-toolbar"><div><h2>Teilnehmergruppe</h2><p className="muted">Passwörter werden als Prüfsumme auf diesem Gerät gespeichert und nicht angezeigt. Eine zurückgesetzte Abgabe kann neu gestartet werden.</p></div><span className="tiny-status">{names.length} PERSONEN</span></div><div className="participant-list">{names.map(participant => { const userAttempts = attempts.filter(item => item.participant === participant); const account = accounts.find(item => item.name.toLowerCase() === participant.toLowerCase()); const submitted = userAttempts.filter(item => item.submittedAt); return <div className="participant-admin-row" key={participant}><span className="avatar">{participant.slice(0, 2).toUpperCase()}</span><div><strong>{participant}</strong><small>{userAttempts.length} Versuch{userAttempts.length === 1 ? "" : "e"} · {submitted.length} abgegeben</small><span className="secret-line">{account ? "Passwort gespeichert, nicht lesbar" : "Noch kein Passwort hinterlegt"}</span></div>{submitted.filter(attempt => attempt.testKind !== "video").map(attempt => <button className="secondary-button" type="button" key={`${attempt.id}-pdf`} onClick={() => onPdf(attempt)}><Printer size={14} /> Regeltest PDF</button>)}{submitted.map(attempt => <button className="secondary-button" type="button" key={attempt.id} onClick={() => { if (pending === attempt.id) { onReset(attempt.id); setPending(null); } else setPending(attempt.id); }}><RotateCcw size={14} /> {pending === attempt.id ? "Wirklich" : `${attempt.testKind === "video" ? "Videotest" : "Regeltest"} neu`}</button>)}<button className="danger-button" onClick={() => onDelete(participant)}><Trash2 size={15} /> Entfernen</button></div>; })}</div></section>;
}
