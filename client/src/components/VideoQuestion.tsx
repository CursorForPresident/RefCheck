import { useEffect, useRef, useState } from "react";
import { Clock3, Film } from "lucide-react";
import { cardChoices, restartChoices, type Answer, type CardChoice, type Question, type RestartChoice } from "@/lib/store";
import { loadVideo } from "@/lib/media";

const ANSWER_SECONDS = 10;

export function VideoQuestion({ question, answer, active, onAnswer }: { question: Question; answer?: Answer; active: boolean; onAnswer: (patch: Partial<Answer>) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState("");
  const [phase, setPhase] = useState<"loading" | "playing" | "answering" | "locked">(answer?.timedOut || (answer?.restart && answer.card) ? "locked" : "loading");
  const [secondsLeft, setSecondsLeft] = useState(ANSWER_SECONDS);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    let url = "";
    let cancelled = false;
    setPhase(answer?.timedOut || (answer?.restart && answer.card) ? "locked" : "loading");
    setSecondsLeft(ANSWER_SECONDS);
    setMissing(false);
    void loadVideo(question.id).then(file => {
      if (cancelled) return;
      if (!file) { setMissing(true); setPhase("answering"); return; }
      url = URL.createObjectURL(file);
      setSrc(url);
      setPhase(previous => previous === "locked" ? previous : "playing");
    }).catch(() => { if (!cancelled) { setMissing(true); setPhase("answering"); } });
    return () => { cancelled = true; if (url) URL.revokeObjectURL(url); };
  }, [question.id]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !src || !active || phase !== "playing") return;
    video.currentTime = 0;
    const start = async () => {
      video.muted = false;
      try { await video.play(); }
      catch {
        video.muted = true;
        try { await video.play(); } catch { /* Der nächste Klick im Test setzt die Wiedergabe fort. */ }
      }
    };
    void start();
  }, [src, active, phase, question.id]);

  useEffect(() => {
    if (phase !== "answering" || !active) return;
    const timer = window.setInterval(() => {
      setSecondsLeft(previous => {
        if (previous <= 1) {
          window.clearInterval(timer);
          setPhase("locked");
          onAnswer({ timedOut: true });
          return 0;
        }
        return previous - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase, active, question.id]);

  const locked = phase === "locked";
  const chooseRestart = (restart: RestartChoice) => { if (!locked) onAnswer({ restart, timedOut: false }); };
  const chooseCard = (card: CardChoice) => { if (!locked) onAnswer({ card, timedOut: false }); };

  return <div className="video-stage">
    <div className="video-warning"><Film size={16} /><span>Das Video startet von selbst. Danach bleiben 10 Sekunden für Spielfortsetzung und persönliche Strafe.</span></div>
    {missing ? <p className="form-error">Für diese Sequenz ist auf diesem Gerät kein Video hinterlegt.</p> : <video ref={videoRef} className="rule-video" src={src} autoPlay playsInline preload="auto" onEnded={() => setPhase(previous => previous === "locked" ? previous : "answering")} />}
    {phase === "playing" && <p className="muted small">Sequenz läuft. Die Auswahl erscheint, sobald das Video zu Ende ist.</p>}
    {(phase === "answering" || phase === "locked") && <>
      <div className={`answer-clock ${locked ? "done" : "running"}`}>
        <div className="time-ring" aria-hidden="true"><svg viewBox="0 0 72 72"><circle className="time-track" cx="36" cy="36" r="30" /><circle className="time-arc" cx="36" cy="36" r="30" /></svg><strong>{secondsLeft}</strong></div>
        <Clock3 size={16} /><span>{locked ? "Zeit abgelaufen. Die Auswahl ist gespeichert." : "Zeit für deine Entscheidung"}</span><i style={{ width: `${(secondsLeft / ANSWER_SECONDS) * 100}%` }} />
      </div>
      <div className="choice-block"><span className="label">SPIELFORTSETZUNG</span><div className="choice-grid">{restartChoices.map(choice => <button type="button" key={choice} className={`choice-option ${answer?.restart === choice ? "selected" : ""}`} disabled={locked} onClick={() => chooseRestart(choice)}><i />{choice}</button>)}</div></div>
      <div className="choice-block"><span className="label">PERSÖNLICHE STRAFE</span><div className="choice-grid">{cardChoices.map(choice => <button type="button" key={choice} className={`choice-option ${answer?.card === choice ? "selected" : ""}`} disabled={locked} onClick={() => chooseCard(choice)}><i />{choice}</button>)}</div></div>
    </>}
  </div>;
}
