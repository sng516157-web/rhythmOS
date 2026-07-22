-- Run once in the Neon SQL editor (or neonctl) after DATABASE_URL is linked.
-- Emails are stored lowercased by the API.
CREATE TABLE IF NOT EXISTS waitlist_signups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  source text NOT NULL DEFAULT 'welcome',
  created_at timestamptz NOT NULL DEFAULT now()
);
