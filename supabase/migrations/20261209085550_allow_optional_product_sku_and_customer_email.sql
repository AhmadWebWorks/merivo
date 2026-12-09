-- SKU and customer email are optional. NULL values preserve the workspace-level
-- uniqueness constraint without allowing only one blank value.
alter table public.products alter column sku drop not null;
alter table public.customers alter column email drop not null;
