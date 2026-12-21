-- My Wall v3: Anonymous Auth ownership, server-enforced 1-like-per-session, and own-post deletion.
-- Idempotent migration: safe to re-run.

ALTER TABLE public.posts ADD COLUMN IF NOT EXISTS owner_id uuid NULL;
ALTER TABLE public.posts
  DROP CONSTRAINT IF EXISTS posts_author_name_len_check,
  ADD CONSTRAINT posts_author_name_len_check CHECK (char_length(regexp_replace(author_name, '^[[:space:]]+|[[:space:]]+$', '', 'g')) BETWEEN 1 AND 60),
  DROP CONSTRAINT IF EXISTS posts_body_len_check,
  ADD CONSTRAINT posts_body_len_check CHECK (char_length(regexp_replace(body, '^[[:space:]]+|[[:space:]]+$', '', 'g')) BETWEEN 1 AND 280);

CREATE INDEX IF NOT EXISTS idx_posts_owner_id
  ON public.posts (owner_id) WHERE owner_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.post_likes (
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (post_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_post_likes_user_id ON public.post_likes (user_id);

ALTER TABLE public.post_likes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.post_likes FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.post_likes TO authenticated;

DROP POLICY IF EXISTS post_likes_select_own ON public.post_likes;
CREATE POLICY post_likes_select_own
  ON public.post_likes FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.create_wall_post(
  p_author_name text,
  p_body text,
  p_image_url text DEFAULT NULL,
  p_mood text DEFAULT NULL
)
RETURNS public.posts
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_author text := regexp_replace(coalesce(p_author_name, ''), '^[[:space:]]+|[[:space:]]+$', '', 'g');
  v_body text := regexp_replace(coalesce(p_body, ''), '^[[:space:]]+|[[:space:]]+$', '', 'g');
  v_image_url text := NULLIF(regexp_replace(coalesce(p_image_url, ''), '^[[:space:]]+|[[:space:]]+$', '', 'g'), '');
  v_mood text := NULLIF(lower(regexp_replace(coalesce(p_mood, ''), '^[[:space:]]+|[[:space:]]+$', '', 'g')), '');
  v_post public.posts;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required to publish a post' USING ERRCODE = '42501'; END IF;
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

  INSERT INTO public.posts (author_name, body, image_url, mood, owner_id, created_at)
  VALUES (v_author, v_body, v_image_url, v_mood, v_uid, now())
  RETURNING * INTO v_post;
  RETURN v_post;
END;
$$;

REVOKE ALL ON FUNCTION public.create_wall_post(text, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_wall_post(text, text, text, text) TO authenticated;

DROP FUNCTION IF EXISTS public.like_wall_post(uuid, integer);

CREATE OR REPLACE FUNCTION public.toggle_wall_post_like(p_post_id uuid)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_post public.posts;
  v_liked boolean;
  v_delta integer;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required to like a post' USING ERRCODE = '42501'; END IF;

  SELECT * INTO v_post FROM public.posts WHERE id = p_post_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Post not found' USING ERRCODE = 'P0002'; END IF;

  IF EXISTS (SELECT 1 FROM public.post_likes WHERE post_id = p_post_id AND user_id = v_uid) THEN
    DELETE FROM public.post_likes WHERE post_id = p_post_id AND user_id = v_uid;
    v_liked := false;
    v_delta := -1;
  ELSE
    INSERT INTO public.post_likes (post_id, user_id) VALUES (p_post_id, v_uid);
    v_liked := true;
    v_delta := 1;
  END IF;

  UPDATE public.posts
  SET likes_count = GREATEST(0, likes_count + v_delta)
  WHERE id = p_post_id
  RETURNING * INTO v_post;

  RETURN jsonb_build_object('post', to_jsonb(v_post), 'liked', v_liked);
END;
$$;

REVOKE ALL ON FUNCTION public.toggle_wall_post_like(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.toggle_wall_post_like(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.delete_wall_post(p_post_id uuid)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_deleted_id uuid;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required to delete a post' USING ERRCODE = '42501'; END IF;

  DELETE FROM public.posts WHERE id = p_post_id AND owner_id = v_uid RETURNING id INTO v_deleted_id;
  IF v_deleted_id IS NULL THEN RAISE EXCEPTION 'Not authorized to delete this post' USING ERRCODE = '42501'; END IF;
  RETURN v_deleted_id;
END;
$$;

REVOKE ALL ON FUNCTION public.delete_wall_post(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.delete_wall_post(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.poke_wall()
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_count integer;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required to poke the wall' USING ERRCODE = '42501'; END IF;

  INSERT INTO public.wall_meta (meta_key, poke_count, updated_at)
  VALUES ('primary', 1, now())
  ON CONFLICT (meta_key) DO UPDATE
    SET poke_count = public.wall_meta.poke_count + 1, updated_at = now()
  RETURNING poke_count INTO v_count;
  RETURN v_count;
END;
$$;

REVOKE ALL ON FUNCTION public.poke_wall() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.poke_wall() TO authenticated;

DROP POLICY IF EXISTS wall_photos_public_insert ON storage.objects;
CREATE POLICY wall_photos_public_insert
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'wall-photos'
    AND lower(storage.extension(name)) IN ('jpg', 'jpeg', 'png', 'webp', 'gif')
  );
