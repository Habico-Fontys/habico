-- Adds the admin role to an existing database and makes the admin account (admin/habico123) admin;
-- creates that account only if it is missing. Safe to run more than once. db/seed.sql already has both.
ALTER TABLE public.student ADD COLUMN IF NOT EXISTS is_admin boolean DEFAULT false NOT NULL;

UPDATE public.student SET is_admin = true WHERE username = 'admin';

INSERT INTO public.student (student_id, first_name, last_name, password, username, is_admin)
SELECT (SELECT COALESCE(MAX(student_id), 0) + 1 FROM public.student), 'Admin', 'Habico', 'habico123', 'admin', true
WHERE NOT EXISTS (SELECT 1 FROM public.student WHERE username = 'admin');
