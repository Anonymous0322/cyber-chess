"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, Bot, Globe2, Users } from "lucide-react";
import { useChessStore } from "@/store/useChessStore";
import { i18n } from "@/utils/i18n";
import { MenuAttractMode } from "./MenuAttractMode";

export function LobbyMenu() {
  const lobbyMode = useChessStore((s) => s.lobbyMode);
  const lobbyName = useChessStore((s) => s.lobbyName);
  const gameMode = useChessStore((s) => s.gameMode);
  const clockPresetMinutes = useChessStore((s) => s.clockPresetMinutes);
  const selectedSide = useChessStore((s) => s.selectedSide);
  const setClockPreset = useChessStore((s) => s.setClockPreset);
  const setPlayerSide = useChessStore((s) => s.setPlayerSide);
  const setLobbyName = useChessStore((s) => s.setLobbyName);
  const enterLobby = useChessStore((s) => s.enterLobby);
  const startGame = useChessStore((s) => s.startGame);
  const returnToMenu = useChessStore((s) => s.returnToMenu);
  const enterSpectator = useChessStore((s) => s.enterSpectator);
  const language = useChessStore((s) => s.language);
  const t = i18n(language);
  const [roomName, setRoomName] = useState("PRIVATE ARENA");
  const [roomCreated, setRoomCreated] = useState(false);
  const [roomCode, setRoomCode] = useState("");
  const [roomVisibility, setRoomVisibility] = useState<"open" | "private">("open");
  const [joinCode, setJoinCode] = useState("");
  const [isExitConfirm, setIsExitConfirm] = useState(false);
  const [openRooms, setOpenRooms] = useState<
    { name: string; time: number; code: string }[]
  >([]);
  const activeRoomCode = useRef<string | null>(null);

  useEffect(() => {
    return useChessStore.subscribe((state, previousState) => {
      if (
        !state.winner ||
        previousState.winner ||
        state.lobbyMode !== "game" ||
        state.gameMode !== "online"
      ) {
        return;
      }

      const completedRoomCode = activeRoomCode.current;
      const completedRoomName = state.lobbyName;
      if (!completedRoomCode && !completedRoomName) return;

      activeRoomCode.current = null;
      setOpenRooms((rooms) =>
        rooms.filter((room) =>
          completedRoomCode
            ? room.code !== completedRoomCode
            : room.name !== completedRoomName
        )
      );
      setRoomCreated(false);
      setRoomCode("");
    });
  }, []);

  if (lobbyMode === "game") return null;

  if (lobbyMode === "lobby") {
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#03070b]/95 p-3 backdrop-blur-xl sm:p-6">
        <div className="cyber-panel clip-corner relative flex max-h-[calc(100dvh-24px)] w-full max-w-3xl flex-col overflow-hidden">
          <div className="flex items-center justify-between border-b border-edge/70 px-5 py-4">
            <div>
              <div className="font-mono text-[9px] tracking-[0.28em] text-neon">{t.matchLobby}</div>
              <h1 className="mt-1 font-display text-xl tracking-[0.16em] text-[#edfaff]">{lobbyName}</h1>
            </div>
            <div className="flex gap-1.5">
              <button type="button" onClick={returnToMenu} className="icon-btn h-9 w-9" aria-label="Back" title="Back">
                <ArrowLeft size={15} />
              </button>
            </div>
          </div>

          <div className={`thin-scroll grid flex-1 gap-4 overflow-y-auto p-4 ${gameMode === "online" ? "sm:grid-cols-[minmax(0,1.75fr)_260px]" : "sm:grid-cols-[1fr_260px]"}`}>
            <div className="space-y-3">
              {gameMode !== "online" && (
                <div className="rounded-lg border border-edge/70 bg-black/25 p-3">
                  <div className="neon-label mb-2">{t.chooseSide}</div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(["cyan", "crimson", "random"] as const).map((side) => (
                      <button
                        key={side}
                        type="button"
                        onClick={() => setPlayerSide(side)}
                        className={`rounded border px-2 py-2 font-mono text-[8px] uppercase ${
                          selectedSide === side
                            ? side === "crimson"
                              ? "border-crimson/50 bg-crimson/10 text-crimson"
                              : "border-neon/50 bg-neon/10 text-neon-soft"
                            : "border-edge/70 text-muted"
                        }`}
                      >
                        {side === "cyan" ? t.cyan : side === "crimson" ? t.crimson : t.random}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {gameMode !== "online" && (
                <>
                  <LobbySlot title={gameMode === "ai" ? t.cyborg : `${t.localPlayer} 1`} side="W" ready />
                  <LobbySlot title={gameMode === "ai" ? t.tacticalCore : `${t.localPlayer} 2`} side="B" ready={gameMode !== "ai"} />
                </>
              )}
              {gameMode === "online" && (
                <div className="flex h-full min-h-[360px] flex-col rounded-lg border border-edge/70 bg-black/25 p-3">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="neon-label">Open rooms</span>
                    <span className="font-mono text-[8px] text-neon-soft">{openRooms.length} ONLINE</span>
                  </div>
                  <div className="thin-scroll flex-1 space-y-2 overflow-y-auto pr-1">
                      {openRooms.length === 0 ? (
                        <div className="py-3 text-center font-mono text-[8px] text-muted">NO OPEN ROOMS</div>
                      ) : openRooms.map((room) => (
                        <div
                          key={room.code}
                          className="flex min-h-[58px] w-full items-center justify-between rounded-md border border-edge/60 bg-abyss/35 px-3 py-2.5 text-left transition hover:border-neon/40"
                        >
                          <div>
                            <div className="font-mono text-[10px] tracking-[0.12em] text-[#dff5fc]">{room.name}</div>
                            <div className="mt-1 font-mono text-[8px] text-muted">2 PLAYERS · {room.time} MIN</div>
                          </div>
                          <span className="flex items-center gap-1.5">
                            <span className="font-mono text-[8px] text-neon-soft">{room.time}M</span>
                            <button
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation();
                                activeRoomCode.current = room.code;
                                enterSpectator(room.name);
                              }}
                              className="rounded border border-crimson/30 px-2 py-1 font-mono text-[8px] text-crimson"
                            >
                              SPECTATE
                            </button>
                          </span>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>
            <div className="space-y-3">
              {gameMode === "online" && (
                <div className="space-y-3 rounded-lg border border-edge/70 bg-black/25 p-3">
                  <div className="grid grid-cols-2 gap-1.5">
                    {(["open", "private"] as const).map((visibility) => (
                      <button
                        key={visibility}
                        type="button"
                        onClick={() => setRoomVisibility(visibility)}
                        className={`rounded border px-2 py-2 font-mono text-[8px] uppercase ${
                          roomVisibility === visibility
                            ? "border-neon/50 bg-neon/10 text-neon-soft"
                            : "border-edge/70 text-muted"
                        }`}
                      >
                        {visibility}
                      </button>
                    ))}
                  </div>
                  <div>
                    <div className="neon-label mb-2">Room name</div>
                    <input
                      value={roomName}
                      onChange={(event) => setRoomName(event.target.value.slice(0, 24))}
                      disabled={roomCreated}
                      className="w-full rounded-md border border-edge/70 bg-abyss/70 px-3 py-2 font-mono text-[10px] text-[#dff5fc] outline-none focus:border-neon/50"
                    />
                  </div>
                  {roomCreated ? (
                    <div className="rounded-md border border-neon/25 bg-neon/[0.05] p-2.5 text-center">
                      <div className="font-mono text-[8px] text-muted">
                        {roomVisibility === "private" ? "PRIVATE ROOM CODE" : "PUBLIC ROOM"}
                      </div>
                      <div className="mt-1 font-mono text-[15px] tracking-[0.22em] text-neon-soft">{roomCode}</div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setLobbyName(roomName);
                        const code = Array.from({ length: 6 }, () =>
                          "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 32)]
                        ).join("");
                        activeRoomCode.current = code;
                        setRoomCode(code);
                        if (roomVisibility === "open") {
                          setOpenRooms((rooms) => [
                            { name: roomName.trim() || "PRIVATE ARENA", time: clockPresetMinutes, code },
                            ...rooms,
                          ]);
                        }
                        setRoomCreated(true);
                      }}
                      className="action-btn w-full border-neon/40 bg-neon/10 py-2 text-neon-soft"
                    >
                      CREATE ROOM
                    </button>
                  )}
                  <div>
                    <div className="neon-label mb-2">Join private</div>
                    <input
                      value={joinCode}
                      onChange={(event) => setJoinCode(event.target.value.toUpperCase().replace(/[^A-Z2-9]/g, "").slice(0, 6))}
                      placeholder="6-CHAR CODE"
                      className="w-full rounded-md border border-edge/70 bg-abyss/70 px-3 py-2 font-mono text-[9px] tracking-[0.16em] text-[#dff5fc] outline-none focus:border-neon/50"
                    />
                    <button
                      type="button"
                      disabled={joinCode.length !== 6}
                      onClick={() => setLobbyName(`PRIVATE ${joinCode}`)}
                      className="action-btn mt-2 w-full py-2"
                    >
                      JOIN
                    </button>
                  </div>
                </div>
              )}
              <div className="rounded-lg border border-edge/70 bg-black/25 p-3">
                <div className="neon-label mb-2">{t.timeControl}</div>
                <div className="grid grid-cols-3 gap-1.5">
                  {([3, 5, 10] as const).map((minutes) => (
                    <button
                      key={minutes}
                      type="button"
                      onClick={() => setClockPreset(minutes)}
                      className={`rounded border px-2 py-2 font-mono text-[9px] ${
                        clockPresetMinutes === minutes
                          ? "border-neon/50 bg-neon/10 text-neon-soft"
                          : "border-edge/70 text-muted"
                      }`}
                    >
                      {minutes} min
                    </button>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={startGame}
                disabled={gameMode === "online"}
                className="action-btn w-full border-neon/40 bg-neon/10 py-3 text-neon-soft"
              >
                {gameMode === "online" ? "START" : t.startMatch}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-[radial-gradient(circle_at_50%_45%,rgba(21,78,96,0.2),transparent_48%),rgba(3,7,11,0.3)] p-3 sm:p-6">
      <div className="relative mx-auto h-full max-w-[1600px]">
        <MenuAttractMode />
        <div className="absolute right-0 top-[30px] grid w-[250px] gap-3">
          <ModeCard icon={<Bot size={24} />} title="VS AI" detail={language === "uz" ? "Sayborgga qarshi o‘ynang" : language === "ru" ? "Сразитесь с ИИ" : "Challenge the cyborg core"} onClick={() => enterLobby("ai", "AI TRAINING ROOM")} cyan />
          <ModeCard icon={<Users size={24} />} title={language === "uz" ? "LOKAL JANG" : language === "ru" ? "ЛОКАЛЬНАЯ ИГРА" : "LOCAL DUEL"} detail={language === "uz" ? "Bir qurilmada ikki o‘yinchi" : language === "ru" ? "Два игрока на одном устройстве" : "Two players on one device"} onClick={() => enterLobby("pvp", "LOCAL DUEL")} />
          <ModeCard icon={<Globe2 size={24} />} title="ONLINE" detail={language === "uz" ? "Xonalarni va reytingni ko‘ring" : language === "ru" ? "Просмотр комнат и рейтинга" : "Browse rooms and ranked lobbies"} onClick={() => enterLobby("online", "GLOBAL ARENA")} />
        </div>
        <button
          type="button"
          onClick={() => setIsExitConfirm(true)}
          className="action-btn absolute bottom-6 right-0 w-[250px] action-btn-danger"
        >
          {language === "uz" ? "CHIQISH" : language === "ru" ? "ВЫХОД" : "EXIT"}
        </button>
        {isExitConfirm && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
            <div className="cyber-panel clip-corner w-full max-w-sm overflow-hidden">
              <div className="border-b border-edge/70 px-5 py-4 text-center">
                <div className="font-mono text-[9px] tracking-[0.28em] text-crimson">
                  {language === "uz" ? "OYINDAN CHIQISH" : language === "ru" ? "ВЫХОД ИЗ ИГРЫ" : "EXIT GAME"}
                </div>
                <h2 className="mt-2 font-display text-xl tracking-[0.12em] text-[#edfaff]">{t.exitConfirm}</h2>
              </div>
              <div className="grid grid-cols-2 gap-2 p-4">
                <button type="button" onClick={() => setIsExitConfirm(false)} className="action-btn py-3">{t.no}</button>
                <button type="button" onClick={() => window.close()} className="action-btn action-btn-danger py-3">{t.yes}</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ModeCard({ icon, title, detail, onClick, cyan = false }: { icon: ReactNode; title: string; detail: string; onClick: () => void; cyan?: boolean }) {
  return (
    <button type="button" onClick={onClick} className={`cyber-panel clip-corner group min-h-[118px] p-4 text-left transition hover:-translate-y-1 ${cyan ? "hover:border-neon/55" : "hover:border-crimson/55"}`}>
      <div className={`flex h-10 w-10 items-center justify-center rounded-lg border ${cyan ? "border-neon/35 bg-neon/10 text-neon" : "border-crimson/35 bg-crimson/10 text-crimson"}`}>{icon}</div>
      <div className="mt-3 font-display text-lg font-semibold tracking-[0.12em] text-[#edfaff]">{title}</div>
      <div className="mt-1 font-mono text-[9px] tracking-[0.08em] text-muted">{detail}</div>
    </button>
  );
}

function LobbySlot({ title, side, ready }: { title: string; side: "W" | "B"; ready: boolean }) {
  const crimson = side === "B";
  return (
    <div className={`flex items-center gap-3 rounded-lg border px-3 py-3 ${crimson ? "border-crimson/30 bg-crimson/[0.035]" : "border-neon/30 bg-neon/[0.035]"}`}>
      <div className={`flex h-10 w-10 items-center justify-center rounded-md border font-mono text-sm ${crimson ? "border-crimson/40 text-crimson" : "border-neon/40 text-neon"}`}>{side}</div>
      <div className="min-w-0 flex-1">
        <div className="font-mono text-[10px] tracking-[0.14em] text-[#dff5fc]">{title}</div>
        <div className="mt-1 font-mono text-[8px] text-muted">{ready ? "READY" : "WAITING"}</div>
      </div>
      {ready && <div className={`h-2 w-2 rounded-full ${crimson ? "bg-crimson" : "bg-neon"}`} />}
    </div>
  );
}
