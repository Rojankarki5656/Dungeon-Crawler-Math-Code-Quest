import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiGet, apiPost, apiError } from "../lib/api";
import { PixelPanel } from "../components/ui/PixelPanel";
import { PixelButton } from "../components/ui/PixelButton";

export default function DungeonSelect() {
  const navigate = useNavigate();
  const [dungeons, setDungeons] = useState([]);
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(null); // `${dungeonId}:${mode}` while creating
  const [setupId, setSetupId] = useState(null); // dungeon whose "Play Online" setup is open
  const [maxPlayers, setMaxPlayers] = useState(4);

  useEffect(() => {
    (async () => {
      try { setDungeons(await apiGet("/dungeons")); }
      catch (e) { setErr(apiError(e)); }
    })();
  }, []);

  const enter = async (d, mode) => {
    setErr(null);
    setBusy(`${d._id}:${mode}`);
    try {
      const room = await apiPost("/game/rooms", {
        dungeonId: d._id,
        soloMode: mode === "solo",
        ...(mode === "solo" ? {} : { maxPlayers }),
      });
      navigate(`/room/${room.code}`);
    } catch (e) {
      setErr(apiError(e));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-pixel text-xl text-gold-bright">Choose a Dungeon</h1>
        <p className="font-mono text-sm text-parchment/60 mt-1">
          Solo for a private run (progress saves when you leave). Play Online to open a lobby, invite friends, and set the player limit.
        </p>
      </div>
      {err && <div className="font-mono text-sm text-blood-bright">⚠ {err}</div>}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {dungeons.map((d) => {
          const locked = !d.unlocked;
          return (
            <PixelPanel key={d._id} className="flex flex-col">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <div className="font-pixel text-xs text-gold-bright">{d.name}</div>
                  <div className="font-mono text-xs text-parchment/60 mt-1">
                    Difficulty {d.difficulty} · Lv {d.levelRequirement}+
                  </div>
                </div>
                <div className="text-xl">{locked ? "🔒" : "⚔"}</div>
              </div>
              <p className="font-mono text-sm text-parchment/70 mb-4 flex-1">{d.description}</p>

              {locked ? (
                <PixelButton variant="ghost" disabled className="w-full">
                  Requires Lv {d.levelRequirement}
                </PixelButton>
              ) : (
                <div className="space-y-2">
                  <PixelButton
                    className="w-full"
                    disabled={busy !== null}
                    onClick={() => enter(d, "solo")}
                  >
                    {busy === `${d._id}:solo` ? "Entering…" : "Play Solo"}
                  </PixelButton>
                  {setupId === d._id ? (
                    <div className="border-2 border-ink-600 bg-ink-800 p-3 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-pixel text-[10px] uppercase tracking-widest text-gold-bright">
                          Max Players
                        </span>
                        <div className="flex items-center gap-2">
                          <PixelButton
                            type="button" variant="secondary" size="sm"
                            disabled={maxPlayers <= 2}
                            onClick={() => setMaxPlayers((n) => Math.max(2, n - 1))}
                          >−</PixelButton>
                          <span className="font-pixel text-sm text-parchment w-6 text-center">{maxPlayers}</span>
                          <PixelButton
                            type="button" variant="secondary" size="sm"
                            disabled={maxPlayers >= 8}
                            onClick={() => setMaxPlayers((n) => Math.min(8, n + 1))}
                          >+</PixelButton>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <PixelButton
                          variant="ghost" size="sm" className="flex-1"
                          disabled={busy !== null}
                          onClick={() => setSetupId(null)}
                        >
                          Cancel
                        </PixelButton>
                        <PixelButton
                          size="sm" className="flex-1"
                          disabled={busy !== null}
                          onClick={() => enter(d, "multiplayer")}
                        >
                          {busy === `${d._id}:multiplayer` ? "Creating…" : "Create Lobby"}
                        </PixelButton>
                      </div>
                    </div>
                  ) : (
                    <PixelButton
                      variant="secondary"
                      size="sm"
                      className="w-full"
                      disabled={busy !== null}
                      onClick={() => setSetupId(d._id)}
                    >
                      Play Online
                    </PixelButton>
                  )}
                </div>
              )}
            </PixelPanel>
          );
        })}
      </div>
    </div>
  );
}