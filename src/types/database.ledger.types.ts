import type { DatabaseEnums } from "./database.types";

export type DatabaseLedgerTables = {
  statement_batches: {
    Row: {
      id: string;
      user_id: string;
      client_id: string;
      title: string;
      source_type: DatabaseEnums["batch_source_type"];
      storage_file_path: string | null;
      pdf_page_count: number;
      opening_balance_cents: number;
      closing_balance_cents: number;
      total_credits_cents: number;
      total_debits_cents: number;
      discrepancy_cents: number;
      is_reconciled: boolean;
      magic_link_token: string;
      magic_link_expires_at: string;
      owners_draw_deadline_at: string;
      auto_classify_owners_draw: boolean;
      status: DatabaseEnums["batch_status"];
      created_at: string;
      updated_at: string;
    };
    Insert: {
      id?: string;
      user_id: string;
      client_id: string;
      title: string;
      source_type: DatabaseEnums["batch_source_type"];
      storage_file_path?: string | null;
      pdf_page_count?: number;
      opening_balance_cents?: number;
      closing_balance_cents?: number;
      total_credits_cents?: number;
      total_debits_cents?: number;
      discrepancy_cents?: never;
      is_reconciled?: never;
      magic_link_token?: string;
      magic_link_expires_at?: string;
      owners_draw_deadline_at?: string;
      auto_classify_owners_draw?: boolean;
      status?: DatabaseEnums["batch_status"];
      created_at?: string;
      updated_at?: string;
    };
    Update: {
      client_id?: string;
      title?: string;
      source_type?: DatabaseEnums["batch_source_type"];
      storage_file_path?: string | null;
      pdf_page_count?: number;
      opening_balance_cents?: number;
      closing_balance_cents?: number;
      total_credits_cents?: number;
      total_debits_cents?: number;
      discrepancy_cents?: never;
      is_reconciled?: never;
      magic_link_token?: string;
      magic_link_expires_at?: string;
      owners_draw_deadline_at?: string;
      auto_classify_owners_draw?: boolean;
      status?: DatabaseEnums["batch_status"];
      updated_at?: string;
    };
    Relationships: [
      {
        foreignKeyName: "statement_batches_client_id_fkey";
        columns: ["client_id"];
        isOneToOne: false;
        referencedRelation: "clients";
        referencedColumns: ["id"];
      },
      {
        foreignKeyName: "statement_batches_user_id_fkey";
        columns: ["user_id"];
        isOneToOne: false;
        referencedRelation: "profiles";
        referencedColumns: ["id"];
      },
    ];
  };
  transactions: {
    Row: {
      id: string;
      batch_id: string;
      user_id: string;
      row_index: number;
      tx_date: string;
      raw_description: string;
      clean_payee: string | null;
      tx_type: DatabaseEnums["transaction_type"];
      amount_cents: number;
      is_math_anomaly: boolean;
      anomaly_reason: string | null;
      needs_client_input: boolean;
      client_note: string | null;
      client_category_hint: string | null;
      receipt_storage_path: string | null;
      client_responded_at: string | null;
      final_category: string | null;
      auto_classified_owners_draw: boolean;
      created_at: string;
      updated_at: string;
    };
    Insert: {
      id?: string;
      batch_id: string;
      user_id: string;
      row_index?: number;
      tx_date: string;
      raw_description: string;
      clean_payee?: string | null;
      tx_type: DatabaseEnums["transaction_type"];
      amount_cents: number;
      is_math_anomaly?: boolean;
      anomaly_reason?: string | null;
      needs_client_input?: boolean;
      client_note?: string | null;
      client_category_hint?: string | null;
      receipt_storage_path?: string | null;
      client_responded_at?: string | null;
      final_category?: string | null;
      auto_classified_owners_draw?: boolean;
      created_at?: string;
      updated_at?: string;
    };
    Update: {
      row_index?: number;
      tx_date?: string;
      raw_description?: string;
      clean_payee?: string | null;
      tx_type?: DatabaseEnums["transaction_type"];
      amount_cents?: number;
      is_math_anomaly?: boolean;
      anomaly_reason?: string | null;
      needs_client_input?: boolean;
      client_note?: string | null;
      client_category_hint?: string | null;
      receipt_storage_path?: string | null;
      client_responded_at?: string | null;
      final_category?: string | null;
      auto_classified_owners_draw?: boolean;
      updated_at?: string;
    };
    Relationships: [
      {
        foreignKeyName: "transactions_batch_id_fkey";
        columns: ["batch_id"];
        isOneToOne: false;
        referencedRelation: "statement_batches";
        referencedColumns: ["id"];
      },
      {
        foreignKeyName: "transactions_user_id_fkey";
        columns: ["user_id"];
        isOneToOne: false;
        referencedRelation: "profiles";
        referencedColumns: ["id"];
      },
    ];
  };
}
