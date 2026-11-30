import { Download, FileText } from "lucide-react";
import { loadFile } from "@/lib/media";
import type { RoomFile } from "@/lib/store";

export function formatBytes(size: number) {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${Math.ceil(size / 1024)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

export async function downloadStoredFile(id: string, name: string) {
  const blob = await loadFile(id);
  if (!blob) return;
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

export function RoomFiles({ files }: { files: RoomFile[] }) {
  if (!files.length) return null;
  return <section className="room-files"><div className="side-panel-head"><span className="label"><FileText size={13} /> UNTERLAGEN DIESES RAUMS</span><span className="tiny-status">{files.length}</span></div>{files.map(file => <button className="file-row" key={file.id} onClick={() => void downloadStoredFile(file.id, file.name)}><FileText size={16} /><span><strong>{file.name}</strong><small>{formatBytes(file.size)}</small></span><Download size={15} /></button>)}</section>;
}
