import { attemptQuestions, formatDate, formatDuration, formatTime, maxPoints, questionPoints, totalPoints, totalSeconds, type AppState, type Attempt } from "@/lib/store";

function escapeHtml(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

function answerText(answer: Attempt["answers"][number] | undefined) {
  if (!answer) return "Keine Antwort abgegeben.";
  if (answer.text.trim()) return answer.text;
  return [answer.restart, answer.card].filter(Boolean).join(" · ") || "Keine Antwort abgegeben.";
}

export function printAttempts(state: AppState, attempts: Attempt[], title: string) {
  const sections = attempts.map(attempt => `<section class="attempt"><div class="attempt-head"><div><h2>${escapeHtml(attempt.participant)}</h2><p>${attempt.testKind === "video" ? "Videotest" : "Regeltest"} · Abgegeben: ${escapeHtml(formatDate(attempt.submittedAt))} · Gesamtzeit: ${escapeHtml(formatDuration(totalSeconds(attempt)))}</p></div><strong>${totalPoints(attempt)} / ${maxPoints(attemptQuestions(state, attempt))} Punkte</strong></div><p class="status">${attempt.violations.length ? `Anti-Cheat: ${attempt.violations.length}x verlassen — ${attempt.violations.map(item => `${formatTime(item.leftAt)} (${item.durationSeconds}s)`).join(", ")}` : "Anti-Cheat: sauber, kein Tabwechsel protokolliert"}</p><table><thead><tr><th>#</th><th>Frage / Antwort</th><th>Zeit</th><th>Punkte</th><th>Kommentar</th></tr></thead><tbody>${attemptQuestions(state, attempt).map((question, index) => { const answer = attempt.answers.find(item => item.questionId === question.id); return `<tr><td>${index + 1}</td><td><b>${escapeHtml(question.prompt)}</b><br><span>${escapeHtml(answerText(answer))}</span></td><td>${formatDuration(attempt.questionSeconds[question.id] ?? 0)}</td><td>${answer?.points ?? "—"}/${questionPoints(question)}</td><td>${escapeHtml(answer?.comment || "—")}</td></tr>`; }).join("")}</tbody></table>${attempt.adminComment ? `<p class="comment"><b>Gesamtkommentar:</b> ${escapeHtml(attempt.adminComment)}</p>` : ""}</section>`).join("");
  const popup = window.open("", "_blank", "width=1100,height=850");
  if (!popup) return;
  popup.document.write(`<!doctype html><html lang="de"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>body{font-family:Arial,sans-serif;color:#20242b;margin:34px;font-size:11px}h1{font-size:24px;margin:0 0 5px}h2{font-size:17px;margin:0 0 5px}p{line-height:1.45;margin:5px 0}.meta{color:#66717f;margin-bottom:25px}.attempt{border-top:2px solid #263b5b;padding-top:17px;margin-top:27px;page-break-inside:avoid}.attempt-head{display:flex;justify-content:space-between;align-items:flex-start}.attempt-head>strong{font-size:16px;color:#263b5b}.status{background:#f1f4f7;padding:7px 9px;color:#465363}table{border-collapse:collapse;width:100%;margin-top:12px}th{background:#eef2f6;text-align:left;font-size:9px;text-transform:uppercase;letter-spacing:.04em}th,td{border:1px solid #d6dce3;padding:7px;vertical-align:top}td:first-child{width:22px}td:nth-child(3),td:nth-child(4){white-space:nowrap;width:55px}td span{color:#4c5968;line-height:1.45}.comment{border-left:3px solid #6fa8ff;padding:8px 10px;background:#f5f8fc;margin-top:12px}@media print{body{margin:16px}}</style></head><body><h1>${escapeHtml(title)}</h1><p class="meta">Export erstellt am ${escapeHtml(formatDate(new Date().toISOString()))}</p>${sections || "<p>Keine eingereichten Tests vorhanden.</p>"}</body></html>`);
  popup.document.close();
  popup.focus();
  window.setTimeout(() => popup.print(), 250);
}
