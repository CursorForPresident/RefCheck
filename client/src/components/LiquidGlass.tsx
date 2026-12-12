import { useId, type ReactNode } from "react";

export function LiquidGlass({ children, className = "" }: { children: ReactNode; className?: string }) {
  const raw = useId().replace(/:/g, "");
  const filterId = `liquid-${raw}`;
  return (
    <div className={`liquid-glass ${className}`}>
      <svg className="liquid-glass-defs" aria-hidden="true">
        <filter id={filterId} x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.012 0.018" numOctaves="2" seed="3" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="18" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      <div className="liquid-glass-sheen" style={{ backdropFilter: `blur(18px) saturate(1.7) url(#${filterId})` }} />
      <div className="liquid-glass-body">{children}</div>
    </div>
  );
}
