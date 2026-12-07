-- Junto is a friends-only listening/watch-room app. Remove retired streamer services.
-- Historical migration files remain immutable; this migration retires the active
-- chat, FX and OBS surfaces. Keep the existing player_queue and room records.
BEGIN;

-- No incoming chat requests: manual friend submissions no longer need a
-- globally shared broadcaster cooldown. Keep every room's music queue intact.
DROP TRIGGER IF EXISTS enforce_chat_request_cooldown_on_insert ON public.player_queue;
DROP FUNCTION IF EXISTS public.enforce_chat_request_cooldown();

-- Retire public chat history and moderation/voting data, which are no longer
-- part of the product. No other live feature reads these tables.
DROP TABLE IF EXISTS public.chat_messages CASCADE;
DROP TABLE IF EXISTS public.chat_request_cooldowns CASCADE;
DROP TABLE IF EXISTS public.queue_votes CASCADE;

-- Invalidate the anonymous OBS-read API and legacy broadcaster controls.
DROP FUNCTION IF EXISTS public.get_obs_player_state(text);

-- Disable public access to former effect uploads without silently deleting
-- uploaded files. Storage owners can audit/purge the now-private bucket later.
DROP POLICY IF EXISTS "fx storage upload" ON storage.objects;
DROP POLICY IF EXISTS "fx storage removal" ON storage.objects;
DROP POLICY IF EXISTS "fx storage listing" ON storage.objects;
UPDATE storage.buckets SET public = false WHERE id = 'fx-media';

-- Remove FX effect records, their secret keys and all callable RPC endpoints.
DROP TABLE IF EXISTS public.fx_events CASCADE;
DROP TABLE IF EXISTS public.fx_effects CASCADE;
DROP TABLE IF EXISTS public.fx_settings CASCADE;
DROP TABLE IF EXISTS public.fx_members CASCADE;
DROP TABLE IF EXISTS public.fx_owner CASCADE;

DROP FUNCTION IF EXISTS public.fx_fire(uuid);
DROP FUNCTION IF EXISTS public.fx_command(text);
DROP FUNCTION IF EXISTS public.fx_overlay_poll(text,bigint);
DROP FUNCTION IF EXISTS public.fx_rotate_token();
DROP FUNCTION IF EXISTS public.fx_set_member(text,boolean);
DROP FUNCTION IF EXISTS public.fx_claim_owner();
DROP FUNCTION IF EXISTS public.fx_is_allowed();
DROP FUNCTION IF EXISTS public.fx_is_admin();

-- The core app settings row stays: create_streamer_room still uses it internally
-- for compatibility with existing room links until the room schema is migrated.
ALTER TABLE public.app_settings DROP COLUMN IF EXISTS obs_token;
ALTER TABLE public.app_settings DROP COLUMN IF EXISTS obs_volume;
ALTER TABLE public.app_settings DROP COLUMN IF EXISTS obs_muted;
ALTER TABLE public.app_settings DROP COLUMN IF EXISTS streamer_preferences;
ALTER TABLE public.app_settings DROP COLUMN IF EXISTS blocked_usernames;

-- Create a neutral default room without removing historical music queues.
INSERT INTO public.streamer_rooms(slug) VALUES ('lobby') ON CONFLICT DO NOTHING;
INSERT INTO public.app_settings(room_slug) VALUES ('lobby') ON CONFLICT (room_slug) DO NOTHING;

COMMIT;
