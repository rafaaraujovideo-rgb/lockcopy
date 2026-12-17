-- Run after 0031, as a separate SQL Editor execution BEFORE 0033.
-- PostgreSQL requires committing a new enum value before using it.
alter type public.org_role add value if not exists 'admin';
