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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      app_access: {
        Row: {
          user_id: string
        }
        ComputedFields: never
        Insert: {
          user_id: string
        }
        Update: {
          user_id?: string
        }
        Relationships: []
      }
      ausencias: {
        Row: {
          colaborador_id: string
          data: string
          id: string
          motivo: string
        }
        ComputedFields: never
        Insert: {
          colaborador_id: string
          data: string
          id?: string
          motivo?: string
        }
        Update: {
          colaborador_id?: string
          data?: string
          id?: string
          motivo?: string
        }
        Relationships: [
          {
            foreignKeyName: "ausencias_colaborador_id_fkey"
            columns: ["colaborador_id"]
            isOneToOne: false
            referencedRelation: "colaboradores"
            referencedColumns: ["id"]
          },
        ]
      }
      colaboradores: {
        Row: {
          admissao: string | null
          cargo: string
          codigo: string
          id: string
          nome: string
          regiao: string
          situacao: string
          tipo_motorista: string
        }
        ComputedFields: never
        Insert: {
          admissao?: string | null
          cargo: string
          codigo: string
          id?: string
          nome: string
          regiao: string
          situacao?: string
          tipo_motorista?: string
        }
        Update: {
          admissao?: string | null
          cargo?: string
          codigo?: string
          id?: string
          nome?: string
          regiao?: string
          situacao?: string
          tipo_motorista?: string
        }
        Relationships: [
          {
            foreignKeyName: "colaboradores_regiao_fkey"
            columns: ["regiao"]
            isOneToOne: false
            referencedRelation: "regioes"
            referencedColumns: ["id"]
          },
        ]
      }
      correspondencias: {
        Row: {
          cargo: string
          codigo: string
          colaborador_id: string | null
          id: string
          nome: string
          nome_curto: string
        }
        ComputedFields: never
        Insert: {
          cargo: string
          codigo: string
          colaborador_id?: string | null
          id?: string
          nome: string
          nome_curto?: string
        }
        Update: {
          cargo?: string
          codigo?: string
          colaborador_id?: string | null
          id?: string
          nome?: string
          nome_curto?: string
        }
        Relationships: [
          {
            foreignKeyName: "correspondencias_colaborador_id_fkey"
            columns: ["colaborador_id"]
            isOneToOne: false
            referencedRelation: "colaboradores"
            referencedColumns: ["id"]
          },
        ]
      }
      escala_fixa: {
        Row: {
          equipe: NonNullable<Json>
          frota: string
          frota_id: string | null
          id: string
          mes: string
          saida: string
        }
        ComputedFields: never
        Insert: {
          equipe?: NonNullable<Json>
          frota: string
          frota_id?: string | null
          id?: string
          mes: string
          saida?: string
        }
        Update: {
          equipe?: NonNullable<Json>
          frota?: string
          frota_id?: string | null
          id?: string
          mes?: string
          saida?: string
        }
        Relationships: [
          {
            foreignKeyName: "escala_fixa_frota_id_fkey"
            columns: ["frota_id"]
            isOneToOne: false
            referencedRelation: "frotas"
            referencedColumns: ["id"]
          },
        ]
      }
      escala_linhas: {
        Row: {
          equipe: NonNullable<Json>
          escala_id: string
          frota: string
          frota_id: string | null
          id: string
          mapa: string
          notas: string
          ordem: number
          pa: boolean
          parada: boolean
          placa: string
          rota: string
          saida: string
        }
        ComputedFields: never
        Insert: {
          equipe?: NonNullable<Json>
          escala_id: string
          frota: string
          frota_id?: string | null
          id?: string
          mapa?: string
          notas?: string
          ordem?: number
          pa?: boolean
          parada?: boolean
          placa?: string
          rota?: string
          saida?: string
        }
        Update: {
          equipe?: NonNullable<Json>
          escala_id?: string
          frota?: string
          frota_id?: string | null
          id?: string
          mapa?: string
          notas?: string
          ordem?: number
          pa?: boolean
          parada?: boolean
          placa?: string
          rota?: string
          saida?: string
        }
        Relationships: [
          {
            foreignKeyName: "escala_linhas_escala_id_fkey"
            columns: ["escala_id"]
            isOneToOne: false
            referencedRelation: "escalas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "escala_linhas_frota_id_fkey"
            columns: ["frota_id"]
            isOneToOne: false
            referencedRelation: "frotas"
            referencedColumns: ["id"]
          },
        ]
      }
      escalas: {
        Row: {
          avulsos: NonNullable<Json>
          data: string
          id: string
          pa: string
          regiao: string
        }
        ComputedFields: never
        Insert: {
          avulsos?: NonNullable<Json>
          data: string
          id?: string
          pa?: string
          regiao: string
        }
        Update: {
          avulsos?: NonNullable<Json>
          data?: string
          id?: string
          pa?: string
          regiao?: string
        }
        Relationships: [
          {
            foreignKeyName: "escalas_regiao_fkey"
            columns: ["regiao"]
            isOneToOne: false
            referencedRelation: "regioes"
            referencedColumns: ["id"]
          },
        ]
      }
      frotas: {
        Row: {
          id: string
          numero: string
          placa: string
          regiao: string
          sufixo: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          numero: string
          placa: string
          regiao: string
          sufixo?: string
          tipo: string
        }
        Update: {
          id?: string
          numero?: string
          placa?: string
          regiao?: string
          sufixo?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "frotas_regiao_fkey"
            columns: ["regiao"]
            isOneToOne: false
            referencedRelation: "regioes"
            referencedColumns: ["id"]
          },
        ]
      }
      regioes: {
        Row: {
          id: string
        }
        ComputedFields: never
        Insert: {
          id: string
        }
        Update: {
          id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      import_catalog: { Args: { payload: Json }; Returns: number }
      save_schedule: { Args: { payload: Json }; Returns: string }
      save_schedule_pair: { Args: { payload: Json }; Returns: Json }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
