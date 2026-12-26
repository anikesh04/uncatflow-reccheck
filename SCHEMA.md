# Database & Security Architecture (`SCHEMA.md`)

Execute the following SQL script inside the **Supabase SQL Editor**. It provisions all core tables, deterministic math triggers, Row Level Security (RLS) policies, passwordless Magic Link RPC functions, and private storage buckets.

```sql
-- ============================================================================
-- 0. EXTENSIONS & CUSTOM TYPES
-- ============================================================================
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TYPE public.plan_tier AS ENUM ('free', 'solo_19', 'pro_29');
CREATE TYPE public.subscription_status AS ENUM ('active', 'trialing', 'past_due', 'canceled', 'incomplete');
CREATE TYPE public.batch_source_type AS ENUM ('pdf_statement', 'uncat_csv');
CREATE TYPE public.batch_status AS ENUM ('draft', 'math_exception', 'awaiting_client', 'completed');
CREATE TYPE public.transaction_type AS ENUM ('debit', 'credit');

-- ============================================================================
-- 1. PROFILES (Linked 1:1 with auth.users)
-- ============================================================================
CREATE TABLE public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    firm_name TEXT,
    default_tax_nudge_text TEXT NOT NULL DEFAULT 'Transactions without a comment by the deadline will be automatically classified as Taxable Owner''s Draw / Personal Distribution.',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 2. SUBSCRIPTIONS & USAGE CREDITS
-- ============================================================================
CREATE TABLE public.subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
    stripe_customer_id TEXT UNIQUE,
    stripe_subscription_id TEXT UNIQUE,
    stripe_price_id TEXT,
    plan public.plan_tier NOT NULL DEFAULT 'free',
    status public.subscription_status NOT NULL DEFAULT 'active',
    current_period_start TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    current_period_end TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '30 days'),
    cancel_at_period_end BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.usage_credits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
    pdf_pages_used INTEGER NOT NULL DEFAULT 0 CHECK (pdf_pages_used >= 0),
    pdf_pages_limit INTEGER NOT NULL DEFAULT 5 CHECK (pdf_pages_limit >= 0),
    active_clients_limit INTEGER NOT NULL DEFAULT 1 CHECK (active_clients_limit >= 1),
    period_start TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    period_end TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '30 days'),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 3. CLIENTS (Bookkeeper's SMB Clients)
-- ============================================================================
CREATE TABLE public.clients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    contact_email TEXT NOT NULL,
    default_deadline_day INTEGER NOT NULL DEFAULT 25 CHECK (default_deadline_day BETWEEN 1 AND 28),
    is_archived BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_clients_user_id ON public.clients(user_id);

-- ============================================================================
-- 4. STATEMENT BATCHES (PDF Sanitizer & Magic Link Envelope)
-- ============================================================================
-- Note: All monetary values are stored in INTEGER CENTS to eliminate IEEE 754 float errors.
CREATE TABLE public.statement_batches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    source_type public.batch_source_type NOT NULL,
    storage_file_path TEXT,
    pdf_page_count INTEGER NOT NULL DEFAULT 0,
    
    -- RecCheck Mathematical Gate Fields (Stored in Integer Cents)
    opening_balance_cents BIGINT NOT NULL DEFAULT 0,
    closing_balance_cents BIGINT NOT NULL DEFAULT 0,
    total_credits_cents BIGINT NOT NULL DEFAULT 0,
    total_debits_cents BIGINT NOT NULL DEFAULT 0,
    -- Discrepancy = (Opening + Credits - Debits) - Closing
    discrepancy_cents BIGINT GENERATED ALWAYS AS (
        (opening_balance_cents + total_credits_cents - total_debits_cents) - closing_balance_cents
    ) STORED,
    is_reconciled BOOLEAN GENERATED ALWAYS AS (
        ((opening_balance_cents + total_credits_cents - total_debits_cents) - closing_balance_cents) = 0
    ) STORED,

    -- UncatFlow Magic Link & Tax Consequence Timer Fields
    magic_link_token TEXT NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(24), 'hex'),
    magic_link_expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '14 days'),
    owners_draw_deadline_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '7 days'),
    auto_classify_owners_draw BOOLEAN NOT NULL DEFAULT TRUE,
    status public.batch_status NOT NULL DEFAULT 'draft',

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_batches_user_id ON public.statement_batches(user_id);
CREATE INDEX idx_batches_client_id ON public.statement_batches(client_id);
CREATE INDEX idx_batches_magic_token ON public.statement_batches(magic_link_token);

-- ============================================================================
-- 5. TRANSACTIONS (Extracted & Client-Annotated Rows)
-- ============================================================================
CREATE TABLE public.transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    batch_id UUID NOT NULL REFERENCES public.statement_batches(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    row_index INTEGER NOT NULL DEFAULT 0,
    tx_date DATE NOT NULL,
    raw_description TEXT NOT NULL,
    clean_payee TEXT,
    tx_type public.transaction_type NOT NULL,
    amount_cents BIGINT NOT NULL CHECK (amount_cents >= 0),

    -- RecCheck Exception Flags
    is_math_anomaly BOOLEAN NOT NULL DEFAULT FALSE,
    anomaly_reason TEXT,

    -- UncatFlow Client Q&A Fields
    needs_client_input BOOLEAN NOT NULL DEFAULT FALSE,
    client_note TEXT,
    client_category_hint TEXT,
    receipt_storage_path TEXT,
    client_responded_at TIMESTAMPTZ,
    
    -- Bookkeeper Final Coding
    final_category TEXT,
    auto_classified_owners_draw BOOLEAN NOT NULL DEFAULT FALSE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_transactions_batch_id ON public.transactions(batch_id);
CREATE INDEX idx_transactions_user_id ON public.transactions(user_id);

-- ============================================================================
-- 6. WEBHOOK EVENTS LOG (Stripe Idempotency)
-- ============================================================================
CREATE TABLE public.webhook_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider TEXT NOT NULL DEFAULT 'stripe',
    event_id TEXT NOT NULL UNIQUE,
    event_type TEXT NOT NULL,
    payload JSONB NOT NULL,
    processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 7. DETERMINISTIC TRIGGERS (User Bootstrap & Automatic RecCheck Math Totals)
-- ============================================================================

-- 7A. Bootstrap Profile, Free Subscription & Usage Credits on Signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
    INSERT INTO public.profiles (id, email)
    VALUES (NEW.id, COALESCE(NEW.email, ''));

    INSERT INTO public.subscriptions (user_id, plan, status)
    VALUES (NEW.id, 'free', 'active');

    INSERT INTO public.usage_credits (user_id, pdf_pages_used, pdf_pages_limit, active_clients_limit)
    VALUES (NEW.id, 0, 5, 1);

    RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 7B. Recalculate Batch Credits & Debits Automatically When Transactions Change
CREATE OR REPLACE FUNCTION public.recalculate_batch_totals()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
    v_batch_id UUID;
    v_credits BIGINT;
    v_debits BIGINT;
BEGIN
    v_batch_id := COALESCE(NEW.batch_id, OLD.batch_id);

    SELECT
        COALESCE(SUM(CASE WHEN tx_type = 'credit' THEN amount_cents ELSE 0 END), 0),
        COALESCE(SUM(CASE WHEN tx_type = 'debit' THEN amount_cents ELSE 0 END), 0)
    INTO v_credits, v_debits
    FROM public.transactions
    WHERE batch_id = v_batch_id;

    UPDATE public.statement_batches
    SET
        total_credits_cents = v_credits,
        total_debits_cents = v_debits,
        updated_at = NOW()
    WHERE id = v_batch_id;

    RETURN NULL;
END;
$$;

CREATE TRIGGER trg_recalculate_batch_totals
    AFTER INSERT OR UPDATE OR DELETE ON public.transactions
    FOR EACH ROW EXECUTE FUNCTION public.recalculate_batch_totals();

-- ============================================================================
-- 8. ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.usage_credits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.statement_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.webhook_events ENABLE ROW LEVEL SECURITY;

-- Profiles: Users can read/update only their own profile
CREATE POLICY "Users can view own profile"
    ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile"
    ON public.profiles FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Subscriptions & Usage Credits: Users can view only their own records (writes via Service Role / Triggers)
CREATE POLICY "Users can view own subscription"
    ON public.subscriptions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can view own usage credits"
    ON public.usage_credits FOR SELECT USING (auth.uid() = user_id);

-- Clients: Full CRUD for owning bookkeeper
CREATE POLICY "Bookkeepers manage own clients"
    ON public.clients FOR ALL
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- Statement Batches: Full CRUD for owning bookkeeper
CREATE POLICY "Bookkeepers manage own batches"
    ON public.statement_batches FOR ALL
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- Transactions: Full CRUD for owning bookkeeper
CREATE POLICY "Bookkeepers manage own transactions"
    ON public.transactions FOR ALL
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- ============================================================================
-- 9. PASSWORDLESS MAGIC LINK RPCs (Controlled Anonymous Client Access)
-- ============================================================================

-- 9A. Fetch Batch Metadata & Flagged Transactions by Magic Token
CREATE OR REPLACE FUNCTION public.get_magic_link_payload(p_token TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
    v_batch RECORD;
    v_transactions JSONB;
BEGIN
    SELECT
        b.id,
        b.title,
        b.owners_draw_deadline_at,
        b.auto_classify_owners_draw,
        b.magic_link_expires_at,
        c.name AS client_name,
        p.firm_name,
        p.default_tax_nudge_text
    INTO v_batch
    FROM public.statement_batches b
    JOIN public.clients c ON c.id = b.client_id
    JOIN public.profiles p ON p.id = b.user_id
    WHERE b.magic_link_token = p_token
      AND b.magic_link_expires_at > NOW();

    IF NOT FOUND THEN
        RAISE EXCEPTION 'INVALID_OR_EXPIRED_MAGIC_LINK';
    END IF;

    SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
            'id', t.id,
            'tx_date', t.tx_date,
            'raw_description', t.raw_description,
            'tx_type', t.tx_type,
            'amount_cents', t.amount_cents,
            'client_note', t.client_note,
            'client_category_hint', t.client_category_hint,
            'receipt_storage_path', t.receipt_storage_path,
            'client_responded_at', t.client_responded_at,
            'auto_classified_owners_draw', t.auto_classified_owners_draw
        ) ORDER BY t.tx_date ASC, t.row_index ASC
    ), '[]'::jsonb)
    INTO v_transactions
    FROM public.transactions t
    WHERE t.batch_id = v_batch.id
      AND t.needs_client_input = TRUE;

    RETURN jsonb_build_object(
        'batch', to_jsonb(v_batch),
        'transactions', v_transactions
    );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_magic_link_payload(TEXT) TO anon, authenticated;

-- 9B. Submit Client Clarification Response via Valid Magic Token
CREATE OR REPLACE FUNCTION public.submit_client_transaction_response(
    p_token TEXT,
    p_transaction_id UUID,
    p_client_note TEXT,
    p_client_category_hint TEXT DEFAULT NULL,
    p_receipt_storage_path TEXT DEFAULT NULL
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
    v_batch_id UUID;
BEGIN
    SELECT id INTO v_batch_id
    FROM public.statement_batches
    WHERE magic_link_token = p_token
      AND magic_link_expires_at > NOW();

    IF NOT FOUND THEN
        RAISE EXCEPTION 'INVALID_OR_EXPIRED_MAGIC_LINK';
    END IF;

    UPDATE public.transactions
    SET
        client_note = TRIM(p_client_note),
        client_category_hint = NULLIF(TRIM(COALESCE(p_client_category_hint, '')), ''),
        receipt_storage_path = COALESCE(p_receipt_storage_path, receipt_storage_path),
        client_responded_at = NOW(),
        auto_classified_owners_draw = FALSE,
        updated_at = NOW()
    WHERE id = p_transaction_id
      AND batch_id = v_batch_id
      AND needs_client_input = TRUE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'TRANSACTION_NOT_FOUND_OR_NOT_EDITABLE';
    END IF;

    RETURN TRUE;
END;
$$;

GRANT EXECUTE ON FUNCTION public.submit_client_transaction_response(TEXT, UUID, TEXT, TEXT, TEXT) TO anon, authenticated;

-- ============================================================================
-- 10. SUPABASE STORAGE BUCKETS & POLICIES
-- ============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
    ('bank-statements', 'bank-statements', FALSE, 20971520, ARRAY['application/pdf', 'text/csv']),
    ('client-receipts', 'client-receipts', FALSE, 10485760, ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Bookkeepers access own bank statements"
    ON storage.objects FOR ALL TO authenticated
    USING (bucket_id = 'bank-statements' AND (storage.foldername(name))[1] = auth.uid()::text)
    WITH CHECK (bucket_id = 'bank-statements' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Bookkeepers access own client receipts"
    ON storage.objects FOR SELECT TO authenticated
    USING (bucket_id = 'client-receipts' AND (storage.foldername(name))[1] = auth.uid()::text);
```