-- Adds the admin role and the admin/admin account to an existing database; safe to run more than once.
-- db/seed.sql already contains both for a fresh database.
ALTER TABLE public.student ADD COLUMN IF NOT EXISTS is_admin boolean DEFAULT false NOT NULL;

INSERT INTO public.student (student_id, first_name, last_name, password, username, is_admin)
SELECT (SELECT COALESCE(MAX(student_id), 0) + 1 FROM public.student), 'Admin', 'Habico', 'admin', 'admin', true
WHERE NOT EXISTS (SELECT 1 FROM public.student WHERE username = 'admin');
