import { useState } from "react";
import { apiPatch, apiPost, apiError } from "../lib/api";
import { PixelPanel } from "../components/ui/PixelPanel";
import { PixelButton } from "../components/ui/PixelButton";

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 8;

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback for non-secure contexts (e.g. LAN IP over http)
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch { /* ignore */ }
    document.body.removeChild(ta);
    return ok;
  }
}

function CopyRow({ label, value, mono }) {
  const [copied, setCopied] = useState(false);
  const onCopy = async () => {
    if (await copyText(value)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  };
  return (
    <div>
      <span className="block mb-2 font-pixel text-[10px] uppercase tracking-widest text-gold-bright">
        {label}
      </span>
      <div className="flex gap-2">
        <input
          readOnly
          value={value}
          onFocus={(e) => e.target.select()}
          className={[
            "flex-1 min-w-0 bg-ink-950 border-2 border-ink-600 px-3 py-2 text-parchment outline-none",
            mono ? "font-pixel text-lg tracking-[0.3em] text-center" : "font-mono text-sm",
          ].join(" ")}
        />
        <PixelButton type="button" variant="secondary" size="sm" onClick={onCopy}>
          {copied ? "Copied!" : "Copy"}
        </PixelButton>
      </div>
    </div>
  );
}

export function RoomLobby({
  room, user, onLeave, onStarted, onRoomChange, setError, error,
  chat, chatInput, setChatInput, sendChat, chatEndRef,
}) {
  const [busy, setBusy] = useState(false);

  const ownerId = String(room.owner?._id ?? room.owner);
  const isHost = ownerId === String(user._id);
  const maxPlayers = room.maxPlayers || 4;
  const players = room.players || [];
  const slots = Array.from({ length: maxPlayers }, (_, i) => players[i] || null);
  const shareLink = `${window.location.origin}/room/${room.code}`;

  const changeMax = async (next) => {
    if (next < Math.max(MIN_PLAYERS, players.length) || next > MAX_PLAYERS) return;
    setError(null);
    try {
      await apiPatch(`/game/rooms/${room.code}/settings`, { maxPlayers: next });
      onRoomChange({ maxPlayers: next });
    } catch (e) { setError(apiError(e)); }
  };

  const togglePrivate = async () => {
    setError(null);
    try {
      await apiPatch(`/game/rooms/${room.code}/settings`, { isPrivate: !room.isPrivate });
      onRoomChange({ isPrivate: !room.isPrivate });
    } catch (e) { setError(apiError(e)); }
  };

  const start = async () => {
    setBusy(true);
    setError(null);
    try {
      await apiPost(`/game/rooms/${room.code}/start`);
      onStarted();
    } catch (e) {
      setError(apiError(e));
    } finally { setBusy(false); }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <span className="font-pixel text-[10px] text-parchment/60 uppercase tracking-widest">
            Party Lobby
          </span>
          <div className="font-pixel text-xl text-gold-bright">{room.dungeon?.name || "Dungeon"}</div>
          <div className="font-mono text-sm text-parchment/60">
            {players.length}/{maxPlayers} adventurers · waiting for the host to start
          </div>
        </div>
        <PixelButton variant="secondary" onClick={onLeave}>Leave</PixelButton>
      </div>

      {error && <div className="font-mono text-sm text-blood-bright">⚠ {error}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          <PixelPanel title="Invite Friends">
            <div className="space-y-4">
              <CopyRow label="Room Code" value={room.code} mono />
              <CopyRow label="Share Link" value={shareLink} />
              <p className="font-mono text-xs text-parchment/50">
                Friends open the link (or enter the code in the Lobby) and land right here.
              </p>
            </div>
          </PixelPanel>

          <PixelPanel title={`Party (${players.length}/${maxPlayers})`}>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {slots.map((p, i) => {
                if (!p) {
                  return (
                    <li key={`empty-${i}`} className="border-2 border-dashed border-ink-700 p-3 font-mono text-sm text-parchment/30">
                      Waiting for player…
                    </li>
                  );
                }
                const pid = String(p.user?._id ?? p.user);
                return (
                  <li key={pid} className="border-2 border-ink-600 bg-ink-800 p-3 flex items-center gap-3">
                    <div className="w-8 h-8 bg-ink-900 border-2 border-ink-600 grid place-items-center font-pixel text-[10px] text-gold-bright">
                      {p.user?.username?.[0]?.toUpperCase() || "?"}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-mono text-sm text-parchment truncate">
                        {p.user?.username || "Adventurer"}
                        {pid === String(user._id) && <span className="text-gold-bright text-xs"> (you)</span>}
                      </div>
                      <div className="font-mono text-xs text-parchment/50">Lv {p.level}</div>
                    </div>
                    {pid === ownerId && (
                      <span className="font-pixel text-[9px] uppercase tracking-widest bg-gold/20 border border-gold text-gold-bright px-2 py-0.5">
                        Host
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </PixelPanel>
        </div>

        <div className="space-y-4">
          <PixelPanel title="Settings">
            <div className="space-y-4">
              <div>
                <span className="block mb-2 font-pixel text-[10px] uppercase tracking-widest text-gold-bright">
                  Max Players
                </span>
                {isHost ? (
                  <div className="flex items-center gap-3">
                    <PixelButton
                      type="button" variant="secondary" size="sm"
                      disabled={maxPlayers <= Math.max(MIN_PLAYERS, players.length)}
                      onClick={() => changeMax(maxPlayers - 1)}
                    >−</PixelButton>
                    <span className="font-pixel text-lg text-parchment w-8 text-center">{maxPlayers}</span>
                    <PixelButton
                      type="button" variant="secondary" size="sm"
                      disabled={maxPlayers >= MAX_PLAYERS}
                      onClick={() => changeMax(maxPlayers + 1)}
                    >+</PixelButton>
                  </div>
                ) : (
                  <div className="font-pixel text-lg text-parchment">{maxPlayers}</div>
                )}
              </div>

              <div>
                <span className="block mb-2 font-pixel text-[10px] uppercase tracking-widest text-gold-bright">
                  Visibility
                </span>
                {isHost ? (
                  <PixelButton type="button" variant="secondary" size="sm" onClick={togglePrivate}>
                    {room.isPrivate ? "Private (link/code only)" : "Public (listed in Lobby)"}
                  </PixelButton>
                ) : (
                  <div className="font-mono text-sm text-parchment/70">
                    {room.isPrivate ? "Private" : "Public"}
                  </div>
                )}
              </div>

              {isHost ? (
                <PixelButton className="w-full" disabled={busy} onClick={start}>
                  {busy ? "Starting…" : "Play Online"}
                </PixelButton>
              ) : (
                <p className="font-mono text-sm text-parchment/60 text-center py-2">
                  Waiting for the host to start the game…
                </p>
              )}
            </div>
          </PixelPanel>

          <PixelPanel title="Chat" className="flex flex-col h-[280px]">
            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {chat.length === 0 && (
                <p className="font-mono text-xs text-parchment/40 text-center py-4">No messages yet.</p>
              )}
              {chat.map((m, i) => (
                <div key={i} className="font-mono text-sm leading-snug">
                  {m.system ? (
                    <span className="text-gold-bright text-xs">◆ {m.message}</span>
                  ) : (
                    <>
                      <span className="text-gold-bright">{m.username}:</span>{" "}
                      <span className="text-parchment/90">{m.message}</span>
                    </>
                  )}
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>
            <form onSubmit={sendChat} className="mt-3 flex gap-2">
              <input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Say something…"
                maxLength={300}
                className="flex-1 bg-ink-950 border-2 border-ink-600 focus:border-gold px-2 py-1.5 font-mono text-sm text-parchment outline-none"
              />
              <PixelButton type="submit" size="sm">→</PixelButton>
            </form>
          </PixelPanel>
        </div>
      </div>
    </div>
  );
}
