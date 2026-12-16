export type QuestionKind = "text" | "video";
export type RestartChoice = "Weiterspielen" | "indirekter Freistoß" | "direkter Freistoß" | "Strafstoß";
export type CardChoice = "keine Karte" | "gelbe Karte" | "rote Karte";
export const restartChoices: RestartChoice[] = ["Weiterspielen", "indirekter Freistoß", "direkter Freistoß", "Strafstoß"];
export const cardChoices: CardChoice[] = ["keine Karte", "gelbe Karte", "rote Karte"];
export type Question = { id: string; order: number; prompt: string; hint: string; kind?: QuestionKind; videoName?: string; roomId?: string; examId?: string; maxPoints?: number; secondsLimit?: number };
export type Violation = { id: string; leftAt: string; returnedAt: string; durationSeconds: number };
export type Answer = { questionId: string; text: string; points?: number; comment?: string; restart?: RestartChoice; card?: CardChoice; timedOut?: boolean };
export type TestKind = "text" | "video";
export type Attempt = { id: string; participant: string; roomId?: string; examId?: string; testKind?: TestKind; startedAt: string; submittedAt?: string; answers: Answer[]; violations: Violation[]; questionSeconds: Record<string, number>; adminComment?: string };
export type Exam = { id: string; roomId: string; name: string; kind: TestKind; availableFrom: string; availableUntil: string; resultsVisibleAt: string };
export type RoomFile = { id: string; name: string; size: number; addedAt: string };
export type NewsItem = { id: string; title: string; body: string; createdAt: string };
export type StaffAdmin = { id: string; name: string; password: string; enabled: boolean };
export type Account = { name: string; password: string; roomId: string };
export type TestSchedule = { availableFrom: string; availableUntil: string; resultsVisibleAt: string };
export type Room = { id: string; name: string; accessCode: string; createdAt: string; note: string; availableFrom: string; availableUntil: string; resultsVisibleAt: string; passMark: number; files: RoomFile[]; news: NewsItem[]; textSchedule?: TestSchedule; videoSchedule?: TestSchedule };
export type TestSettings = { accessCode: string; availableFrom: string; availableUntil: string; resultsVisibleAt: string; passMark: number };
export type AppState = { questions: Question[]; attempts: Attempt[]; settings: TestSettings; rooms: Room[]; admins: StaffAdmin[]; accounts: Account[]; exams: Exam[] };
export const DEFAULT_ROOM_ID = "room-default";

const STORAGE_KEY = "refcheck-state-v1";
const SESSION_KEY = "refcheck-session-v1";
const ROOM_KEY = "refcheck-room-v1";
const defaultSettings: TestSettings = { accessCode: "", availableFrom: "2026-01-01T00:00", availableUntil: "2026-12-31T23:59", resultsVisibleAt: "2026-12-01T18:00", passMark: 12 };

export const seedQuestions: Question[] = [
  { id: "q1", order: 1, prompt: "Ein Verteidiger spielt den Ball kontrolliert zu seinem Torwart zurück. Der Torwart nimmt den Ball anschließend mit den Händen auf. Wie entscheidet ihr?", hint: "Begründe Entscheidung, Spielfortsetzung und mögliche Disziplinarmaßnahmen." },
  { id: "q2", order: 2, prompt: "Ein Angreifer steht im Abseits, greift aber nicht aktiv ein. Ein Mitspieler erzielt unmittelbar danach ein Tor. Welche Kriterien prüfst du?", hint: "Gehe auf Eingreifen ins Spiel, Beeinflussung des Gegners und Zeitpunkt des Abspiels ein." },
  { id: "q3", order: 3, prompt: "Der Torwart hält den Ball sechs Sekunden in den Händen. Welche aktuelle Regel gilt und wie wird das Spiel fortgesetzt?", hint: "Nenne die relevante Zeitvorgabe und die konkrete Spielfortsetzung." },
  { id: "q4", order: 4, prompt: "Ein Spieler begeht im Mittelfeld ein taktisches Foul, um einen aussichtsreichen Angriff zu unterbinden. Welche persönlichen Strafen kommen in Betracht?", hint: "Unterscheide zwischen Verwarnung, Vorteilsbestimmung und Schwere des Vergehens." },
  { id: "q5", order: 5, prompt: "Bei einem Strafstoß täuscht der Schütze nach abgeschlossenem Anlauf und erzielt ein Tor. Wie lautet deine Entscheidung?", hint: "Beurteile die Täuschung, das Ergebnis des Strafstoßes und die persönliche Strafe." },
  { id: "q6", order: 6, prompt: "Der Ball platzt während eines laufenden Angriffs im Strafraum. Wie setzt du das Spiel fort?", hint: "Erkläre, wann der Ball als unbrauchbar gilt und an welcher Stelle der Schiedsrichterball erfolgt." },
  { id: "q7", order: 7, prompt: "Ein Auswechselspieler betritt ohne Erlaubnis das Spielfeld und verhindert eine klare Torchance. Wie entscheidest du?", hint: "Nenne Spielfortsetzung und mindestens die relevante persönliche Strafe." },
  { id: "q8", order: 8, prompt: "Ein Spieler zieht im eigenen Strafraum am Trikot eines Gegenspielers. Der Ball ist spielbar, aber kein Torabschluss unmittelbar bevorstehend. Was ist zu ahnden?", hint: "Trenne das Vergehen, die Spielfortsetzung und die angemessene Disziplinarmaßnahme." },
  { id: "q9", order: 9, prompt: "Ein Freistoß wird schnell ausgeführt, während ein Gegenspieler noch nicht den vorgeschriebenen Abstand eingenommen hat. Der Ball trifft den Gegner. Wie gehst du vor?", hint: "Berücksichtige die bewusst schnelle Ausführung und ob der Ballbesitz verloren geht." },
  { id: "q10", order: 10, prompt: "Nach einem Zweikampf bleibt ein Spieler verletzt liegen. Der Ball wird aus Fairness ins Seitenaus gespielt. Wie organisierst du die Spielfortsetzung?", hint: "Beschreibe Einwurf, Rückgabe des Balles und dein Management der Situation." },
];

const demoAttempt: Attempt = { id: "demo-001", participant: "Lea Hoffmann", startedAt: "2026-11-26T14:18:00.000Z", submittedAt: "2026-11-26T14:42:00.000Z", answers: seedQuestions.map((question, index) => ({ questionId: question.id, text: index === 0 ? "Indirekter Freistoß für die angreifende Mannschaft, da der Rückpass kontrolliert gespielt wurde und der Torwart den Ball aufnimmt." : "Beispielantwort zur Demonstration der Auswertung.", points: index < 8 ? 2 : undefined, comment: index === 0 ? "Sauber begründet und korrekt fortgesetzt." : undefined })), violations: [], questionSeconds: { q1: 94, q2: 71, q3: 83, q4: 126, q5: 62, q6: 88, q7: 104, q8: 76, q9: 91, q10: 119 }, adminComment: "Bei den letzten beiden Situationen die Spielfortsetzung noch genauer abgrenzen." };
function defaultRoom(accessCode = defaultSettings.accessCode, settings = defaultSettings): Room { return { id: DEFAULT_ROOM_ID, name: "Hauptraum", accessCode, createdAt: "2026-01-01T00:00:00.000Z", note: "", availableFrom: settings.availableFrom, availableUntil: settings.availableUntil, resultsVisibleAt: settings.resultsVisibleAt, passMark: settings.passMark, files: [], news: [] }; }
function blankSchedule(settings: TestSettings): TestSchedule { return { availableFrom: settings.availableFrom, availableUntil: settings.availableUntil, resultsVisibleAt: settings.resultsVisibleAt }; }
function hydrateRoom(room: Partial<Room> | undefined, settings: TestSettings): Room { const fallback = blankSchedule({ ...settings, availableFrom: room?.availableFrom || settings.availableFrom, availableUntil: room?.availableUntil || settings.availableUntil, resultsVisibleAt: room?.resultsVisibleAt || settings.resultsVisibleAt, accessCode: settings.accessCode, passMark: settings.passMark }); return { id: room?.id || createId("room"), name: room?.name?.trim() || "Raum", accessCode: room?.accessCode || settings.accessCode, createdAt: room?.createdAt || new Date().toISOString(), note: room?.note ?? "", availableFrom: fallback.availableFrom, availableUntil: fallback.availableUntil, resultsVisibleAt: fallback.resultsVisibleAt, passMark: room?.passMark ?? settings.passMark, files: room?.files ?? [], news: room?.news ?? [], textSchedule: room?.textSchedule ?? fallback, videoSchedule: room?.videoSchedule ?? fallback }; }
function defaultState(): AppState {
  const accessCode = generateAccessCode();
  const settings = { ...defaultSettings, accessCode };
  return { questions: [], attempts: [], settings, rooms: [defaultRoom(accessCode, settings)], admins: [], accounts: [], exams: [] };
}

export function loadState(): AppState {
  if (typeof window === "undefined") return defaultState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) { const state = defaultState(); window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); return state; }
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (!parsed.questions?.length && !parsed.exams?.length) return defaultState();
    const settings = { ...defaultSettings, ...parsed.settings };
    const rooms = (parsed.rooms?.length ? parsed.rooms : [defaultRoom(settings.accessCode, settings)]).map(room => hydrateRoom(room, settings));
    const questions = (parsed.questions ?? []).map(question => ({ ...question, kind: question.kind ?? "text" as const, roomId: question.roomId ?? DEFAULT_ROOM_ID, maxPoints: questionPoints(question), secondsLimit: question.secondsLimit ?? (question.kind === "video" ? 10 : 180) }));
    const bundled = attachExams(rooms, questions, parsed.exams ?? [], settings);
    return {
      questions: bundled.questions,
      attempts: (parsed.attempts ?? []).map(attempt => ({ ...attempt, roomId: attempt.roomId ?? DEFAULT_ROOM_ID, examId: attempt.examId ?? bundled.exams.find(exam => exam.roomId === (attempt.roomId ?? DEFAULT_ROOM_ID) && exam.kind === (attempt.testKind ?? "text"))?.id, questionSeconds: attempt.questionSeconds ?? {}, testKind: attempt.testKind ?? "text" })),
      settings,
      rooms,
      admins: parsed.admins ?? [],
      accounts: parsed.accounts ?? [],
      exams: bundled.exams,
    };
  } catch { return defaultState(); }
}
export function saveState(state: AppState) { if (typeof window !== "undefined") window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
export function getSession() { return typeof window === "undefined" ? null : window.localStorage.getItem(SESSION_KEY); }
export function setSession(username: string, roomId = DEFAULT_ROOM_ID) { if (typeof window !== "undefined") { window.localStorage.setItem(SESSION_KEY, username); window.localStorage.setItem(ROOM_KEY, roomId); } }
export function getActiveRoomId() { return typeof window === "undefined" ? DEFAULT_ROOM_ID : window.localStorage.getItem(ROOM_KEY) || DEFAULT_ROOM_ID; }
export function clearSession() { if (typeof window !== "undefined") { window.localStorage.removeItem(SESSION_KEY); window.localStorage.removeItem(ROOM_KEY); } }
export function roomQuestions(state: AppState, roomId = DEFAULT_ROOM_ID) { return state.questions.filter(question => (question.roomId ?? DEFAULT_ROOM_ID) === roomId).sort((a, b) => a.order - b.order); }
export function questionsByKind(state: AppState, roomId: string, kind: TestKind) { return roomQuestions(state, roomId).filter(question => (question.kind ?? "text") === kind); }
export function examQuestions(state: AppState, examId: string) { return state.questions.filter(question => question.examId === examId).sort((a, b) => a.order - b.order); }
export function roomExams(state: AppState, roomId = DEFAULT_ROOM_ID) { return state.exams.filter(exam => exam.roomId === roomId); }
export function findExam(state: AppState, examId: string) { return state.exams.find(exam => exam.id === examId); }
export function attemptQuestions(state: AppState, attempt: Attempt) { if (attempt.examId) return examQuestions(state, attempt.examId); return questionsByKind(state, attempt.roomId ?? DEFAULT_ROOM_ID, attempt.testKind ?? "text"); }
function attachExams(rooms: Room[], questions: Question[], exams: Exam[], settings: TestSettings) {
  const next = [...exams];
  const linked = questions.map(question => {
    if (question.examId && next.some(exam => exam.id === question.examId)) return question;
    const roomId = question.roomId ?? DEFAULT_ROOM_ID;
    const kind = question.kind ?? "text";
    let exam = next.find(item => item.roomId === roomId && item.kind === kind && item.name === (kind === "video" ? "Videotest" : "Regeltest"));
    if (!exam) {
      const room = rooms.find(item => item.id === roomId);
      const schedule = room ? scheduleFor(room, kind) : blankSchedule(settings);
      exam = { id: createId("exam"), roomId, name: kind === "video" ? "Videotest" : "Regeltest", kind, ...schedule };
      next.push(exam);
    }
    return { ...question, examId: exam.id };
  });
  return { exams: next, questions: linked };
}
export function releaseAfter(until: string, release: string) { const end = new Date(until).getTime(); const at = new Date(release).getTime(); if (Number.isFinite(end) && Number.isFinite(at) && at > end) return release; if (!Number.isFinite(end)) return release; const next = new Date(end + 60 * 60 * 1000); const pad = (value: number) => String(value).padStart(2, "0"); return `${next.getFullYear()}-${pad(next.getMonth() + 1)}-${pad(next.getDate())}T${pad(next.getHours())}:${pad(next.getMinutes())}`; }
export function saveExam(exam: Exam, questions: Question[]) { const state = loadState(); const nextExam = { ...exam, resultsVisibleAt: releaseAfter(exam.availableUntil, exam.resultsVisibleAt) }; const index = state.exams.findIndex(item => item.id === exam.id); if (index >= 0) state.exams[index] = nextExam; else state.exams.unshift(nextExam); const rest = state.questions.filter(question => question.examId !== exam.id); state.questions = [...rest, ...questions.map((question, order) => ({ ...question, order: order + 1, examId: exam.id, roomId: exam.roomId, kind: exam.kind, maxPoints: questionPoints(question), secondsLimit: Math.max(5, Number(question.secondsLimit) || (exam.kind === "video" ? 10 : 120)) }))]; saveState(state); }
export function updateQuestion(id: string, patch: Partial<Question>) { const state = loadState(); state.questions = state.questions.map(question => question.id === id ? { ...question, ...patch, maxPoints: patch.maxPoints === undefined ? question.maxPoints : Math.max(0, Math.round(Number(patch.maxPoints) || 0)) } : question); saveState(state); }
export function deleteExam(id: string) { const state = loadState(); const removed = state.questions.filter(question => question.examId === id && question.kind === "video").map(question => question.id); state.exams = state.exams.filter(exam => exam.id !== id); state.questions = state.questions.filter(question => question.examId !== id); saveState(state); return removed; }
export function findRoomByCode(state: AppState, code: string) { const normalized = code.trim().toUpperCase(); return state.rooms.find(room => room.accessCode.toUpperCase() === normalized); }
export function findRoom(state: AppState, roomId = DEFAULT_ROOM_ID): Room { return state.rooms.find(room => room.id === roomId) ?? state.rooms[0] ?? hydrateRoom({ id: DEFAULT_ROOM_ID, name: "Hauptraum" }, state.settings); }
export function roomWindow(room: Room): TestSettings { return { accessCode: room.accessCode, availableFrom: room.availableFrom, availableUntil: room.availableUntil, resultsVisibleAt: room.resultsVisibleAt, passMark: room.passMark }; }
export function scheduleFor(room: Room, kind: TestKind = "text"): TestSchedule { const own = kind === "video" ? room.videoSchedule : room.textSchedule; return { availableFrom: own?.availableFrom || room.availableFrom, availableUntil: own?.availableUntil || room.availableUntil, resultsVisibleAt: own?.resultsVisibleAt || room.resultsVisibleAt }; }
export function questionPoints(question: { maxPoints?: number }) { const value = Number(question.maxPoints); return Number.isFinite(value) && value >= 0 ? Math.round(value) : 2; }
export function maxPoints(input: number | { maxPoints?: number }[]) { return typeof input === "number" ? input * 2 : input.reduce((sum, question) => sum + questionPoints(question), 0); }
export function createRoom(name: string) { const state = loadState(); const room = hydrateRoom({ id: createId("room"), name: name.trim() || "Neuer Raum", accessCode: generateAccessCode(), createdAt: new Date().toISOString() }, state.settings); state.rooms = [room, ...state.rooms]; saveState(state); return room; }
export function saveRoom(room: Room) { const state = loadState(); const existing = state.rooms.find(item => item.id === room.id); const next = { ...room, accessCode: existing?.accessCode || room.accessCode }; state.rooms = state.rooms.map(item => item.id === room.id ? next : item); if (room.id === DEFAULT_ROOM_ID) state.settings = { ...state.settings, ...roomWindow(next), accessCode: state.settings.accessCode }; saveState(state); }
export function deleteRoom(id: string) { const state = loadState(); const removed = state.rooms.find(room => room.id === id); if (!removed) return null; const videoIds = state.questions.filter(question => (question.roomId ?? DEFAULT_ROOM_ID) === id && question.kind === "video").map(question => question.id); state.rooms = state.rooms.filter(room => room.id !== id); state.questions = state.questions.filter(question => (question.roomId ?? DEFAULT_ROOM_ID) !== id); if (!state.rooms.length) state.rooms = [hydrateRoom({ id: createId("room"), name: "Neuer Raum", accessCode: generateAccessCode(), createdAt: new Date().toISOString() }, state.settings)]; saveState(state); return { files: removed.files, videoIds }; }
export function saveAdmins(admins: StaffAdmin[]) { const state = loadState(); state.admins = admins; saveState(state); }
export function findAccount(name: string) { return loadState().accounts.find(account => account.name.toLowerCase() === name.trim().toLowerCase()); }
export async function hashPassword(password: string, salt: string = crypto.randomUUID()) { const bytes = new TextEncoder().encode(`${salt}:${password}`); const digest = await crypto.subtle.digest("SHA-256", bytes); const hex = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join(""); return `sha256$${salt}$${hex}`; }
export async function verifyPassword(password: string, stored: string) { if (!stored.startsWith("sha256$")) return password === stored; const [, salt] = stored.split("$"); return await hashPassword(password, salt) === stored; }
export async function saveAccount(name: string, password: string, roomId: string) { const state = loadState(); const trimmed = name.trim(); const hashed = password.startsWith("sha256$") ? password : await hashPassword(password); const index = state.accounts.findIndex(account => account.name.toLowerCase() === trimmed.toLowerCase()); const account = { name: trimmed, password: hashed, roomId }; if (index >= 0) state.accounts[index] = account; else state.accounts.unshift(account); state.admins = state.admins.map(admin => admin.name.toLowerCase() === trimmed.toLowerCase() ? { ...admin, password: hashed } : admin); saveState(state); }
export function resetAttempt(id: string) { const state = loadState(); state.attempts = state.attempts.filter(item => item.id !== id); saveState(state); }
async function digest(value: string) { const bytes = new TextEncoder().encode(`refcheck-staff:${value}`); const hash = await crypto.subtle.digest("SHA-256", bytes); return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, "0")).join(""); }
let adminGateNote = "";
export function adminGateMessage() { return adminGateNote; }
export async function openAdmin(password: string) {
  adminGateNote = "";
  try {
    const response = await fetch("/api/admin/login", {
      method: "POST",
      credentials: "include",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ password, website: "" }),
    });
    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) {
      adminGateNote = "Admin-API ist auf diesem Host nicht erreichbar.";
      return null;
    }
    const body = await response.json().catch(() => ({ ok: false })) as { ok?: boolean; error?: string };
    if (response.ok && body?.ok === true) { sessionStorage.setItem("refcheck-admin-name", "Leitung"); return "Leitung"; }
    if (response.status === 503) adminGateNote = "Das Leitungspasswort ist auf dem Server noch nicht hinterlegt.";
    if (response.status === 429) adminGateNote = body.error || "Zu viele Versuche. Bitte später erneut versuchen.";
    if (response.status === 403) adminGateNote = body.error || "Diese Seite darf den Admin-Login von hier aus nicht nutzen.";
  } catch { /* Der lokale Vite-Server antwortet über dieselbe Route. */ }
  for (const admin of loadState().admins.filter(person => person.enabled)) {
    if (!(await verifyPassword(password, admin.password))) continue;
    const stored = admin.password.startsWith("sha256$") ? admin.password : await hashPassword(password);
    if (stored !== admin.password) {
      const state = loadState();
      state.admins = state.admins.map(person => person.id === admin.id ? { ...person, password: stored } : person);
      state.accounts = state.accounts.map(account => account.name.toLowerCase() === admin.name.toLowerCase() ? { ...account, password: stored } : account);
      saveState(state);
    }
    sessionStorage.setItem("refcheck-staff", await digest(stored));
    sessionStorage.setItem("refcheck-admin-name", admin.name);
    return admin.name;
  }
  return null;
}
export async function adminSessionValid() {
  try {
    const response = await fetch("/api/admin/session", { credentials: "include", headers: { accept: "application/json" } });
    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const body = await response.json() as { ok?: boolean };
      if (response.ok && body?.ok === true) return true;
    }
  } catch { /* ohne Server bleibt die Zusatz-Admin-Prüfung lokal */ }
  const token = sessionStorage.getItem("refcheck-staff");
  if (!token) return false;
  for (const admin of loadState().admins.filter(person => person.enabled)) if (token === await digest(admin.password)) return true;
  return false;
}
export async function closeAdmin() { sessionStorage.removeItem("refcheck-staff"); sessionStorage.removeItem("refcheck-admin"); sessionStorage.removeItem("refcheck-admin-name"); try { await fetch("/api/admin/logout", { method: "POST", credentials: "include" }); } catch { /* lokal ohne Route */ } }
export function saveAttempt(attempt: Attempt) { const state = loadState(); const index = state.attempts.findIndex(item => item.id === attempt.id); if (index >= 0) state.attempts[index] = attempt; else state.attempts.unshift(attempt); saveState(state); }
export function removeParticipant(participant: string) { const state = loadState(); state.attempts = state.attempts.filter(item => item.participant !== participant); saveState(state); }
export function saveQuestions(questions: Question[]) { const state = loadState(); const roomIds = new Set(questions.map(question => question.roomId ?? DEFAULT_ROOM_ID)); const kept = state.questions.filter(question => !roomIds.has(question.roomId ?? DEFAULT_ROOM_ID)); state.questions = [...kept, ...questions.map((question, index) => ({ ...question, order: index + 1, kind: question.kind ?? "text", roomId: question.roomId ?? DEFAULT_ROOM_ID }))]; saveState(state); }
export function saveSettings(settings: TestSettings) { const state = loadState(); state.settings = { ...settings, accessCode: state.settings.accessCode }; state.rooms = state.rooms.map(room => room.id === DEFAULT_ROOM_ID ? { ...room, availableFrom: settings.availableFrom, availableUntil: settings.availableUntil, resultsVisibleAt: settings.resultsVisibleAt, passMark: settings.passMark } : room); saveState(state); }
export function generateAccessCode() { const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; const part = (length: number) => Array.from({ length }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join(""); return `RC-${part(4)}-${part(4)}-${part(4)}`; }
export function isTestAvailable(settings: { availableFrom: string; availableUntil: string }, now = new Date()) { const from = new Date(settings.availableFrom).getTime(); const until = new Date(settings.availableUntil).getTime(); return Number.isFinite(from) && Number.isFinite(until) && now.getTime() >= from && now.getTime() <= until; }
export function areResultsVisible(settings: { resultsVisibleAt: string }, now = new Date()) { return now.getTime() >= new Date(settings.resultsVisibleAt).getTime(); }
export function isValidDate(value?: string) { if (!value) return false; const time = new Date(value).getTime(); return Number.isFinite(time); }
export function dateTimeLocal(value?: string) { if (!value || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value) || !isValidDate(value)) return ""; return value.slice(0, 16); }
export function formatWindow(settings: { availableFrom: string; availableUntil: string }) { return `${formatDate(settings.availableFrom)} bis ${formatDate(settings.availableUntil)}`; }
export function saveReview(attemptId: string, answers: Answer[], adminComment?: string) { const state = loadState(); const attempt = state.attempts.find(item => item.id === attemptId); if (!attempt) return; attempt.answers = answers; attempt.adminComment = adminComment; saveState(state); }
export function totalPoints(attempt: Attempt) { return attempt.answers.reduce((sum, answer) => sum + (answer.points ?? 0), 0); }
export function formatDate(value?: string) { if (!isValidDate(value)) return "—"; return new Intl.DateTimeFormat("de-DE", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(value as string)); }
export function formatTime(value?: string) { if (!isValidDate(value)) return "—"; return new Intl.DateTimeFormat("de-DE", { hour: "2-digit", minute: "2-digit", second: "2-digit" }).format(new Date(value as string)); }
export function formatDuration(seconds = 0) { const minutes = Math.floor(seconds / 60); const rest = seconds % 60; return `${minutes}:${String(rest).padStart(2, "0")}`; }
export function totalSeconds(attempt: Attempt) { return Object.values(attempt.questionSeconds ?? {}).reduce((sum, seconds) => sum + seconds, 0); }
export function createId(prefix: string) { return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`; }
