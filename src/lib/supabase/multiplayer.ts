import type { RealtimeChannel } from "@supabase/supabase-js";
import { getSupabaseBrowserClient } from "./client";

type RoomState = {
  code: string;
  name: string;
  host_id: string;
  guest_id: string | null;
  white_id: string | null;
  black_id: string | null;
  status: "waiting" | "playing" | "finished";
  fen: string;
  winner: "w" | "b" | "draw" | null;
  time_control: 3 | 5 | 10;
};

let roomChannel: RealtimeChannel | null = null;
let activeRoomCode: string | null = null;

export function subscribeToGameRoom(
  code: string,
  onRoom: (room: RoomState) => void,
  onGameState: (fen: string, winner: "w" | "b" | "draw" | null) => void
) {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return () => {};

  void leaveGameRoom();
  activeRoomCode = code;
  roomChannel = supabase
    .channel(`game-room:${code}`)
    .on("broadcast", { event: "game_state" }, ({ payload }) => {
      const next = payload as { fen?: string; winner?: "w" | "b" | "draw" | null };
      if (typeof next.fen === "string") onGameState(next.fen, next.winner ?? null);
    })
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "game_rooms", filter: `code=eq.${code}` },
      ({ new: next }) => onRoom(next as RoomState)
    )
    .subscribe();

  void supabase
    .from("game_rooms")
    .select("code,name,host_id,guest_id,white_id,black_id,status,fen,winner,time_control")
    .eq("code", code)
    .maybeSingle()
    .then(({ data }) => {
      if (data) onRoom(data as RoomState);
    });

  return () => {
    void leaveGameRoom(code);
  };
}

export async function leaveGameRoom(code?: string) {
  const supabase = getSupabaseBrowserClient();
  if (roomChannel && (!code || code === activeRoomCode)) {
    await supabase?.removeChannel(roomChannel);
    roomChannel = null;
    activeRoomCode = null;
  }
}

export function publishGameState(
  code: string,
  fen: string,
  winner: "w" | "b" | "draw" | null
) {
  if (!activeRoomCode || activeRoomCode !== code) return;
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return;

  void roomChannel?.send({
    type: "broadcast",
    event: "game_state",
    payload: { fen, winner },
  });

  if (winner) {
    void supabase.rpc("finish_game_room", {
      room_code: code,
      next_fen: fen,
      next_winner: winner,
    });
  } else {
    void supabase
      .from("game_rooms")
      .update({ fen, updated_at: new Date().toISOString() })
      .eq("code", code);
  }
}
