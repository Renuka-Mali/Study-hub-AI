-- ================================================================
-- Student AI Hub — Supabase Database Schema
-- Run this in the Supabase SQL Editor: https://supabase.com/dashboard
-- ================================================================

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ──────────────────────────────────────────
-- USERS
-- ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  username      VARCHAR(30) NOT NULL UNIQUE,
  password_hash TEXT        NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);

-- ──────────────────────────────────────────
-- UPLOADS (PDF metadata — stored in 'notes' bucket)
-- ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS uploads (
  id           UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  filename     VARCHAR(255) NOT NULL,
  storage_path TEXT         NOT NULL,   -- e.g. "{user_id}/{uuid}.pdf" in 'notes' bucket
  size_bytes   INTEGER      NOT NULL,
  mime_type    VARCHAR(50)  NOT NULL DEFAULT 'application/pdf',
  text_content TEXT,                    -- extracted plain text (optional)
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_uploads_user_id    ON uploads(user_id);
CREATE INDEX IF NOT EXISTS idx_uploads_created_at ON uploads(created_at DESC);

-- ──────────────────────────────────────────
-- SUMMARIES
-- ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS summaries (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  upload_id  UUID        REFERENCES uploads(id) ON DELETE SET NULL,
  summary    TEXT        NOT NULL,
  model_used VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_summaries_user_id   ON summaries(user_id);
CREATE INDEX IF NOT EXISTS idx_summaries_upload_id ON summaries(upload_id);

-- ──────────────────────────────────────────
-- FLASHCARDS
-- ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS flashcard_sets (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  upload_id  UUID        REFERENCES uploads(id) ON DELETE SET NULL,
  title      VARCHAR(255),
  model_used VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS flashcards (
  id         UUID    PRIMARY KEY DEFAULT gen_random_uuid(),
  set_id     UUID    NOT NULL REFERENCES flashcard_sets(id) ON DELETE CASCADE,
  front      TEXT    NOT NULL,
  back       TEXT    NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_flashcard_sets_user_id ON flashcard_sets(user_id);
CREATE INDEX IF NOT EXISTS idx_flashcards_set_id      ON flashcards(set_id);

-- ──────────────────────────────────────────
-- PLACEMENTS (seeded from Kaggle dataset)
-- ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS placements (
  id                  SERIAL      PRIMARY KEY,
  gender              CHAR(1),
  ssc_percentage      NUMERIC(5,2),
  ssc_board           VARCHAR(50),
  hsc_percentage      NUMERIC(5,2),
  hsc_board           VARCHAR(50),
  hsc_subject         VARCHAR(50),
  degree_percentage   NUMERIC(5,2),
  undergrad_degree    VARCHAR(50),
  work_experience     BOOLEAN,
  emp_test_percentage NUMERIC(5,2),
  specialization      VARCHAR(50),
  mba_percentage      NUMERIC(5,2),
  status              VARCHAR(20),
  salary              NUMERIC(12,2)
);

CREATE INDEX IF NOT EXISTS idx_placements_status         ON placements(status);
CREATE INDEX IF NOT EXISTS idx_placements_specialization ON placements(specialization);

-- ──────────────────────────────────────────
-- CONVERSATION LOGS
-- ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS conversation_logs (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  conversation_id UUID        NOT NULL,
  role            VARCHAR(20) NOT NULL CHECK (role IN ('user','assistant','system')),
  content         TEXT        NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_conversation_logs_user_id         ON conversation_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_conversation_logs_conversation_id ON conversation_logs(conversation_id);
CREATE INDEX IF NOT EXISTS idx_conversation_logs_created_at      ON conversation_logs(created_at ASC);

-- ================================================================
-- STORAGE BUCKET SETUP (run in dashboard or via this SQL)
-- Create bucket named 'notes' (private, max 20MB, PDF only)
-- Go to: Storage → New Bucket → Name: notes, Public: OFF
-- ================================================================
