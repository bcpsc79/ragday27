-- A picture for each product, shown on the join form and the order summary.
-- Holds the public address of an uploaded file, or null for the default design.
alter table public.products add column if not exists image_url text;
