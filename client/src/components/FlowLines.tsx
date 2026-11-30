import { useEffect, useRef } from "react";

export function FlowLines() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const parent = canvas?.parentElement;
    if (!canvas || !parent) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const context = canvas.getContext("2d");
    if (!context) return;
    const pointer = { x: -9999, y: -9999 };
    let frame = 0;
    const resize = () => {
      const rect = parent.getBoundingClientRect();
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.max(1, Math.floor(rect.width * ratio));
      canvas.height = Math.max(1, Math.floor(rect.height * ratio));
    };
    const draw = (time: number) => {
      const width = canvas.width;
      const height = canvas.height;
      context.clearRect(0, 0, width, height);
      context.lineWidth = Math.max(1, window.devicePixelRatio || 1);
      for (let line = 0; line < 26; line += 1) {
        context.beginPath();
        const base = ((line + 0.5) / 26) * height;
        for (let x = 0; x <= width; x += 16) {
          const wave = Math.sin(x * 0.004 + time * 0.00045 + line * 0.55) * height * 0.035;
          let y = base + wave;
          const distance = Math.hypot(x - pointer.x, y - pointer.y);
          if (distance < 140) y += ((y - pointer.y) / Math.max(distance, 1)) * (140 - distance) * 0.35;
          if (x === 0) context.moveTo(x, y);
          else context.lineTo(x, y);
        }
        context.strokeStyle = `rgba(111, 168, 255, ${0.05 + (line % 4) * 0.035})`;
        context.stroke();
      }
      frame = window.requestAnimationFrame(draw);
    };
    const move = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const ratio = canvas.width / Math.max(rect.width, 1);
      pointer.x = (event.clientX - rect.left) * ratio;
      pointer.y = (event.clientY - rect.top) * ratio;
    };
    const leave = () => { pointer.x = -9999; pointer.y = -9999; };
    resize();
    frame = window.requestAnimationFrame(draw);
    window.addEventListener("resize", resize);
    parent.addEventListener("pointermove", move);
    parent.addEventListener("pointerleave", leave);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      parent.removeEventListener("pointermove", move);
      parent.removeEventListener("pointerleave", leave);
    };
  }, []);

  return <canvas ref={ref} className="flow-lines" aria-hidden="true" />;
}
