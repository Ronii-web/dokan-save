-- Dokan-Save Supabase Schema for Encrypted Daily Cloud Backups
-- Run this SQL once in your Supabase SQL Editor.

CREATE TABLE IF NOT EXISTS public.cloud_backups (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id        UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    warehouse_id   TEXT NOT NULL,
    storage_path   TEXT NOT NULL UNIQUE,
    sha256_hash    TEXT NOT NULL,
    size_bytes     BIGINT NOT NULL,
    schema_version INTEGER NOT NULL DEFAULT 1,
    item_count     INTEGER NOT NULL DEFAULT 0,
    movement_count INTEGER NOT NULL DEFAULT 0,
    device_name    TEXT,
    os_platform    TEXT,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cloud_backups_user_created
    ON public.cloud_backups (user_id, created_at DESC);

ALTER TABLE public.cloud_backups ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own backup metadata" ON public.cloud_backups;
CREATE POLICY "Users manage own backup metadata"
    ON public.cloud_backups
    FOR ALL
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- Private Storage bucket for client-encrypted SQLite snapshots (.dsbak)
INSERT INTO storage.buckets (id, name, public)
VALUES ('dokan-save-backups', 'dokan-save-backups', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Private per-user backup objects" ON storage.objects;
CREATE POLICY "Private per-user backup objects"
    ON storage.objects
    FOR ALL
    USING (
        bucket_id = 'dokan-save-backups'
        AND auth.uid()::text = (storage.foldername(name))[1]
    )
    WITH CHECK (
        bucket_id = 'dokan-save-backups'
        AND auth.uid()::text = (storage.foldername(name))[1]
    );
