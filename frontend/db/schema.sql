CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS citext;

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email CITEXT NOT NULL UNIQUE,
  slack_username TEXT,
  auth_provider TEXT NOT NULL DEFAULT 'import',
  auth_subject TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS users_provider_subject_unique
  ON users (auth_provider, auth_subject)
  WHERE auth_subject IS NOT NULL;

DROP TRIGGER IF EXISTS users_set_updated_at ON users;
CREATE TRIGGER users_set_updated_at
BEFORE UPDATE ON users
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

CREATE TABLE IF NOT EXISTS coupon_codes (
  id BIGSERIAL PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  code_status TEXT NOT NULL DEFAULT 'available' CHECK (code_status IN ('available', 'claimed', 'disabled')),
  claimed_at TIMESTAMPTZ,
  assigned_to UUID UNIQUE REFERENCES users(id) ON DELETE SET NULL,
  import_batch TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS coupon_codes_status_idx ON coupon_codes (code_status);
CREATE INDEX IF NOT EXISTS coupon_codes_claimed_at_idx ON coupon_codes (claimed_at DESC);

DROP TRIGGER IF EXISTS coupon_codes_set_updated_at ON coupon_codes;
CREATE TRIGGER coupon_codes_set_updated_at
BEFORE UPDATE ON coupon_codes
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

CREATE TABLE IF NOT EXISTS claim_audit_log (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  coupon_code_id BIGINT REFERENCES coupon_codes(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  auth_provider TEXT NOT NULL,
  request_id UUID NOT NULL DEFAULT gen_random_uuid(),
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS claim_audit_log_user_idx ON claim_audit_log (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS claim_audit_log_action_idx ON claim_audit_log (action, created_at DESC);
