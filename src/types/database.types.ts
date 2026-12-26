import type { DatabaseTables, Json } from "./database.core.types";
import type { DatabaseLedgerTables } from "./database.ledger.types";

export type { Json };

export type DatabaseEnums = {
  plan_tier: "free" | "solo_19" | "pro_29";
  subscription_status:
    | "active"
    | "trialing"
    | "past_due"
    | "canceled"
    | "incomplete";
  batch_source_type: "pdf_statement" | "uncat_csv";
  batch_status: "draft" | "math_exception" | "awaiting_client" | "completed";
  transaction_type: "debit" | "credit";
}

export type WebhookEventsTable = {
  webhook_events: {
    Row: {
      id: string;
      provider: string;
      event_id: string;
      event_type: string;
      payload: Json;
      processed_at: string;
    };
    Insert: {
      id?: string;
      provider?: string;
      event_id: string;
      event_type: string;
      payload: Json;
      processed_at?: string;
    };
    Update: {
      provider?: string;
      event_id?: string;
      event_type?: string;
      payload?: Json;
      processed_at?: string;
    };
    Relationships: [];
  };
}

export type Database = {
  public: {
    Tables: DatabaseTables & DatabaseLedgerTables & WebhookEventsTable;
    Views: Record<string, never>;
    Functions: {
      get_magic_link_payload: {
        Args: { p_token: string };
        Returns: Json;
      };
      submit_client_transaction_response: {
        Args: {
          p_token: string;
          p_transaction_id: string;
          p_client_note: string;
          p_client_category_hint?: string | null;
          p_receipt_storage_path?: string | null;
        };
        Returns: boolean;
      };
    };
    Enums: DatabaseEnums;
    CompositeTypes: Record<string, never>;
  };
};
