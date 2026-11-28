import { useEffect, useRef, useState } from "react";
import { audio } from "../lib/audio";

function Slider({ label, value, onChange }) {
  return (
    <label className="block">
      <span className="block mb-1 font-pixel text-[9px] uppercase tracking-widest text-gold-bright">
        {label}
      </span>
      <input
        type="range" min="0" max="1" step="0.05" value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full accent-gold"
      />
    </label>
  );
}

export function AudioControls() {
  const [s, setS] = useState(audio.getState());
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => audio.subscribe(setS), []);
  useEffect(() => {
    if (!open) return;
    const onDown = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        title="Sound settings"
        aria-label="Sound settings"
        className="font-pixel text-xs border-2 border-ink-600 bg-ink-800 text-parchment hover:bg-ink-700 w-9 h-9 grid place-items-center"
      >
        {s.muted ? "🔇" : "🔊"}
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-56 bg-ink-900 border-2 border-ink-600 shadow-pixel p-3 space-y-3 z-40">
          <button
            type="button"
            onClick={() => audio.setMuted(!s.muted)}
            className="w-full font-pixel text-[10px] uppercase tracking-widest border-2 border-ink-600 bg-ink-800 text-parchment hover:bg-ink-700 px-3 py-2"
          >
            {s.muted ? "Unmute" : "Mute all"}
          </button>
          <Slider label="Music" value={s.music} onChange={audio.setMusicVolume} />
          <Slider label="Effects" value={s.sfx} onChange={(v) => { audio.setSfxVolume(v); audio.sfx("hit"); }} />
        </div>
      )}
    </div>
  );
}
