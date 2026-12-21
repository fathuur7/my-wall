-- My Wall v2: mood tags, post likes, wall pokes, and Realtime sync.
-- Idempotent migration: safe to re-run.

ALTER TABLE public.posts
  ADD COLUMN IF NOT EXISTS mood text NULL,
  ADD COLUMN IF NOT EXISTS likes_count integer NOT NULL DEFAULT 0;

ALTER TABLE public.posts
  DROP CONSTRAINT IF EXISTS posts_mood_check,
  ADD CONSTRAINT posts_mood_check CHECK (
    mood IS NULL OR mood IN ('coffee', 'shipping', 'campus', 'music', 'idea')
  );

ALTER TABLE public.posts
  DROP CONSTRAINT IF EXISTS posts_likes_count_check,
  ADD CONSTRAINT posts_likes_count_check CHECK (likes_count >= 0);

DROP FUNCTION IF EXISTS public.create_wall_post(text, text, text);

CREATE OR REPLACE FUNCTION public.create_wall_post(
  p_author_name text,
  p_body text,
  p_image_url text DEFAULT NULL,
  p_mood text DEFAULT NULL
)
RETURNS public.posts
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_author text := btrim(coalesce(p_author_name, ''));
  v_body text := btrim(coalesce(p_body, ''));
  v_image_url text := NULLIF(btrim(coalesce(p_image_url, '')), '');
  v_mood text := NULLIF(lower(btrim(coalesce(p_mood, ''))), '');
  v_post public.posts;
BEGIN
  IF char_length(v_author) < 1 OR char_length(v_author) > 60 THEN
    RAISE EXCEPTION 'Author name must be between 1 and 60 characters' USING ERRCODE = '22023';
  END IF;
  IF char_length(v_body) < 1 OR char_length(v_body) > 280 THEN
    RAISE EXCEPTION 'Post body must be between 1 and 280 characters' USING ERRCODE = '22023';
  END IF;
  IF v_image_url IS NOT NULL AND (
    v_image_url !~ '^https://mznackmicywttnghijfc\.supabase\.co/storage/v1/object/public/wall-photos/[A-Za-z0-9._/-]+$'
    OR v_image_url LIKE '%..%'
  ) THEN
    RAISE EXCEPTION 'Image URL must point to the wall-photos storage bucket' USING ERRCODE = '22023';
  END IF;
  IF v_mood IS NOT NULL AND v_mood NOT IN ('coffee', 'shipping', 'campus', 'music', 'idea') THEN
    RAISE EXCEPTION 'Mood must be one of coffee, shipping, campus, music, or idea' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.posts (author_name, body, image_url, mood, created_at)
  VALUES (v_author, v_body, v_image_url, v_mood, now())
  RETURNING * INTO v_post;
  RETURN v_post;
END;
$$;

REVOKE ALL ON FUNCTION public.create_wall_post(text, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_wall_post(text, text, text, text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.like_wall_post(
  p_post_id uuid,
  p_delta integer DEFAULT 1
)
RETURNS public.posts
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_post public.posts;
BEGIN
  IF p_delta NOT IN (-1, 1) THEN
    RAISE EXCEPTION 'Like delta must be 1 or -1' USING ERRCODE = '22023';
  END IF;

  UPDATE public.posts
  SET likes_count = GREATEST(0, likes_count + p_delta)
  WHERE id = p_post_id
  RETURNING * INTO v_post;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Post not found' USING ERRCODE = 'P0002';
  END IF;
  RETURN v_post;
END;
$$;

REVOKE ALL ON FUNCTION public.like_wall_post(uuid, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.like_wall_post(uuid, integer) TO anon, authenticated;

CREATE TABLE IF NOT EXISTS public.wall_meta (
  meta_key text PRIMARY KEY,
  poke_count integer NOT NULL DEFAULT 0 CHECK (poke_count >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.wall_meta ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wall_meta REPLICA IDENTITY FULL;

REVOKE ALL ON TABLE public.wall_meta FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.wall_meta TO anon, authenticated;

DROP POLICY IF EXISTS wall_meta_public_select ON public.wall_meta;
CREATE POLICY wall_meta_public_select
  ON public.wall_meta
  FOR SELECT
  TO anon, authenticated
  USING (true);

INSERT INTO public.wall_meta (meta_key, poke_count)
VALUES ('primary', 3)
ON CONFLICT (meta_key) DO NOTHING;

CREATE OR REPLACE FUNCTION public.poke_wall()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_count integer;
BEGIN
  INSERT INTO public.wall_meta (meta_key, poke_count, updated_at)
  VALUES ('primary', 1, now())
  ON CONFLICT (meta_key) DO UPDATE
    SET poke_count = public.wall_meta.poke_count + 1,
        updated_at = now()
  RETURNING poke_count INTO v_count;
  RETURN v_count;
END;
$$;

REVOKE ALL ON FUNCTION public.poke_wall() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.poke_wall() TO anon, authenticated;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime')
     AND NOT EXISTS (
       SELECT 1 FROM pg_publication_tables
       WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'wall_meta'
     ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.wall_meta;
  END IF;
END
$$;

UPDATE public.posts SET mood = 'shipping', likes_count = GREATEST(likes_count, 2)
WHERE author_name = 'Nur Fathur Rachman' AND mood IS NULL;
UPDATE public.posts SET mood = 'campus', likes_count = GREATEST(likes_count, 5)
WHERE author_name = 'Rizky Pratama' AND mood IS NULL;
UPDATE public.posts SET mood = 'coffee', likes_count = GREATEST(likes_count, 3)
WHERE author_name = 'Dina Kartika' AND mood IS NULL;
UPDATE public.posts SET mood = 'coffee', likes_count = GREATEST(likes_count, 2)
WHERE author_name = 'Bagas Santoso' AND mood IS NULL;
UPDATE public.posts SET mood = 'idea', likes_count = GREATEST(likes_count, 4)
WHERE author_name = 'Nadia Putri' AND mood IS NULL;
