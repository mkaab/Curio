-- Harden RLS policies and block client-side privilege/payment/moderation tampering
-- Allows service_role (Next.js server actions / webhooks) and Postgres SQL Editor,
-- while blocking direct browser/API tampering by authenticated or anon users.

-- ============================================================================
-- 1. USER TABLE: Protect is_admin, verification_status, cnic_number
-- ============================================================================
CREATE OR REPLACE FUNCTION public.guard_user_sensitive_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  jwt_role text := current_setting('request.jwt.claim.role', true);
BEGIN
  IF jwt_role = 'service_role' OR current_user IN ('postgres', 'supabase_admin') THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.is_admin := false;
    NEW.verification_status := 'unverified';
    NEW.cnic_number := NULL;
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF NEW.is_admin IS DISTINCT FROM OLD.is_admin
       OR NEW.verification_status IS DISTINCT FROM OLD.verification_status
       OR NEW.cnic_number IS DISTINCT FROM OLD.cnic_number THEN
      RAISE EXCEPTION 'Protected user fields cannot be modified directly';
    END IF;
    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_user_sensitive_columns ON public."user";
CREATE TRIGGER trg_guard_user_sensitive_columns
  BEFORE INSERT OR UPDATE ON public."user"
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_user_sensitive_columns();

-- ============================================================================
-- 2. TRANSACTION TABLE: Block direct inserts and financial/status tampering
-- ============================================================================
DROP POLICY IF EXISTS "Users can insert transactions" ON public.transaction;
DROP POLICY IF EXISTS "Users can view their own transactions" ON public.transaction;
DROP POLICY IF EXISTS "Users can update their own transactions" ON public.transaction;

CREATE OR REPLACE FUNCTION public.guard_transaction_financial_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  jwt_role text := current_setting('request.jwt.claim.role', true);
BEGIN
  IF jwt_role = 'service_role' OR current_user IN ('postgres', 'supabase_admin') THEN
    RETURN NEW;
  END IF;

  IF NEW.agreed_amount IS DISTINCT FROM OLD.agreed_amount
     OR NEW.platform_fee IS DISTINCT FROM OLD.platform_fee
     OR NEW.buyer_protection_fee IS DISTINCT FROM OLD.buyer_protection_fee
     OR NEW.seller_payout IS DISTINCT FROM OLD.seller_payout
     OR NEW.shipping_fee IS DISTINCT FROM OLD.shipping_fee
     OR NEW.payment_gateway IS DISTINCT FROM OLD.payment_gateway
     OR NEW.gateway_ref IS DISTINCT FROM OLD.gateway_ref
     OR NEW.buyer_id IS DISTINCT FROM OLD.buyer_id
     OR NEW.seller_id IS DISTINCT FROM OLD.seller_id
     OR NEW.listing_id IS DISTINCT FROM OLD.listing_id
     OR NEW.conversation_id IS DISTINCT FROM OLD.conversation_id THEN
    RAISE EXCEPTION 'Financial and ownership transaction fields cannot be modified directly';
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status
     AND NEW.status::text IN ('placed', 'received', 'completed', 'cancelled') THEN
    RAISE EXCEPTION 'This order status transition must go through the server';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_transaction_financial_columns ON public.transaction;
CREATE TRIGGER trg_guard_transaction_financial_columns
  BEFORE UPDATE ON public.transaction
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_transaction_financial_columns();

-- ============================================================================
-- 3. DISPUTE TABLE: Remove overly permissive duplicate INSERT/SELECT policies
-- ============================================================================
DROP POLICY IF EXISTS "Users can insert disputes" ON public.dispute;
DROP POLICY IF EXISTS "Users can view their disputes" ON public.dispute;

-- ============================================================================
-- 4. LISTING TABLE: Prevent sellers from self-approving moderation_status
-- ============================================================================
CREATE OR REPLACE FUNCTION public.guard_listing_moderation_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  jwt_role text := current_setting('request.jwt.claim.role', true);
BEGIN
  IF jwt_role = 'service_role' OR current_user IN ('postgres', 'supabase_admin') THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.moderation_status := 'pending';
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' AND NEW.moderation_status IS DISTINCT FROM OLD.moderation_status THEN
    RAISE EXCEPTION 'Moderation status can only be changed by Curio admins';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_listing_moderation_status ON public.listing;
CREATE TRIGGER trg_guard_listing_moderation_status
  BEFORE INSERT OR UPDATE ON public.listing
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_listing_moderation_status();

-- ============================================================================
-- 5. WAITLIST TABLE: Clean up duplicate INSERT policy
-- ============================================================================
DROP POLICY IF EXISTS "Allow anonymous waitlist inserts" ON public.waitlist;
