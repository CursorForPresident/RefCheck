import { FileText, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { StayCalendar } from "@/components/StayCalendar";
import { downloadStoredFile, formatBytes } from "@/components/RoomFiles";
import { deleteFile, saveFile } from "@/lib/media";
import { acceptUpload, renameKeepingExtension } from "@/lib/safeFile";
import { createId, generateAccessCode, type Account, type Room, type StaffAdmin } from "@/lib/store";

export function RoomDesk({ rooms, draft, onDraft, onSelect, onCreate, onSave, onDelete, onOpenQuestions, admins, accounts, onAddAdmin, onPatchAdmin, onRemoveAdmin }: { rooms: Room[]; draft: Room; onDraft: (room: Room) => void; onSelect: (id: string) => void; onCreate: (name: string) => void; onSave: (room: Room) => void; onDelete: (id: string) => void; onOpenQuestions: (id: string) => void; admins: StaffAdmin[]; accounts: Account[]; onAddAdmin: (name: string) => void; onPatchAdmin: (id: string, patch: Partial<StaffAdmin>) => void; onRemoveAdmin: (id: string) => void }) {
  const [name, setName] = useState("");
  const [staffName, setStaffName] = useState("");
  const [staffError, setStaffError] = useState("");
  const [fileError, setFileError] = useState("");
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [visiblePassword, setVisiblePassword] = useState<string | null>(null);
  const [newsTitle, setNewsTitle] = useState("");
  const [newsBody, setNewsBody] = useState("");
  const choices = accounts.filter(account => !admins.some(admin => admin.name.toLowerCase() === account.name.toLowerCase()));

  const addFiles = async (list: File[]) => {
    const next = [...draft.files];
    const errors: string[] = [];
    for (const file of list.slice(0, 20)) {
      const reason = await acceptUpload(file);
      if (reason) { errors.push(`${file.name}: ${reason}`); continue; }
      const id = createId("file");
      await saveFile(id, file);
      next.push({ id, name: file.name.split(/[/\\]/).pop() ?? file.name, size: file.size, addedAt: new Date().toISOString() });
    }
    setFileError(errors.join(" "));
    if (next.length === draft.files.length) return;
    const nextRoom = { ...draft, files: next };
    onDraft(nextRoom);
    onSave(nextRoom);
  };

  const renameFile = (id: string, nextBase: string) => {
    const current = draft.files.find(file => file.id === id);
    if (!current) return;
    const name = renameKeepingExtension(current.name, nextBase);
    if (!name) return;
    const nextRoom = { ...draft, files: draft.files.map(file => file.id === id ? { ...file, name } : file) };
    onDraft(nextRoom);
    onSave(nextRoom);
  };

  const removeFile = async (id: string) => {
    await deleteFile(id);
    const nextRoom = { ...draft, files: draft.files.filter(file => file.id !== id) };
    onDraft(nextRoom);
    onSave(nextRoom);
  };

  const publishNews = (event: React.FormEvent) => {
    event.preventDefault();
    if (newsTitle.trim().length < 2 || newsBody.trim().length < 2) return;
    const nextRoom = { ...draft, news: [{ id: createId("news"), title: newsTitle.trim(), body: newsBody.trim(), createdAt: new Date().toISOString() }, ...(draft.news ?? [])] };
    onDraft(nextRoom);
    onSave(nextRoom);
    setNewsTitle("");
    setNewsBody("");
  };

  const removeNews = (id: string) => {
    const nextRoom = { ...draft, news: (draft.news ?? []).filter(item => item.id !== id) };
    onDraft(nextRoom);
    onSave(nextRoom);
  };

  const addAdmin = (event: React.FormEvent) => {
    event.preventDefault();
    if (!staffName) return setStaffError("Bitte einen vorhandenen Teilnehmernamen auswählen.");
    onAddAdmin(staffName);
    setStaffName("");
    setStaffError("");
  };

  return <div className="room-desk">
    <section className="question-manager"><div className="manager-toolbar"><div><h2>Admin-Räume</h2><p className="muted">Jeder Raum hat eigene Tests, eigene Daten und eigene Dateien. Teilnehmer sehen nur den Raum, dessen Code sie eingeben.</p></div></div><form className="room-create" onSubmit={event => { event.preventDefault(); onCreate(name); setName(""); }}><input value={name} onChange={event => setName(event.target.value)} placeholder="Name des neuen Raums" /><button className="primary-button" type="submit"><Plus size={16} /> Raum erstellen</button></form><div className="room-list">{rooms.map(room => <article className={`room-card ${room.id === draft.id ? "selected" : ""}`} key={room.id}><button className="room-pick" onClick={() => onSelect(room.id)}><strong>{room.name}</strong><span>{room.accessCode}</span></button><button className="secondary-button" onClick={() => onOpenQuestions(room.id)}>Tests</button>{pendingDelete === room.id ? <button className="danger-button" type="button" onClick={() => { onDelete(room.id); setPendingDelete(null); }}>Wirklich löschen</button> : <button className="danger-button" type="button" onClick={() => setPendingDelete(room.id)}><Trash2 size={14} /> Löschen</button>}</article>)}</div></section>
    <section className="settings-grid"><div className="settings-card"><div className="settings-card-head"><div><span className="label">RAUM</span><h2>Name und Hinweis</h2><p className="muted">Der Hinweis erscheint für die Teilnehmer dieses Raums.</p></div></div><label>Name<input value={draft.name} onChange={event => onDraft({ ...draft, name: event.target.value })} /></label><label>Hinweis<textarea value={draft.note} onChange={event => onDraft({ ...draft, note: event.target.value })} placeholder="Zum Beispiel: Gruppe A, nur Regeltest" /></label><label>Zugangscode<input value={draft.accessCode} onChange={event => onDraft({ ...draft, accessCode: event.target.value.toUpperCase() })} spellCheck={false} /></label><button className="secondary-button" type="button" onClick={() => onDraft({ ...draft, accessCode: generateAccessCode() })}>Code neu erzeugen</button></div>
      <div className="settings-card"><div className="settings-card-head"><div><span className="label">DATEIEN</span><h2>Unterlagen für die Teilnehmer</h2><p className="muted">Nur Dokumente und Bilder bis 15 MB. Der Inhalt muss zur Endung passen, Programme werden abgelehnt.</p></div></div><label className="secondary-button file-button"><FileText size={15} /> Dateien hochladen<input type="file" multiple accept=".pdf,.png,.jpg,.jpeg,.webp,.gif,.txt,.csv,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.odt,.ods,.odp" onChange={event => { void addFiles(Array.from(event.target.files ?? [])); event.target.value = ""; }} /></label>{fileError && <p className="form-error">{fileError}</p>}<div className="file-list">{draft.files.map(file => <div className="file-row" key={file.id}><button type="button" onClick={() => void downloadStoredFile(file.id, file.name)}><strong>{file.name}</strong><small>{formatBytes(file.size)}</small></button><input aria-label={`Name von ${file.name}`} defaultValue={file.name.replace(/\.[^.]+$/, "")} onBlur={event => renameFile(file.id, event.target.value)} /><button className="danger-button" type="button" onClick={() => void removeFile(file.id)} aria-label="Datei entfernen"><Trash2 size={14} /></button></div>)}{draft.files.length === 0 && <p className="muted">Noch keine Datei in diesem Raum.</p>}</div></div>
      <div className="settings-card"><div className="settings-card-head"><div><span className="label">ZEITRAUM DIESES RAUMS</span><h2>Wann ist der Test offen?</h2></div></div><StayCalendar mode="range" start={draft.availableFrom} end={draft.availableUntil} onStart={value => onDraft({ ...draft, availableFrom: value })} onEnd={value => onDraft({ ...draft, availableUntil: value })} onRange={(availableFrom, availableUntil) => onDraft({ ...draft, availableFrom, availableUntil })} /></div>
      <div className="settings-card"><div className="settings-card-head"><div><span className="label">ERGEBNISFREIGABE</span><h2>Termin nur für diesen Raum</h2></div></div><StayCalendar mode="day" start={draft.resultsVisibleAt} onStart={value => onDraft({ ...draft, resultsVisibleAt: value })} /><label>Mindestpunktzahl<input type="number" min="0" value={draft.passMark} onChange={event => onDraft({ ...draft, passMark: Number(event.target.value) })} /></label></div>
      <div className="settings-actions"><span className="muted small">Löschen steht direkt an jedem Raum in der Liste. Der letzte Raum wird durch einen leeren ersetzt.</span><button className="primary-button" type="button" onClick={() => onSave(draft)}>Raum speichern</button></div></section>
    <section className="question-manager"><div className="manager-toolbar"><div><h2>Neuigkeiten</h2><p className="muted">Diese Meldungen sehen die Teilnehmer in diesem Raum.</p></div></div><form className="room-create" onSubmit={publishNews}><input value={newsTitle} onChange={event => setNewsTitle(event.target.value)} placeholder="Überschrift" /><textarea value={newsBody} onChange={event => setNewsBody(event.target.value)} placeholder="Kurze Meldung" /><button className="primary-button" type="submit"><Plus size={16} /> Veröffentlichen</button></form><div className="room-list">{(draft.news ?? []).map(item => <article className="room-card" key={item.id}><div><strong>{item.title}</strong><span>{item.body}</span></div><button className="danger-button" type="button" onClick={() => removeNews(item.id)} aria-label="Meldung entfernen"><Trash2 size={14} /></button></article>)}{(draft.news ?? []).length === 0 && <p className="muted">Noch keine Neuigkeit in diesem Raum.</p>}</div></section>
    <section className="question-manager"><div className="manager-toolbar"><div><h2>Weitere Admins</h2><p className="muted">Wähle eine Person, die sich schon als Teilnehmer registriert hat. Sie öffnet den Adminbereich mit ihrem bestehenden Passwort.</p></div></div><form className="room-create" onSubmit={addAdmin}><select value={staffName} onChange={event => setStaffName(event.target.value)} aria-label="Teilnehmer als Admin"><option value="">Namen auswählen</option>{choices.map(account => <option key={account.name} value={account.name}>{account.name}</option>)}</select><button className="primary-button" type="submit"><Plus size={16} /> Admin anlegen</button></form>{accounts.length === 0 ? <p className="muted small">Es ist noch niemand registriert. Die Person muss sich einmal als Teilnehmer anmelden.</p> : choices.length === 0 ? <p className="muted small">Alle registrierten Personen sind bereits Admins.</p> : null}{staffError && <p className="form-error">{staffError}</p>}<div className="room-list">{admins.map(admin => <article className="room-card" key={admin.id}><div><strong>{admin.name}</strong><span>{admin.enabled ? "Zugang an" : "Zugang aus"}</span><span className="secret-line">{visiblePassword === admin.id ? admin.password : "••••••••"}</span></div><button className="secondary-button" type="button" onClick={() => setVisiblePassword(current => current === admin.id ? null : admin.id)}>{visiblePassword === admin.id ? "Verbergen" : "Passwort"}</button><button className="secondary-button" type="button" onClick={() => onPatchAdmin(admin.id, { enabled: !admin.enabled })}>{admin.enabled ? "Ausschalten" : "Anmachen"}</button><button className="danger-button" type="button" onClick={() => onRemoveAdmin(admin.id)} aria-label="Admin entfernen"><Trash2 size={14} /></button></article>)}{admins.length === 0 && <p className="muted">Neben dem Hauptzugang ist noch niemand eingetragen.</p>}</div></section>
  </div>;
}
