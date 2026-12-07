export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      app_settings: {
        Row: {
          blocked_usernames: string[]
          chat_cooldown_seconds: number
          id: number
          obs_muted: boolean
          obs_token: string
          obs_volume: number
          room_slug: string
          streamer_preferences: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          blocked_usernames?: string[]
          chat_cooldown_seconds?: number
          id?: number
          obs_muted?: boolean
          obs_token?: string
          obs_volume?: number
          room_slug?: string
          streamer_preferences?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          blocked_usernames?: string[]
          chat_cooldown_seconds?: number
          id?: number
          obs_muted?: boolean
          obs_token?: string
          obs_volume?: number
          room_slug?: string
          streamer_preferences?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      fx_effects: {
        Row: {
          created_at: string
          created_by: string | null
          display_seconds: number
          external_url: string | null
          id: string
          media_path: string | null
          media_type: string
          position: string
          size: string
          title: string
          volume: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          display_seconds?: number
          external_url?: string | null
          id?: string
          media_path?: string | null
          media_type: string
          position?: string
          size?: string
          title: string
          volume?: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          display_seconds?: number
          external_url?: string | null
          id?: string
          media_path?: string | null
          media_type?: string
          position?: string
          size?: string
          title?: string
          volume?: number
        }
        Relationships: []
      }
      fx_events: {
        Row: {
          command: string
          created_at: string
          effect_id: string | null
          id: number
          payload: Json | null
          triggered_by: string | null
        }
        ComputedFields: never
        Insert: {
          command: string
          created_at?: string
          effect_id?: string | null
          id?: never
          payload?: Json | null
          triggered_by?: string | null
        }
        Update: {
          command?: string
          created_at?: string
          effect_id?: string | null
          id?: never
          payload?: Json | null
          triggered_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fx_events_effect_id_fkey"
            columns: ["effect_id"]
            isOneToOne: false
            referencedRelation: "fx_effects"
            referencedColumns: ["id"]
          },
        ]
      }
      fx_members: {
        Row: {
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      fx_owner: {
        Row: {
          created_at: string
          id: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: number
          user_id: string
        }
        Update: {
          created_at?: string
          id?: number
          user_id?: string
        }
        Relationships: []
      }
      fx_settings: {
        Row: {
          cooldown_ms: number
          id: number
          master_volume: number
          overlay_token: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cooldown_ms?: number
          id?: number
          master_volume?: number
          overlay_token?: string
          updated_at?: string
        }
        Update: {
          cooldown_ms?: number
          id?: number
          master_volume?: number
          overlay_token?: string
          updated_at?: string
        }
        Relationships: []
      }
      kick_bot_rate_limit: {
        Row: {
          id: boolean
          last_sent_at: string | null
        }
        ComputedFields: never
        Insert: {
          id?: boolean
          last_sent_at?: string | null
        }
        Update: {
          id?: boolean
          last_sent_at?: string | null
        }
        Relationships: []
      }
      kick_bot_seen_events: {
        Row: {
          message_id: string
          received_at: string
        }
        ComputedFields: never
        Insert: {
          message_id: string
          received_at?: string
        }
        Update: {
          message_id?: string
          received_at?: string
        }
        Relationships: []
      }
      kick_bot_tokens: {
        Row: {
          access_token: string
          expires_at: string
          kick_user_id: number | null
          kick_username: string | null
          refresh_token: string
          role: string
          scope: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          access_token: string
          expires_at: string
          kick_user_id?: number | null
          kick_username?: string | null
          refresh_token: string
          role: string
          scope?: string | null
          updated_at?: string
        }
        Update: {
          access_token?: string
          expires_at?: string
          kick_user_id?: number | null
          kick_username?: string | null
          refresh_token?: string
          role?: string
          scope?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      kick_oauth_states: {
        Row: {
          code_verifier: string
          created_at: string
          role: string
          state: string
        }
        ComputedFields: never
        Insert: {
          code_verifier: string
          created_at?: string
          role: string
          state: string
        }
        Update: {
          code_verifier?: string
          created_at?: string
          role?: string
          state?: string
        }
        Relationships: []
      }
      player_queue: {
        Row: {
          added_at: string
          approval_status: string
          author: string | null
          duration_seconds: number | null
          id: string
          is_paused: boolean | null
          playback_position: number | null
          played_at: string | null
          position: number | null
          priority: boolean
          requested_by: string
          requester_color: string | null
          room_slug: string
          source: string
          state_updated_at: string | null
          status: string
          thumbnail: string | null
          title: string | null
          track_id: string
          url: string
        }
        ComputedFields: never
        Insert: {
          added_at?: string
          approval_status?: string
          author?: string | null
          duration_seconds?: number | null
          id?: string
          is_paused?: boolean | null
          playback_position?: number | null
          played_at?: string | null
          position?: number | null
          priority?: boolean
          requested_by: string
          requester_color?: string | null
          room_slug?: string
          source?: string
          state_updated_at?: string | null
          status?: string
          thumbnail?: string | null
          title?: string | null
          track_id: string
          url: string
        }
        Update: {
          added_at?: string
          approval_status?: string
          author?: string | null
          duration_seconds?: number | null
          id?: string
          is_paused?: boolean | null
          playback_position?: number | null
          played_at?: string | null
          position?: number | null
          priority?: boolean
          requested_by?: string
          requester_color?: string | null
          room_slug?: string
          source?: string
          state_updated_at?: string | null
          status?: string
          thumbnail?: string | null
          title?: string | null
          track_id?: string
          url?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          display_name: string | null
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          id: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      queue_votes: {
        Row: {
          created_at: string
          item_id: string
          voter_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          item_id: string
          voter_id: string
        }
        Update: {
          created_at?: string
          item_id?: string
          voter_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "queue_votes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "player_queue"
            referencedColumns: ["id"]
          },
        ]
      }
      streamer_rooms: {
        Row: {
          created_at: string
          created_by: string | null
          slug: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          slug: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          slug?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      advance_player_queue: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      create_streamer_room: { Args: { p_slug: string }; Returns: string }
      fx_claim_owner: { Args: Record<PropertyKey, never>; Returns: boolean }
      fx_command: { Args: { p_command: string }; Returns: number }
      fx_fire: { Args: { p_effect_id: string }; Returns: number }
      fx_is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      fx_is_allowed: { Args: Record<PropertyKey, never>; Returns: boolean }
      fx_overlay_poll: {
        Args: { p_after?: number; p_key: string }
        Returns: Json
      }
      fx_rotate_token: { Args: Record<PropertyKey, never>; Returns: string }
      fx_set_member: {
        Args: { p_email: string; p_enabled: boolean }
        Returns: string
      }
      get_obs_player_state: { Args: { p_token: string }; Returns: Json }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      play_previous_queue_item: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      play_queue_item: { Args: { p_id: string }; Returns: boolean }
      room_next_item: { Args: { p_room_slug: string }; Returns: string }
      room_play_item: {
        Args: { p_id: string; p_room_slug: string }
        Returns: boolean
      }
      room_previous_item: { Args: { p_room_slug: string }; Returns: string }
    }
    Enums: {
      app_role: "admin" | "user"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user"],
    },
  },
} as const
