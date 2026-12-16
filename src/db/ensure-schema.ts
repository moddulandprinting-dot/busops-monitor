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
    department_id integer REFERENCES departments(id) ON DELETE SET NULL,
    must_change_password boolean NOT NULL DEFAULT true,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS must_change_password boolean NOT NULL DEFAULT true`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true`,
  `CREATE INDEX IF NOT EXISTS users_department_idx ON users (department_id)`,
  `CREATE TABLE IF NOT EXISTS spv_departments (
    id serial PRIMARY KEY,
    spv_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    department_id integer NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
    CONSTRAINT spv_departments_spv_department_unique UNIQUE (spv_id, department_id)
  )`,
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
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS tasks_assignee_idx ON tasks (assignee_id)`,
  `CREATE INDEX IF NOT EXISTS tasks_department_idx ON tasks (department_id)`,
  `CREATE INDEX IF NOT EXISTS tasks_week_idx ON tasks (week)`,
  `CREATE INDEX IF NOT EXISTS tasks_status_idx ON tasks (status)`,
];

export async function ensureSchema(): Promise<void> {
  for (const statement of statements) {
    await sqlClient(statement);
  }
}
