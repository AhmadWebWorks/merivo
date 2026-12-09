-- Core Merivo multi-tenant schema. Reconstructed from the verified live schema.

create table public."activity_logs" (
  "id" uuid default gen_random_uuid() not null,
  "workspace_id" uuid not null,
  "actor_id" uuid,
  "type" text not null,
  "message" text not null,
  "created_at" timestamp with time zone default now() not null,
  constraint "activity_logs_type_check" CHECK ((type = ANY (ARRAY['order'::text, 'product'::text, 'inventory'::text, 'customer'::text, 'settings'::text, 'system'::text]))),
  constraint "activity_logs_pkey" PRIMARY KEY (id)
);

create table public."categories" (
  "id" uuid default gen_random_uuid() not null,
  "workspace_id" uuid not null,
  "name" text not null,
  "created_at" timestamp with time zone default now() not null,
  constraint "categories_name_check" CHECK (((char_length(TRIM(BOTH FROM name)) >= 2) AND (char_length(TRIM(BOTH FROM name)) <= 80))),
  constraint "categories_pkey" PRIMARY KEY (id),
  constraint "categories_id_workspace_id_key" UNIQUE (id, workspace_id),
  constraint "categories_workspace_id_name_key" UNIQUE (workspace_id, name)
);

create table public."customers" (
  "id" uuid default gen_random_uuid() not null,
  "workspace_id" uuid not null,
  "name" text not null,
  "email" text not null,
  "phone" text default ''::text not null,
  "company" text default ''::text not null,
  "city" text default ''::text not null,
  "country" text default ''::text not null,
  "segment" text default 'retail'::text not null,
  "notes" text default ''::text not null,
  "created_at" timestamp with time zone default now() not null,
  "updated_at" timestamp with time zone default now() not null,
  constraint "customers_name_check" CHECK (((char_length(TRIM(BOTH FROM name)) >= 1) AND (char_length(TRIM(BOTH FROM name)) <= 180))),
  constraint "customers_segment_check" CHECK ((segment = ANY (ARRAY['retail'::text, 'wholesale'::text, 'vip'::text]))),
  constraint "customers_pkey" PRIMARY KEY (id),
  constraint "customers_id_workspace_id_key" UNIQUE (id, workspace_id),
  constraint "customers_workspace_id_email_key" UNIQUE (workspace_id, email)
);

create table public."order_items" (
  "id" uuid default gen_random_uuid() not null,
  "workspace_id" uuid not null,
  "order_id" uuid not null,
  "product_id" uuid,
  "name" text not null,
  "sku" text default ''::text not null,
  "price" numeric(14,2) not null,
  "quantity" integer not null,
  "created_at" timestamp with time zone default now() not null,
  constraint "order_items_price_check" CHECK ((price >= (0)::numeric)),
  constraint "order_items_quantity_check" CHECK ((quantity > 0)),
  constraint "order_items_pkey" PRIMARY KEY (id)
);

create table public."orders" (
  "id" uuid default gen_random_uuid() not null,
  "workspace_id" uuid not null,
  "number" text not null,
  "customer_id" uuid,
  "status" text default 'pending'::text not null,
  "channel" text default 'online'::text not null,
  "total" numeric(14,2) default 0 not null,
  "notes" text default ''::text not null,
  "created_at" timestamp with time zone default now() not null,
  "updated_at" timestamp with time zone default now() not null,
  constraint "orders_channel_check" CHECK ((channel = ANY (ARRAY['online'::text, 'wholesale'::text, 'in-store'::text]))),
  constraint "orders_status_check" CHECK ((status = ANY (ARRAY['pending'::text, 'processing'::text, 'shipped'::text, 'delivered'::text, 'cancelled'::text]))),
  constraint "orders_total_check" CHECK ((total >= (0)::numeric)),
  constraint "orders_pkey" PRIMARY KEY (id),
  constraint "orders_id_workspace_id_key" UNIQUE (id, workspace_id),
  constraint "orders_workspace_id_number_key" UNIQUE (workspace_id, number)
);

create table public."products" (
  "id" uuid default gen_random_uuid() not null,
  "workspace_id" uuid not null,
  "sku" text not null,
  "name" text not null,
  "category_id" uuid,
  "category_name" text default ''::text not null,
  "price" numeric(14,2) default 0 not null,
  "cost" numeric(14,2) default 0 not null,
  "stock" integer default 0 not null,
  "reorder_level" integer default 0 not null,
  "status" text default 'active'::text not null,
  "description" text default ''::text not null,
  "created_at" timestamp with time zone default now() not null,
  "updated_at" timestamp with time zone default now() not null,
  constraint "products_cost_check" CHECK ((cost >= (0)::numeric)),
  constraint "products_name_check" CHECK (((char_length(TRIM(BOTH FROM name)) >= 1) AND (char_length(TRIM(BOTH FROM name)) <= 180))),
  constraint "products_price_check" CHECK ((price >= (0)::numeric)),
  constraint "products_reorder_level_check" CHECK ((reorder_level >= 0)),
  constraint "products_status_check" CHECK ((status = ANY (ARRAY['active'::text, 'draft'::text, 'archived'::text]))),
  constraint "products_stock_check" CHECK ((stock >= 0)),
  constraint "products_pkey" PRIMARY KEY (id),
  constraint "products_id_workspace_id_key" UNIQUE (id, workspace_id),
  constraint "products_workspace_id_sku_key" UNIQUE (workspace_id, sku)
);

create table public."profiles" (
  "id" uuid not null,
  "full_name" text default ''::text not null,
  "created_at" timestamp with time zone default now() not null,
  "updated_at" timestamp with time zone default now() not null,
  constraint "profiles_pkey" PRIMARY KEY (id)
);

create table public."stock_movements" (
  "id" uuid default gen_random_uuid() not null,
  "workspace_id" uuid not null,
  "product_id" uuid,
  "change" integer not null,
  "resulting_stock" integer not null,
  "reason" text default ''::text not null,
  "created_at" timestamp with time zone default now() not null,
  constraint "stock_movements_change_check" CHECK ((change <> 0)),
  constraint "stock_movements_resulting_stock_check" CHECK ((resulting_stock >= 0)),
  constraint "stock_movements_pkey" PRIMARY KEY (id)
);

create table public."workspace_memberships" (
  "id" uuid default gen_random_uuid() not null,
  "workspace_id" uuid not null,
  "user_id" uuid not null,
  "role" text default 'member'::text not null,
  "created_at" timestamp with time zone default now() not null,
  constraint "workspace_memberships_role_check" CHECK ((role = ANY (ARRAY['owner'::text, 'admin'::text, 'member'::text]))),
  constraint "workspace_memberships_pkey" PRIMARY KEY (id),
  constraint "workspace_memberships_workspace_id_user_id_key" UNIQUE (workspace_id, user_id)
);

create table public."workspaces" (
  "id" uuid default gen_random_uuid() not null,
  "name" text not null,
  "slug" text not null,
  "owner_id" uuid not null,
  "currency" text default 'USD'::text not null,
  "timezone" text default 'UTC'::text not null,
  "settings" jsonb default '{}'::jsonb not null,
  "created_at" timestamp with time zone default now() not null,
  "updated_at" timestamp with time zone default now() not null,
  constraint "workspaces_currency_check" CHECK ((currency ~ '^[A-Z]{3}$'::text)),
  constraint "workspaces_name_check" CHECK (((char_length(TRIM(BOTH FROM name)) >= 2) AND (char_length(TRIM(BOTH FROM name)) <= 120))),
  constraint "workspaces_pkey" PRIMARY KEY (id),
  constraint "workspaces_slug_key" UNIQUE (slug)
);

alter table public.profiles enable row level security;
alter table public."activity_logs" enable row level security;
alter table public."categories" enable row level security;
alter table public."customers" enable row level security;
alter table public."order_items" enable row level security;
alter table public."orders" enable row level security;
alter table public."products" enable row level security;
alter table public."stock_movements" enable row level security;
alter table public."workspace_memberships" enable row level security;
alter table public."workspaces" enable row level security;

-- Explicit Data API grants; anonymous access is revoked in a later hardening migration.
grant usage on schema public to anon, authenticated;
grant all privileges on all tables in schema public to anon, authenticated;
