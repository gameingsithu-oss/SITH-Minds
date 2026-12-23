-- Minds by SITH Pro — Idempotent Database Setup
CREATE TABLE IF NOT EXISTS public.rooms (
  id text PRIMARY KEY,
  name text NOT NULL,
  icon text DEFAULT '',
  cover_image text DEFAULT '',
  description text DEFAULT '',
  mood_label text DEFAULT 'CREATOR',
  is_custom boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.rooms ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.rooms TO anon, authenticated;

ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public read rooms" ON public.rooms;
CREATE POLICY "Public read rooms" ON public.rooms FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Public insert rooms" ON public.rooms;
CREATE POLICY "Public insert rooms" ON public.rooms FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "Public update rooms" ON public.rooms;
CREATE POLICY "Public update rooms" ON public.rooms FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

NOTIFY pgrst, 'reload schema';
