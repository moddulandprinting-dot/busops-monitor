import { sql } from "drizzle-orm";
import {
  boolean,
  date,
  index,
  integer,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
  unique,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import type {
  BusinessEntity,
  KpiEntryStatus,
  KpiScoringType,
  KpiScope,
  Role,
  TaskPriority,
  TaskStatus,
} from "../lib/constants";

export const departments = pgTable("departments", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  code: text("code").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const users = pgTable(
  "users",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    role: text("role").$type<Role>().notNull(),
    title: text("title"),
    entity: text("entity").$type<BusinessEntity>(),
    departmentId: integer("department_id").references(() => departments.id, {
      onDelete: "set null",
    }),
    mustChangePassword: boolean("must_change_password")
      .notNull()
      .default(true),
    isActive: boolean("is_active").notNull().default(true),
    avatarUrl: text("avatar_url"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("users_department_idx").on(table.departmentId)],
);

export const spvDepartments = pgTable(
  "spv_departments",
  {
    id: serial("id").primaryKey(),
    spvId: integer("spv_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    departmentId: integer("department_id")
      .notNull()
      .references(() => departments.id, { onDelete: "cascade" }),
  },
  (table) => [
    unique("spv_departments_spv_department_unique").on(
      table.spvId,
      table.departmentId,
    ),
  ],
);

export const kpiDefinitions = pgTable(
  "kpi_definitions",
  {
    id: serial("id").primaryKey(),
    scope: text("scope").$type<KpiScope>().notNull(),
    roleGroup: text("role_group").notNull(),
    entity: text("entity").$type<BusinessEntity>(),
    pilar: text("pilar"),
    department: text("department"),
    name: text("name").notNull(),
    targetText: text("target_text").notNull(),
    targetValue: numeric("target_value", { precision: 14, scale: 2 }).notNull(),
    scoringType: text("scoring_type").$type<KpiScoringType>().notNull(),
    weight: numeric("weight", { precision: 6, scale: 2 }).notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("kpi_definitions_scope_group_entity_name_unique").on(
      table.scope,
      table.roleGroup,
      sql`coalesce(${table.entity}, '')`,
      table.name,
    ),
    index("kpi_definitions_scope_idx").on(table.scope),
    index("kpi_definitions_group_idx").on(table.roleGroup),
  ],
);

export const tasks = pgTable(
  "tasks",
  {
    id: serial("id").primaryKey(),
    title: text("title").notNull(),
    description: text("description"),
    status: text("status").$type<TaskStatus>().notNull().default("todo"),
    priority: text("priority").$type<TaskPriority>().notNull().default("medium"),
    departmentId: integer("department_id")
      .notNull()
      .references(() => departments.id, { onDelete: "cascade" }),
    assigneeId: integer("assignee_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    creatorId: integer("creator_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    week: integer("week").notNull(),
    dayOfWeek: integer("day_of_week").notNull(),
    dueDate: date("due_date", { mode: "string" }).notNull(),
    notes: text("notes"),
    evidenceUrl: text("evidence_url"),
    proofLink: text("proof_link"),
    evidenceFileName: text("evidence_file_name"),
    evidenceFileUrl: text("evidence_file_url"),
    reviewAttachmentName: text("review_attachment_name"),
    reviewAttachmentUrl: text("review_attachment_url"),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    reviewerId: integer("reviewer_id").references(() => users.id, {
      onDelete: "set null",
    }),
    qualityScore: integer("quality_score"),
    onTime: boolean("on_time"),
    feedback: text("feedback"),
    kpiDefinitionId: integer("kpi_definition_id").references(
      () => kpiDefinitions.id,
      { onDelete: "set null" },
    ),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("tasks_assignee_idx").on(table.assigneeId),
    index("tasks_department_idx").on(table.departmentId),
    index("tasks_week_idx").on(table.week),
    index("tasks_status_idx").on(table.status),
    index("tasks_kpi_definition_idx").on(table.kpiDefinitionId),
  ],
);

export const kpiEntries = pgTable(
  "kpi_entries",
  {
    id: serial("id").primaryKey(),
    kpiDefinitionId: integer("kpi_definition_id")
      .notNull()
      .references(() => kpiDefinitions.id, { onDelete: "cascade" }),
    periodMonth: text("period_month").notNull(),
    userId: integer("user_id").references(() => users.id, {
      onDelete: "cascade",
    }),
    actualValue: numeric("actual_value", { precision: 14, scale: 2 }),
    score: numeric("score", { precision: 6, scale: 2 }),
    status: text("status").$type<KpiEntryStatus>().notNull().default("EMPTY"),
    naReason: text("na_reason"),
    evidenceNote: text("evidence_note"),
    evidenceUrl: text("evidence_url"),
    inputById: integer("input_by_id")
      .notNull()
      .references(() => users.id),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("kpi_entries_definition_idx").on(table.kpiDefinitionId),
    index("kpi_entries_period_idx").on(table.periodMonth),
    index("kpi_entries_user_idx").on(table.userId),
  ],
);

export const departmentAnnouncements = pgTable(
  "department_announcements",
  {
    id: serial("id").primaryKey(),
    title: text("title").notNull(),
    content: text("content").notNull(),
    departmentId: integer("department_id").references(() => departments.id, {
      onDelete: "set null",
    }),
    authorId: integer("author_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("department_announcements_department_idx").on(table.departmentId),
    index("department_announcements_created_idx").on(table.createdAt),
  ],
);

export type Department = typeof departments.$inferSelect;
export type User = typeof users.$inferSelect;
export type DepartmentAnnouncement = typeof departmentAnnouncements.$inferSelect;
export type Task = typeof tasks.$inferSelect;
export type NewTask = typeof tasks.$inferInsert;
export type KpiDefinitionRow = typeof kpiDefinitions.$inferSelect;
export type KpiEntryRow = typeof kpiEntries.$inferSelect;
