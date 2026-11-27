export type Question = {
  id: string;
  order: number;
  prompt: string;
  hint: string;
};

export type Violation = {
  id: string;
  leftAt: string;
  returnedAt: string;
  durationSeconds: number;
};

export type Answer = {
  questionId: string;
  text: string;
  points?: number;
  comment?: string;
};

export type Attempt = {
  id: string;
  participant: string;
  startedAt: string;
  submittedAt?: string;
  answers: Answer[];
  violations: Violation[];
  adminComment?: string;
};

export type AppState = {
  questions: Question[];
  attempts: Attempt[];
};

const STORAGE_KEY = "refcheck-state-v1";
const SESSION_KEY = "refcheck-session-v1";

export const seedQuestions: Question[] = [
  {
    id: "q1",
    order: 1,
    prompt: "Ein Verteidiger spielt den Ball kontrolliert zu seinem Torwart zurück. Der Torwart nimmt den Ball anschließend mit den Händen auf. Wie entscheidet ihr?",
    hint: "Begründe Entscheidung, Spielfortsetzung und mögliche Disziplinarmaßnahmen.",
  },
  {
    id: "q2",
    order: 2,
    prompt: "Ein Angreifer steht im Abseits, greift aber nicht aktiv ein. Ein Mitspieler erzielt unmittelbar danach ein Tor. Welche Kriterien prüfst du?",
    hint: "Gehe auf Eingreifen ins Spiel, Beeinflussung des Gegners und Zeitpunkt des Abspiels ein.",
  },
  {
    id: "q3",
    order: 3,
    prompt: "Der Torwart hält den Ball sechs Sekunden in den Händen. Welche aktuelle Regel gilt und wie wird das Spiel fortgesetzt?",
    hint: "Nenne die relevante Zeitvorgabe und die konkrete Spielfortsetzung.",
  },
  {
    id: "q4",
    order: 4,
    prompt: "Ein Spieler begeht im Mittelfeld ein taktisches Foul, um einen aussichtsreichen Angriff zu unterbinden. Welche persönlichen Strafen kommen in Betracht?",
    hint: "Unterscheide zwischen Verwarnung, Vorteilsbestimmung und Schwere des Vergehens.",
  },
  {
    id: "q5",
    order: 5,
    prompt: "Bei einem Strafstoß täuscht der Schütze nach abgeschlossenem Anlauf und erzielt ein Tor. Wie lautet deine Entscheidung?",
    hint: "Beurteile die Täuschung, das Ergebnis des Strafstoßes und die persönliche Strafe.",
  },
  {
    id: "q6",
    order: 6,
    prompt: "Der Ball platzt während eines laufenden Angriffs im Strafraum. Wie setzt du das Spiel fort?",
    hint: "Erkläre, wann der Ball als unbrauchbar gilt und an welcher Stelle der Schiedsrichterball erfolgt.",
  },
  {
    id: "q7",
    order: 7,
    prompt: "Ein Auswechselspieler betritt ohne Erlaubnis das Spielfeld und verhindert eine klare Torchance. Wie entscheidest du?",
    hint: "Nenne Spielfortsetzung und mindestens die relevante persönliche Strafe.",
  },
  {
    id: "q8",
    order: 8,
    prompt: "Ein Spieler zieht im eigenen Strafraum am Trikot eines Gegenspielers. Der Ball ist spielbar, aber kein Torabschluss unmittelbar bevorstehend. Was ist zu ahnden?",
    hint: "Trenne das Vergehen, die Spielfortsetzung und die angemessene Disziplinarmaßnahme.",
  },
  {
    id: "q9",
    order: 9,
    prompt: "Ein Freistoß wird schnell ausgeführt, während ein Gegenspieler noch nicht den vorgeschriebenen Abstand eingenommen hat. Der Ball trifft den Gegner. Wie gehst du vor?",
    hint: "Berücksichtige die bewusst schnelle Ausführung und ob der Ballbesitz verloren geht.",
  },
  {
    id: "q10",
    order: 10,
    prompt: "Nach einem Zweikampf bleibt ein Spieler verletzt liegen. Der Ball wird aus Fairness ins Seitenaus gespielt. Wie organisierst du die Spielfortsetzung?",
    hint: "Beschreibe Einwurf, Rückgabe des Balles und dein Management der Situation.",
  },
];

const demoAttempt: Attempt = {
  id: "demo-001",
  participant: "Lea Hoffmann",
  startedAt: "2026-11-26T14:18:00.000Z",
  submittedAt: "2026-11-26T14:42:00.000Z",
  answers: seedQuestions.map((question, index) => ({
    questionId: question.id,
    text: index === 0 ? "Indirekter Freistoß für die angreifende Mannschaft, da der Rückpass kontrolliert gespielt wurde und der Torwart den Ball aufnimmt." : "Beispielantwort zur Demonstration der Auswertung.",
    points: index < 8 ? 2 : undefined,
    comment: index === 0 ? "Sauber begründet und korrekt fortgesetzt." : undefined,
  })),
  violations: [],
  adminComment: "Gute Regelsicherheit. Bei den letzten beiden Situationen bitte die Spielfortsetzung noch genauer abgrenzen.",
};

function defaultState(): AppState {
  return { questions: seedQuestions, attempts: [demoAttempt] };
}

export function loadState(): AppState {
  if (typeof window === "undefined") return defaultState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const state = defaultState();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return state;
    }
    const parsed = JSON.parse(raw) as AppState;
    if (!parsed.questions?.length) return defaultState();
    return parsed;
  } catch {
    return defaultState();
  }
}

export function saveState(state: AppState) {
  if (typeof window !== "undefined") window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function getSession() {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(SESSION_KEY);
}

export function setSession(username: string) {
  if (typeof window !== "undefined") window.localStorage.setItem(SESSION_KEY, username);
}

export function clearSession() {
  if (typeof window !== "undefined") window.localStorage.removeItem(SESSION_KEY);
}

export function saveAttempt(attempt: Attempt) {
  const state = loadState();
  const existingIndex = state.attempts.findIndex(item => item.id === attempt.id);
  if (existingIndex >= 0) state.attempts[existingIndex] = attempt;
  else state.attempts.unshift(attempt);
  saveState(state);
}

export function saveQuestions(questions: Question[]) {
  const state = loadState();
  state.questions = questions.slice(0, 10).sort((a, b) => a.order - b.order);
  saveState(state);
}

export function saveReview(attemptId: string, answers: Answer[], adminComment?: string) {
  const state = loadState();
  const attempt = state.attempts.find(item => item.id === attemptId);
  if (!attempt) return;
  attempt.answers = answers;
  attempt.adminComment = adminComment;
  saveState(state);
}

export function totalPoints(attempt: Attempt) {
  return attempt.answers.reduce((sum, answer) => sum + (answer.points ?? 0), 0);
}

export function formatDate(value?: string) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("de-DE", {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  }).format(new Date(value));
}

export function formatTime(value: string) {
  return new Intl.DateTimeFormat("de-DE", { hour: "2-digit", minute: "2-digit", second: "2-digit" }).format(new Date(value));
}

export function createId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}
