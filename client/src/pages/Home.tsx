import { ArrowRight, Check, ClipboardCheck, LockKeyhole, LogOut, ShieldCheck, Sparkles, TimerReset, UserRound } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useMemo, useState } from "react";
import { clearSession, formatDate, getSession, loadState, setSession, totalPoints } from "@/lib/store";

function Brand() {
  return <Link href="/" className="brand"><span className="brand-mark">R/</span><span><strong>REFCHECK</strong><small>RULE TEST SYSTEM</small></span></Link>;
}

function Header({ signedIn, onLogout }: { signedIn: boolean; onLogout: () => void }) {
  return <header className="topbar"><Brand /><nav className="topnav"><span className="live-dot"><i /> SYSTEM ONLINE</span><Link href="/admin" className="nav-link">Admin-Zugang <ArrowRight size={14} /></Link>{signedIn && <button className="icon-button" onClick={onLogout} title="Abmelden"><LogOut size={17} /></button>}</nav></header>;
}

export default function Home() {
  const [, navigate] = useLocation();
  const [session, setSessionState] = useState(getSession());
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [state] = useState(loadState());
  const ownAttempts = useMemo(() => state.attempts.filter(attempt => attempt.participant === session), [state.attempts, session]);

  const enter = (event: React.FormEvent) => {
    event.preventDefault();
    if (!username.trim() || password.length < 4) return;
    setSession(username.trim());
    setSessionState(username.trim());
  };

  const logout = () => {
    clearSession();
    setSessionState(null);
  };

  return <div className="app-shell">
    <Header signedIn={Boolean(session)} onLogout={logout} />
    {!session ? <main className="landing-grid">
      <section className="landing-copy">
        <div className="eyebrow"><span className="eyebrow-line" /> REFEREE EDUCATION / 01</div>
        <h1>Regeln sicher<br /><em>entscheiden.</em></h1>
        <p className="hero-lede">Der digitale Regeltest für Schiedsrichter:innen. Präzise Situationen. Klare Begründungen. Eine faire Auswertung.</p>
        <div className="hero-proof"><span><ShieldCheck size={17} /> 10 offene Regelfragen</span><span><LockKeyhole size={17} /> Faire Anti-Cheat-Prüfung</span></div>
        <div className="hero-rule" />
        <div className="hero-note"><span className="note-index">01</span><span>„Gute Entscheidungen beginnen mit einer sauberen Regelkenntnis.“</span></div>
      </section>
      <section className="auth-card-wrap">
        <div className="auth-card">
          <div className="auth-card-head"><div><span className="label">TEILNEHMERBEREICH</span><h2>{mode === "login" ? "Test fortsetzen" : "Zugang erstellen"}</h2></div><div className="auth-icon"><UserRound size={19} /></div></div>
          <p className="muted">Melde dich ohne E-Mail mit deinem Namen und einem Zugangscode an.</p>
          <form onSubmit={enter} className="form-stack">
            <label>Benutzername<input value={username} onChange={event => setUsername(event.target.value)} placeholder="z. B. Lena Hoffmann" autoComplete="username" /></label>
            <label>Passwort oder Zugangscode<input value={password} onChange={event => setPassword(event.target.value)} placeholder="Mindestens 4 Zeichen" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} /></label>
            <button className="primary-button full" type="submit">{mode === "login" ? "Einloggen" : "Registrieren"}<ArrowRight size={17} /></button>
          </form>
          <div className="auth-switch">{mode === "login" ? "Noch kein Zugang?" : "Bereits registriert?"}<button onClick={() => setMode(mode === "login" ? "register" : "login")}>{mode === "login" ? "Jetzt registrieren" : "Zum Login"}</button></div>
          <div className="secure-line"><LockKeyhole size={13} /> Keine E-Mail erforderlich · Daten werden lokal gesichert</div>
        </div>
        <div className="auth-side-note"><span className="side-number">R/</span><span>DEIN FOKUS.<br />DEINE ENTSCHEIDUNG.</span></div>
      </section>
    </main> : <main className="dashboard-wrap">
      <section className="welcome-row"><div><div className="eyebrow"><span className="eyebrow-line" /> TEILNEHMER-DASHBOARD</div><h1 className="page-title">Hallo, {session.split(" ")[0]}.</h1><p className="muted">Bereit für die nächste Entscheidung?</p></div><div className="session-chip"><span className="avatar">{session.slice(0, 2).toUpperCase()}</span><span><strong>{session}</strong><small>Teilnehmer:in</small></span></div></section>
      <section className="metric-grid"><div className="metric-card"><span className="metric-icon blue"><ClipboardCheck size={18} /></span><strong>10</strong><span>offene Regelfragen</span></div><div className="metric-card"><span className="metric-icon amber"><TimerReset size={18} /></span><strong>~ 20</strong><span>Minuten Richtwert</span></div><div className="metric-card"><span className="metric-icon green"><ShieldCheck size={18} /></span><strong>0</strong><span>Verstöße bisher</span></div></section>
      <section className="dashboard-main"><div className="start-card"><div className="card-kicker"><Sparkles size={15} /> AKTUELLER REGELTEST</div><div className="start-card-content"><div><h2>Schiedsrichterwesen<br /><em>Grundlagen 01</em></h2><p className="muted">10 offene Situationen aus dem Fußball-Regelwerk. Antworte mit deiner Begründung, nicht nur mit der Entscheidung.</p></div><div className="start-action"><span>STATUS <b>{ownAttempts.some(item => item.submittedAt) ? "ABGESCHLOSSEN" : "BEREIT"}</b></span><button className="primary-button" onClick={() => navigate("/test")}>{ownAttempts.some(item => !item.submittedAt) ? "Test fortsetzen" : "Test starten"}<ArrowRight size={17} /></button></div></div><div className="start-meta"><span><Check size={14} /> Freitext-Antworten</span><span><Check size={14} /> Fortschritt wird gespeichert</span><span><Check size={14} /> Transparente Bewertung</span></div></div><aside className="side-panel"><div className="side-panel-head"><span className="label">DEINE HISTORIE</span><span className="tiny-status">{ownAttempts.length} TEST{ownAttempts.length === 1 ? "" : "S"}</span></div>{ownAttempts.length === 0 ? <p className="muted small">Noch keine Abgabe vorhanden. Starte jetzt deinen ersten Test.</p> : ownAttempts.slice(0, 3).map(item => <div className="history-row" key={item.id}><span className="history-dot" /><div><strong>{item.submittedAt ? "Grundlagen 01" : "In Bearbeitung"}</strong><small>{item.submittedAt ? formatDate(item.submittedAt) : "Noch nicht abgegeben"}</small></div><b>{item.submittedAt ? `${totalPoints(item)}/20` : "—"}</b></div>)}</aside></section>
      <section className="notice-banner"><ShieldCheck size={18} /><div><strong>Fair bleiben. Fokus behalten.</strong><span>Während des Tests wird erfasst, wenn du den Tab verlässt. Jeder Verstoß wird transparent mit Zeitstempel gespeichert.</span></div><span className="notice-code">ANTI-CHEAT / ACTIVE</span></section>
    </main>}
    <footer className="footer"><span>© 2026 REFCHECK</span><span>Built for better decisions <span className="footer-dot" /></span></footer>
  </div>;
}
