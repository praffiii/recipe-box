-- The family's recipes. Emails come from the verified Cloudflare Access token.

create table member (
  email text primary key,
  -- The name the family sees in greetings and bylines, picked on the first visit.
  name text not null check (length(name) between 1 and 30),
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

create table recipe (
  id text primary key,
  title text not null check (length(title) > 0),
  -- One free-text field in the recipe text format (docs/specs, "Recipe text format").
  text text not null default '',
  created_by text not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  -- Soft delete: "Baru dihapus" lists rows where deleted_at is set.
  deleted_at text,
  deleted_by text
);

create table recipe_photo (
  id text primary key,
  recipe_id text not null references recipe (id) on delete cascade,
  r2_key text not null unique,
  position integer not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

create index recipe_photo_by_recipe on recipe_photo (recipe_id, position);

create table recipe_favorite (
  recipe_id text not null references recipe (id) on delete cascade,
  email text not null,
  primary key (recipe_id, email)
);
