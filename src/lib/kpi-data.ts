import { and, asc, eq, inArray, isNull, or } from "drizzle-orm";

import { db } from "@/db";
import {
  departments,
  kpiDefinitions,
  kpiEntries,
  spvDepartments,
  users,
  type KpiDefinitionRow,
  type KpiEntryRow,
} from "@/db/schema";
import { getScopedDepartmentIds } from "@/lib/access";
import type { SessionUser } from "@/lib/auth";
import {
  DEFAULT_KPI_PERIOD,
  type BusinessEntity,
  type KpiEntryStatus,
  type KpiScoringType,
  type KpiScope,
  type Role,
} from "@/lib/constants";
import {
  summarizeKpiScorecard,
  type KpiDefinitionInput,
  type KpiEntryInput,
  type KpiScorecardSummary,
} from "@/lib/kpi-v2";

const PERIOD_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

export function normalizePeriodMonth(
  value: string | null | undefined,
  fallback = DEFAULT_KPI_PERIOD,
): string {
  const trimmed = value?.trim() ?? "";
  return PERIOD_PATTERN.test(trimmed) ? trimmed : fallback;
}

export function isValidPeriodMonth(value: string): boolean {
  return PERIOD_PATTERN.test(value);
}

export function formatPeriodLabel(periodMonth: string): string {
  const [year, month] = periodMonth.split("-").map(Number);
  if (!year || !month) return periodMonth;
  return new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, 1)));
}

function normalizeDefinition(row: KpiDefinitionRow): KpiDefinitionInput {
  return {
    id: row.id,
    scope: row.scope,
    roleGroup: row.roleGroup,
    entity: (row.entity as BusinessEntity | null) ?? null,
    pilar: row.pilar,
    department: row.department,
    name: row.name,
    targetText: row.targetText,
    targetValue: Number(row.targetValue),
    scoringType: row.scoringType as KpiScoringType,
    weight: Number(row.weight),
    sortOrder: row.sortOrder,
  };
}

function normalizeEntry(row: KpiEntryRow): KpiEntryInput {
  return {
    id: row.id,
    kpiDefinitionId: row.kpiDefinitionId,
    periodMonth: row.periodMonth,
    userId: row.userId,
    actualValue: row.actualValue === null ? null : Number(row.actualValue),
    score: row.score === null ? null : Number(row.score),
    status: row.status as KpiEntryStatus,
    naReason: row.naReason,
    evidenceNote: row.evidenceNote,
    evidenceUrl: row.evidenceUrl,
    inputById: row.inputById,
    updatedAt: row.updatedAt,
  };
}

export async function getKpiDefinitions(
  scope?: KpiScope,
): Promise<KpiDefinitionInput[]> {
  const rows = scope
    ? await db
        .select()
        .from(kpiDefinitions)
        .where(eq(kpiDefinitions.scope, scope))
        .orderBy(
          asc(kpiDefinitions.roleGroup),
          asc(kpiDefinitions.sortOrder),
          asc(kpiDefinitions.id),
        )
    : await db
        .select()
        .from(kpiDefinitions)
        .orderBy(
          asc(kpiDefinitions.scope),
          asc(kpiDefinitions.roleGroup),
          asc(kpiDefinitions.sortOrder),
          asc(kpiDefinitions.id),
        );

  return rows.map(normalizeDefinition);
}

export async function getKpiDefinitionById(
  id: number,
): Promise<KpiDefinitionInput | null> {
  const [row] = await db
    .select()
    .from(kpiDefinitions)
    .where(eq(kpiDefinitions.id, id))
    .limit(1);
  return row ? normalizeDefinition(row) : null;
}

export async function getKpiEntriesForPeriod(
  periodMonth: string,
  options: {
    definitionIds?: number[];
    userIds?: number[];
    departmentOnly?: boolean;
  } = {},
): Promise<KpiEntryInput[]> {
  if (options.definitionIds && options.definitionIds.length === 0) return [];
  if (options.userIds && options.userIds.length === 0) return [];

  const conditions = [eq(kpiEntries.periodMonth, periodMonth)];
  if (options.definitionIds) {
    conditions.push(inArray(kpiEntries.kpiDefinitionId, options.definitionIds));
  }
  if (options.userIds) {
    conditions.push(inArray(kpiEntries.userId, options.userIds));
  }
  if (options.departmentOnly) {
    conditions.push(isNull(kpiEntries.userId));
  }

  const rows = await db
    .select()
    .from(kpiEntries)
    .where(and(...conditions))
    .orderBy(asc(kpiEntries.id));

  return rows.map(normalizeEntry);
}

export async function getDepartmentScorecard(periodMonth: string): Promise<{
  month: string;
  definitions: KpiDefinitionInput[];
  summary: KpiScorecardSummary;
}> {
  const definitions = await getKpiDefinitions("DEPARTMENT");
  const entries =
    definitions.length > 0
      ? await getKpiEntriesForPeriod(periodMonth, {
          definitionIds: definitions.map((definition) => definition.id),
          departmentOnly: true,
        })
      : [];

  return {
    month: periodMonth,
    definitions,
    summary: summarizeKpiScorecard(definitions, entries),
  };
}

export type KpiUser = {
  id: number;
  name: string;
  email: string;
  role: Role;
  title: string | null;
  entity: BusinessEntity | null;
  departmentId: number | null;
  departmentName: string | null;
  managedDepartmentNames: string[];
  scopeLabel: string;
  roleGroup: string | null;
  isActive: boolean;
  avatarUrl: string | null;
};

type RawKpiUserRow = {
  id: number;
  name: string;
  email: string;
  role: Role;
  title: string | null;
  entity: BusinessEntity | null;
  departmentId: number | null;
  departmentName: string | null;
  isActive: boolean;
  avatarUrl: string | null;
};

const STAFF_GROUP_BY_DEPARTMENT: Record<string, string> = {
  finance: "STAFF_FINANCE",
  accounting: "STAFF_ACCOUNTING",
  tax: "STAFF_TAX",
  warehouse: "STAFF_WAREHOUSE",
};

function normalizeDepartmentName(name: string): string {
  return name.trim().toLowerCase();
}

export function resolveKpiRoleGroup(input: {
  role: Role;
  departmentName?: string | null;
  managedDepartmentNames?: string[];
  entity?: BusinessEntity | null;
}): string | null {
  if (input.role === "HOD") return null;

  const managed = (input.managedDepartmentNames ?? [])
    .map(normalizeDepartmentName)
    .filter(Boolean);

  if (input.role === "SPV") {
    const names =
      managed.length > 0
        ? managed
        : input.departmentName
          ? [normalizeDepartmentName(input.departmentName)]
          : [];
    if (names.length === 0) return null;
    const group = names.every((name) => name.includes("warehouse"))
      ? "SPV_WAREHOUSE"
      : "SPV_FINANCE";

    // Mapping mempertimbangkan role + department + entity (v2.0 R3).
    // Finance Supervisor dipisah per entitas AEI/EPIC; Warehouse Supervisor = EPIC.
    if (group === "SPV_FINANCE") {
      if (input.entity === "AEI" || input.entity === "EPIC") return group;
      // Fallback aman: tanpa entity, tetap SPV_FINANCE (scorecard akan dipilih
      // berdasarkan entity user bila tersedia).
      return group;
    }
    return group;
  }

  const own = input.departmentName
    ? normalizeDepartmentName(input.departmentName)
    : "";
  if (!own) return null;

  for (const [key, group] of Object.entries(STAFF_GROUP_BY_DEPARTMENT)) {
    if (own === key) return group;
  }
  for (const [key, group] of Object.entries(STAFF_GROUP_BY_DEPARTMENT)) {
    if (own.includes(key)) return group;
  }
  return null;
}

async function getManagedDepartmentNamesBySpv(
  spvIds: number[],
): Promise<Map<number, string[]>> {
  const result = new Map<number, string[]>();
  if (spvIds.length === 0) return result;

  const rows = await db
    .select({
      spvId: spvDepartments.spvId,
      name: departments.name,
    })
    .from(spvDepartments)
    .innerJoin(departments, eq(spvDepartments.departmentId, departments.id))
    .where(inArray(spvDepartments.spvId, spvIds));

  for (const row of rows) {
    const list = result.get(row.spvId) ?? [];
    list.push(row.name);
    result.set(row.spvId, list);
  }
  return result;
}

async function decorateUsers(rows: RawKpiUserRow[]): Promise<KpiUser[]> {
  const spvIds = rows
    .filter((row) => row.role === "SPV")
    .map((row) => row.id);
  const managedBySpv = await getManagedDepartmentNamesBySpv(spvIds);

  return rows.map((row) => {
    const managedDepartmentNames =
      row.role === "SPV" ? (managedBySpv.get(row.id) ?? []) : [];
    const scopeLabelBase =
      row.departmentName ??
      (managedDepartmentNames.length > 0
        ? managedDepartmentNames.join(", ")
        : "-");
    const scopeLabel =
      row.role === "SPV" && row.entity
        ? `${scopeLabelBase} · ${row.entity}`
        : scopeLabelBase;

    return {
      ...row,
      entity: (row.entity as BusinessEntity | null) ?? null,
      managedDepartmentNames,
      scopeLabel,
      roleGroup: resolveKpiRoleGroup({
        role: row.role,
        departmentName: row.departmentName,
        managedDepartmentNames,
        entity: (row.entity as BusinessEntity | null) ?? null,
      }),
    };
  });
}

const userSelectColumns = {
  id: users.id,
  name: users.name,
  email: users.email,
  role: users.role,
  title: users.title,
  entity: users.entity,
  departmentId: users.departmentId,
  departmentName: departments.name,
  isActive: users.isActive,
  avatarUrl: users.avatarUrl,
};

export async function getKpiUserById(id: number): Promise<KpiUser | null> {
  const [row] = await db
    .select(userSelectColumns)
    .from(users)
    .leftJoin(departments, eq(users.departmentId, departments.id))
    .where(eq(users.id, id))
    .limit(1);
  if (!row) return null;
  const [decorated] = await decorateUsers([row]);
  return decorated ?? null;
}

export async function getKpiIndividualUsers(
  currentUser: SessionUser,
): Promise<KpiUser[]> {
  if (currentUser.role === "STAFF") {
    const [row] = await db
      .select(userSelectColumns)
      .from(users)
      .leftJoin(departments, eq(users.departmentId, departments.id))
      .where(eq(users.id, currentUser.id))
      .limit(1);
    return row ? decorateUsers([row]) : [];
  }

  if (currentUser.role === "SPV") {
    const managedDepartmentIds = await getScopedDepartmentIds(currentUser);
    const staffQuery: Promise<RawKpiUserRow[]> =
      managedDepartmentIds.length > 0
        ? db
            .select(userSelectColumns)
            .from(users)
            .leftJoin(departments, eq(users.departmentId, departments.id))
            .where(
              and(
                eq(users.role, "STAFF"),
                eq(users.isActive, true),
                inArray(users.departmentId, managedDepartmentIds),
              ),
            )
            .orderBy(asc(departments.name), asc(users.name))
        : Promise.resolve([]);

    // Self-row dan staff-row tidak saling bergantung -> jalankan paralel.
    const [[selfRow], staffRows] = await Promise.all([
      db
        .select(userSelectColumns)
        .from(users)
        .leftJoin(departments, eq(users.departmentId, departments.id))
        .where(eq(users.id, currentUser.id))
        .limit(1),
      staffQuery,
    ]);

    const seen = new Set<number>();
    const rows: RawKpiUserRow[] = [];
    for (const row of [...(selfRow ? [selfRow] : []), ...staffRows]) {
      if (seen.has(row.id)) continue;
      seen.add(row.id);
      rows.push(row);
    }
    return decorateUsers(rows);
  }

  const rows = await db
    .select(userSelectColumns)
    .from(users)
    .leftJoin(departments, eq(users.departmentId, departments.id))
    .where(
      or(
        and(eq(users.role, "SPV"), eq(users.isActive, true)),
        and(eq(users.role, "STAFF"), eq(users.isActive, true)),
      ),
    )
    .orderBy(asc(users.role), asc(departments.name), asc(users.name));

  return decorateUsers(rows);
}

export type IndividualScorecard = {
  user: KpiUser;
  definitions: KpiDefinitionInput[];
  summary: KpiScorecardSummary;
};

function definitionMatchesUser(
  definition: KpiDefinitionInput,
  user: Pick<KpiUser, "roleGroup" | "entity">,
): boolean {
  if (!user.roleGroup || definition.roleGroup !== user.roleGroup) return false;
  // Definisi ber-entity (mis. SPV Finance AEI/EPIC) hanya cocok untuk user entity yang sama.
  if (definition.entity) return definition.entity === user.entity;
  // Definisi tanpa entity (staff/dept-individual umum) cocok berdasarkan roleGroup saja.
  return true;
}

export async function getIndividualScorecards(
  periodMonth: string,
  targetUsers: KpiUser[],
): Promise<IndividualScorecard[]> {
  if (targetUsers.length === 0) return [];

  const definitions = await getKpiDefinitions("INDIVIDUAL");
  const definitionIds = definitions.map((definition) => definition.id);
  const userIds = targetUsers.map((user) => user.id);
  const entries =
    definitionIds.length > 0 && userIds.length > 0
      ? await getKpiEntriesForPeriod(periodMonth, {
          definitionIds,
          userIds,
        })
      : [];

  const entryMap = new Map<string, KpiEntryInput>();
  for (const entry of entries) {
    if (entry.userId === null) continue;
    entryMap.set(`${entry.kpiDefinitionId}:${entry.userId}`, entry);
  }

  return targetUsers.map((user) => {
    const userDefinitions = definitions.filter((definition) =>
      definitionMatchesUser(definition, user),
    );
    const userEntries = userDefinitions
      .map((definition) => entryMap.get(`${definition.id}:${user.id}`))
      .filter((entry): entry is KpiEntryInput => Boolean(entry));

    return {
      user,
      definitions: userDefinitions,
      summary: summarizeKpiScorecard(userDefinitions, userEntries),
    };
  });
}

export type IndividualRoleFilter = "all" | "SPV" | "STAFF";
export type IndividualEntityFilter = "all" | BusinessEntity;

export async function getScopedIndividualScorecards(
  currentUser: SessionUser,
  periodMonth: string,
  roleFilter: IndividualRoleFilter = "all",
  entityFilter: IndividualEntityFilter = "all",
): Promise<{
  scorecards: IndividualScorecard[];
  managedDepartmentIds: number[];
}> {
  const users = await getKpiIndividualUsers(currentUser);
  let filteredUsers = users;
  if (currentUser.role === "HOD" && roleFilter !== "all") {
    filteredUsers = filteredUsers.filter((user) => user.role === roleFilter);
  }
  if (currentUser.role === "HOD" && entityFilter !== "all") {
    filteredUsers = filteredUsers.filter((user) => user.entity === entityFilter);
  }
  const [scorecards, managedDepartmentIds] = await Promise.all([
    getIndividualScorecards(periodMonth, filteredUsers),
    currentUser.role === "SPV"
      ? getScopedDepartmentIds(currentUser)
      : Promise.resolve([]),
  ]);
  return { scorecards, managedDepartmentIds };
}

export function canInputDepartmentKpi(
  user: Pick<SessionUser, "role">,
): boolean {
  return user.role === "HOD";
}

export function canInputIndividualKpi(
  actor: Pick<SessionUser, "id" | "role">,
  target: Pick<KpiUser, "id" | "role" | "departmentId">,
  managedDepartmentIds: number[],
): boolean {
  if (actor.role === "HOD") {
    return target.role === "SPV";
  }
  if (actor.role === "SPV") {
    return (
      target.role === "STAFF" &&
      target.departmentId !== null &&
      managedDepartmentIds.includes(target.departmentId)
    );
  }
  return false;
}
