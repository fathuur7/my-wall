-- My Wall: posts table, strict RLS, atomic create_wall_post RPC, Realtime, Storage bucket & policies, and initial seed.
-- Idempotent migration: safe to re-run.

CREATE TABLE IF NOT EXISTS public.posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_name text NOT NULL,
  body text NOT NULL,
  image_url text NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT posts_author_name_len_check CHECK (char_length(btrim(author_name)) BETWEEN 1 AND 60),
  CONSTRAINT posts_body_len_check CHECK (char_length(btrim(body)) BETWEEN 1 AND 280),
  CONSTRAINT posts_image_url_check CHECK (
    image_url IS NULL
    OR (
      image_url ~ '^https://mznackmicywttnghijfc\.supabase\.co/storage/v1/object/public/wall-photos/[A-Za-z0-9._/-]+$'
      AND image_url NOT LIKE '%..%'
    )
  )
);

CREATE INDEX IF NOT EXISTS idx_posts_created_at_desc
  ON public.posts (created_at DESC, id DESC);

ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts REPLICA IDENTITY FULL;

REVOKE ALL ON TABLE public.posts FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.posts TO anon, authenticated;

DROP POLICY IF EXISTS posts_public_select ON public.posts;
CREATE POLICY posts_public_select
  ON public.posts
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE OR REPLACE FUNCTION public.create_wall_post(
  p_author_name text,
  p_body text,
  p_image_url text DEFAULT NULL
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
  v_post public.posts;
BEGIN
  IF char_length(v_author) < 1 OR char_length(v_author) > 60 THEN
    RAISE EXCEPTION 'Author name must be between 1 and 60 characters'
      USING ERRCODE = '22023';
  END IF;

  IF char_length(v_body) < 1 OR char_length(v_body) > 280 THEN
    RAISE EXCEPTION 'Post body must be between 1 and 280 characters'
      USING ERRCODE = '22023';
  END IF;

  IF v_image_url IS NOT NULL AND (
    v_image_url !~ '^https://mznackmicywttnghijfc\.supabase\.co/storage/v1/object/public/wall-photos/[A-Za-z0-9._/-]+$'
    OR v_image_url LIKE '%..%'
  ) THEN
    RAISE EXCEPTION 'Image URL must point to the wall-photos storage bucket'
      USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.posts (author_name, body, image_url, created_at)
  VALUES (v_author, v_body, v_image_url, now())
  RETURNING * INTO v_post;

  RETURN v_post;
END;
$$;

REVOKE ALL ON FUNCTION public.create_wall_post(text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_wall_post(text, text, text) TO anon, authenticated;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime')
     AND NOT EXISTS (
       SELECT 1
       FROM pg_publication_tables
       WHERE pubname = 'supabase_realtime'
         AND schemaname = 'public'
         AND tablename = 'posts'
     ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.posts;
  END IF;
END
$$;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'wall-photos',
  'wall-photos',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO UPDATE
SET public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS wall_photos_public_select ON storage.objects;
CREATE POLICY wall_photos_public_select
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'wall-photos');

DROP POLICY IF EXISTS wall_photos_public_insert ON storage.objects;
CREATE POLICY wall_photos_public_insert
  ON storage.objects
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    bucket_id = 'wall-photos'
    AND lower(storage.extension(name)) IN ('jpg', 'jpeg', 'png', 'webp', 'gif')
  );

DROP POLICY IF EXISTS wall_photos_public_update ON storage.objects;
DROP POLICY IF EXISTS wall_photos_public_delete ON storage.objects;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.posts) THEN
    INSERT INTO public.posts (author_name, body, image_url, created_at)
    VALUES
      (
        'Nur Fathur Rachman',
        'Welcome to my wall. Leave a short note, say hello, or drop a photo if you pass by. Keeping this corner simple like the old profile pages.',
        NULL,
        now() - interval '6 hours 42 minutes'
      ),
      (
        'Rizky Pratama',
        'Still remember staying late in the Bangkalan lab fixing database schemas before demo day. Good to see you putting a clean public wall back online.',
        NULL,
        now() - interval '5 hours 15 minutes'
      ),
      (
        'Dina Kartika',
        'Stopped by from Surabaya. Rain finally cooled down the afternoon here, perfect weather for black coffee and catching up on side projects.',
        NULL,
        now() - interval '3 hours 48 minutes'
      ),
      (
        'Bagas Santoso',
        'Checked your GitHub earlier today. Let me know when you are free this weekend if you want to grab kopi susu near Tunjungan.',
        NULL,
        now() - interval '2 hours 10 minutes'
      ),
      (
        'Nadia Putri',
        'Love how readable this feels compared to modern feeds. No algorithms, no clutter, just reverse-chronological notes.',
        NULL,
        now() - interval '38 minutes'
      );
  END IF;
END
$$;
