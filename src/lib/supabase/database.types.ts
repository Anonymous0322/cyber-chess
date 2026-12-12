export type PlayerProfile = {
  id: string;
  nickname: string;
  birth_date: string | null;
  avatar_url: string | null;
  rating: number;
  games_played: number;
  wins: number;
  draws: number;
  losses: number;
  created_at: string;
  updated_at: string;
};

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: PlayerProfile;
        Insert: {
          id: string;
          nickname?: string;
          birth_date?: string | null;
          avatar_url?: string | null;
          rating?: number;
          games_played?: number;
          wins?: number;
          draws?: number;
          losses?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: Pick<
          Partial<PlayerProfile>,
          "nickname" | "birth_date" | "avatar_url"
        >;
        Relationships: [];
      };
      game_rooms: {
        Row: {
          code: string;
          name: string;
          visibility: "open" | "private";
          time_control: 3 | 5 | 10;
          host_id: string;
          guest_id: string | null;
          white_id: string | null;
          black_id: string | null;
          status: "waiting" | "playing" | "finished";
          fen: string;
          winner: "w" | "b" | "draw" | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          code: string;
          name: string;
          visibility?: "open" | "private";
          time_control?: 3 | 5 | 10;
          host_id: string;
          guest_id?: string | null;
          white_id?: string | null;
          black_id?: string | null;
          status?: "waiting" | "playing" | "finished";
          fen?: string;
          winner?: "w" | "b" | "draw" | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<{
          name: string;
          visibility: "open" | "private";
          time_control: 3 | 5 | 10;
          guest_id: string | null;
          white_id: string | null;
          black_id: string | null;
          status: "waiting" | "playing" | "finished";
          fen: string;
          winner: "w" | "b" | "draw" | null;
          updated_at: string;
        }>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      create_game_room: {
        Args: {
          room_name: string;
          room_visibility: "open" | "private";
          room_time_control: 3 | 5 | 10;
        };
        Returns: Database["public"]["Tables"]["game_rooms"]["Row"];
      };
      join_game_room: {
        Args: { room_code: string };
        Returns: Database["public"]["Tables"]["game_rooms"]["Row"];
      };
      start_game_room: {
        Args: { room_code: string };
        Returns: Database["public"]["Tables"]["game_rooms"]["Row"];
      };
      finish_game_room: {
        Args: { room_code: string; next_fen: string; next_winner: "w" | "b" | "draw" | null };
        Returns: Database["public"]["Tables"]["game_rooms"]["Row"];
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
