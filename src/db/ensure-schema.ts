import { sqlClient } from "@/db";

const statements = [
  `CREATE TABLE IF NOT EXISTS departments (
    id serial PRIMARY KEY,
    name text NOT NULL UNIQUE,
    code text NOT NULL UNIQUE,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS users (
    id serial PRIMARY KEY,
    name text NOT NULL,
    email text NOT NULL UNIQUE,
    password_hash text NOT NULL,
    role text NOT NULL,
    title text,
    entity text,
    department_id integer REFERENCES departments(id) ON DELETE SET NULL,
    must_change_password boolean NOT NULL DEFAULT true,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS must_change_password boolean NOT NULL DEFAULT true`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS entity text`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url text`,
  `CREATE INDEX IF NOT EXISTS users_department_idx ON users (department_id)`,
  `CREATE TABLE IF NOT EXISTS spv_departments (
    id serial PRIMARY KEY,
    spv_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    department_id integer NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
    CONSTRAINT spv_departments_spv_department_unique UNIQUE (spv_id, department_id)
  )`,
  `CREATE TABLE IF NOT EXISTS kpi_definitions (
    id serial PRIMARY KEY,
    scope text NOT NULL,
    role_group text NOT NULL,
    entity text,
    pilar text,
    department text,
    name text NOT NULL,
    target_text text NOT NULL,
    target_value numeric(14, 2) NOT NULL,
    scoring_type text NOT NULL,
    weight numeric(6, 2) NOT NULL,
    sort_order integer NOT NULL DEFAULT 0,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `ALTER TABLE kpi_definitions ADD COLUMN IF NOT EXISTS entity text`,
  `ALTER TABLE kpi_definitions DROP CONSTRAINT IF EXISTS kpi_definitions_scope_group_name_unique`,
  `CREATE UNIQUE INDEX IF NOT EXISTS kpi_definitions_scope_group_entity_name_unique ON kpi_definitions (scope, role_group, coalesce(entity, ''), name)`,
  `CREATE INDEX IF NOT EXISTS kpi_definitions_scope_idx ON kpi_definitions (scope)`,
  `CREATE INDEX IF NOT EXISTS kpi_definitions_group_idx ON kpi_definitions (role_group)`,
  `CREATE TABLE IF NOT EXISTS tasks (
    id serial PRIMARY KEY,
    title text NOT NULL,
    description text,
    status text NOT NULL DEFAULT 'todo',
    priority text NOT NULL DEFAULT 'medium',
    department_id integer NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
    assignee_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    creator_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    week integer NOT NULL,
    day_of_week integer NOT NULL,
    due_date date NOT NULL,
    notes text,
    evidence_url text,
    submitted_at timestamptz,
    reviewed_at timestamptz,
    reviewer_id integer REFERENCES users(id) ON DELETE SET NULL,
    quality_score integer,
    on_time boolean,
    feedback text,
    kpi_definition_id integer REFERENCES kpi_definitions(id) ON DELETE SET NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  )`,
  `ALTER TABLE tasks ADD COLUMN IF NOT EXISTS kpi_definition_id integer REFERENCES kpi_definitions(id) ON DELETE SET NULL`,
  `ALTER TABLE tasks ADD COLUMN IF NOT EXISTS proof_link text`,
  `ALTER TABLE tasks ADD COLUMN IF NOT EXISTS evidence_file_name text`,
  `ALTER TABLE tasks ADD COLUMN IF NOT EXISTS evidence_file_url text`,
  `ALTER TABLE tasks ADD COLUMN IF NOT EXISTS review_attachment_name text`,
  `ALTER TABLE tasks ADD COLUMN IF NOT EXISTS review_attachment_url text`,
  `CREATE INDEX IF NOT EXISTS tasks_assignee_idx ON tasks (assignee_id)`,
  `CREATE INDEX IF NOT EXISTS tasks_department_idx ON tasks (department_id)`,
  `CREATE INDEX IF NOT EXISTS tasks_week_idx ON tasks (week)`,
  `CREATE INDEX IF NOT EXISTS tasks_status_idx ON tasks (status)`,
  `CREATE INDEX IF NOT EXISTS tasks_kpi_definition_idx ON tasks (kpi_definition_id)`,
  `CREATE TABLE IF NOT EXISTS kpi_entries (
    id serial PRIMARY KEY,
    kpi_definition_id integer NOT NULL REFERENCES kpi_definitions(id) ON DELETE CASCADE,
    period_month text NOT NULL,
    user_id integer REFERENCES users(id) ON DELETE CASCADE,
    actual_value numeric(14, 2),
    score numeric(6, 2),
    status text NOT NULL DEFAULT 'EMPTY',
    na_reason text,
    evidence_note text,
    evidence_url text,
    input_by_id integer NOT NULL REFERENCES users(id),
    updated_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS kpi_entries_definition_idx ON kpi_entries (kpi_definition_id)`,
  `CREATE INDEX IF NOT EXISTS kpi_entries_period_idx ON kpi_entries (period_month)`,
  `CREATE INDEX IF NOT EXISTS kpi_entries_user_idx ON kpi_entries (user_id)`,
  `CREATE TABLE IF NOT EXISTS department_announcements (
    id serial PRIMARY KEY,
    title text NOT NULL,
    content text NOT NULL,
    department_id integer REFERENCES departments(id) ON DELETE SET NULL,
    author_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS department_announcements_department_idx ON department_announcements (department_id)`,
  `CREATE INDEX IF NOT EXISTS department_announcements_created_idx ON department_announcements (created_at)`,
];

export async function ensureSchema(): Promise<void> {
  for (const statement of statements) {
    await sqlClient(statement);
  }
}
