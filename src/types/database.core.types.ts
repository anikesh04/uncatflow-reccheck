import type { DatabaseEnums } from "./database.types";

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type DatabaseTables = {
  profiles: {
    Row: {
      id: string;
      email: string;
      firm_name: string | null;
      default_tax_nudge_text: string;
      created_at: string;
      updated_at: string;
    };
    Insert: {
      id: string;
      email: string;
      firm_name?: string | null;
      default_tax_nudge_text?: string;
      created_at?: string;
      updated_at?: string;
    };
    Update: {
      id?: string;
      email?: string;
      firm_name?: string | null;
      default_tax_nudge_text?: string;
      created_at?: string;
      updated_at?: string;
    };
    Relationships: [];
  };
  subscriptions: {
    Row: {
      id: string;
      user_id: string;
      stripe_customer_id: string | null;
      stripe_subscription_id: string | null;
      stripe_price_id: string | null;
      plan: DatabaseEnums["plan_tier"];
      status: DatabaseEnums["subscription_status"];
      current_period_start: string;
      current_period_end: string;
      cancel_at_period_end: boolean;
      created_at: string;
      updated_at: string;
    };
    Insert: {
      id?: string;
      user_id: string;
      stripe_customer_id?: string | null;
      stripe_subscription_id?: string | null;
      stripe_price_id?: string | null;
      plan?: DatabaseEnums["plan_tier"];
      status?: DatabaseEnums["subscription_status"];
      current_period_start?: string;
      current_period_end?: string;
      cancel_at_period_end?: boolean;
      created_at?: string;
      updated_at?: string;
    };
    Update: {
      stripe_customer_id?: string | null;
      stripe_subscription_id?: string | null;
      stripe_price_id?: string | null;
      plan?: DatabaseEnums["plan_tier"];
      status?: DatabaseEnums["subscription_status"];
      current_period_start?: string;
      current_period_end?: string;
      cancel_at_period_end?: boolean;
      updated_at?: string;
    };
    Relationships: [
      {
        foreignKeyName: "subscriptions_user_id_fkey";
        columns: ["user_id"];
        isOneToOne: true;
        referencedRelation: "profiles";
        referencedColumns: ["id"];
      },
    ];
  };
  usage_credits: {
    Row: {
      id: string;
      user_id: string;
      pdf_pages_used: number;
      pdf_pages_limit: number;
      active_clients_limit: number;
      period_start: string;
      period_end: string;
      updated_at: string;
    };
    Insert: {
      id?: string;
      user_id: string;
      pdf_pages_used?: number;
      pdf_pages_limit?: number;
      active_clients_limit?: number;
      period_start?: string;
      period_end?: string;
      updated_at?: string;
    };
    Update: {
      pdf_pages_used?: number;
      pdf_pages_limit?: number;
      active_clients_limit?: number;
      period_start?: string;
      period_end?: string;
      updated_at?: string;
    };
    Relationships: [
      {
        foreignKeyName: "usage_credits_user_id_fkey";
        columns: ["user_id"];
        isOneToOne: true;
        referencedRelation: "profiles";
        referencedColumns: ["id"];
      },
    ];
  };
  clients: {
    Row: {
      id: string;
      user_id: string;
      name: string;
      contact_email: string;
      default_deadline_day: number;
      is_archived: boolean;
      created_at: string;
      updated_at: string;
    };
    Insert: {
      id?: string;
      user_id: string;
      name: string;
      contact_email: string;
      default_deadline_day?: number;
      is_archived?: boolean;
      created_at?: string;
      updated_at?: string;
    };
    Update: {
      name?: string;
      contact_email?: string;
      default_deadline_day?: number;
      is_archived?: boolean;
      updated_at?: string;
    };
    Relationships: [
      {
        foreignKeyName: "clients_user_id_fkey";
        columns: ["user_id"];
        isOneToOne: false;
        referencedRelation: "profiles";
        referencedColumns: ["id"];
      },
    ];
  };
}
