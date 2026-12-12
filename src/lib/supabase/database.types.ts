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
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
