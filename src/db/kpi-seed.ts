import { sql } from "drizzle-orm";

import { db } from "@/db";
import { kpiDefinitions } from "@/db/schema";
import { ensureSchema } from "@/db/ensure-schema";

type KpiSeed = typeof kpiDefinitions.$inferInsert;

const departmentKpis: KpiSeed[] = [
  {
    scope: "DEPARTMENT",
    roleGroup: "DEPT",
    entity: null,
    pilar: "Kontrol & Standarisasi Mutu",
    department: "Tax",
    name: "Tingkat kepatuhan kewajiban perpajakan",
    targetText: "Target 100%",
    targetValue: "100",
    scoringType: "HIGHER_BETTER",
    weight: "15",
    sortOrder: 1,
  },
  {
    scope: "DEPARTMENT",
    roleGroup: "DEPT",
    entity: null,
    pilar: "Kontrol & Standarisasi Mutu",
    department: "Accounting",
    name: "Akurasi laporan keuangan",
    targetText: "Target 0 koreksi material",
    targetValue: "0",
    scoringType: "LOWER_BETTER",
    weight: "15",
    sortOrder: 2,
  },
  {
    scope: "DEPARTMENT",
    roleGroup: "DEPT",
    entity: null,
    pilar: "Kontrol & Standarisasi Mutu",
    department: "Finance",
    name: "Collection Rate",
    targetText: "Target 100%",
    targetValue: "100",
    scoringType: "HIGHER_BETTER",
    weight: "20",
    sortOrder: 3,
  },
  {
    scope: "DEPARTMENT",
    roleGroup: "DEPT",
    entity: null,
    pilar: "Kontrol & Standarisasi Mutu",
    department: "Warehouse",
    name: "Inventory Accuracy Rate",
    targetText: "Target 100%",
    targetValue: "100",
    scoringType: "HIGHER_BETTER",
    weight: "15",
    sortOrder: 4,
  },
  {
    scope: "DEPARTMENT",
    roleGroup: "DEPT",
    entity: null,
    pilar: "Penambahan Outlet",
    department: "Finance",
    name: "Outlet Capex Compliance",
    targetText: "Target <=100% plafon",
    targetValue: "100",
    scoringType: "LOWER_BETTER",
    weight: "10",
    sortOrder: 5,
  },
  {
    scope: "DEPARTMENT",
    roleGroup: "DEPT",
    entity: null,
    pilar: "Penambahan Outlet",
    department: "Warehouse",
    name: "On-Time Shipment Rate",
    targetText: "Target 100% H+1",
    targetValue: "100",
    scoringType: "HIGHER_BETTER",
    weight: "15",
    sortOrder: 6,
  },
  {
    scope: "DEPARTMENT",
    roleGroup: "DEPT",
    entity: null,
    pilar: "Kepuasan Pelanggan",
    department: "Lintas fungsi",
    name: "Kepuasan franchisee terhadap layanan Business Operations",
    targetText: "Target >95%",
    targetValue: "95",
    scoringType: "GT_95",
    weight: "10",
    sortOrder: 7,
  },
];

const spvFinanceTemplate = [
  {
    pilar: "Kontrol & Standarisasi Mutu",
    department: "Finance",
    name: "Ketepatan waktu closing laporan keuangan bulanan",
    targetText: "Target 100%",
    targetValue: "100",
    scoringType: "HIGHER_BETTER" as const,
    weight: "20",
    sortOrder: 1,
  },
  {
    pilar: "Kontrol & Standarisasi Mutu",
    department: "Tax",
    name: "Tingkat kepatuhan kewajiban perpajakan",
    targetText: "Target 100%",
    targetValue: "100",
    scoringType: "HIGHER_BETTER" as const,
    weight: "15",
    sortOrder: 2,
  },
  {
    pilar: "Kontrol & Standarisasi Mutu",
    department: "Finance",
    name: "Collection Rate",
    targetText: "Target 100%",
    targetValue: "100",
    scoringType: "HIGHER_BETTER" as const,
    weight: "20",
    sortOrder: 3,
  },
  {
    pilar: "Penambahan Outlet",
    department: "Finance",
    name: "Outlet Capex Compliance",
    targetText: "Target <=100% plafon",
    targetValue: "100",
    scoringType: "LOWER_BETTER" as const,
    weight: "15",
    sortOrder: 4,
  },
  {
    pilar: "Kontrol & Standarisasi Mutu",
    department: "Accounting",
    name: "Akurasi laporan keuangan",
    targetText: "Target 0 koreksi material",
    targetValue: "0",
    scoringType: "LOWER_BETTER" as const,
    weight: "15",
    sortOrder: 5,
  },
  {
    pilar: "Kepuasan Pelanggan",
    department: "Lintas fungsi",
    name: "Kepuasan franchisee terhadap layanan Business Operations",
    targetText: "Target >95%",
    targetValue: "95",
    scoringType: "GT_95" as const,
    weight: "15",
    sortOrder: 6,
  },
];

const individualKpis: KpiSeed[] = [
  // Finance Supervisor – AEI (6 KPI)
  ...spvFinanceTemplate.map((item) => ({
    scope: "INDIVIDUAL" as const,
    roleGroup: "SPV_FINANCE",
    entity: "AEI" as const,
    ...item,
  })),
  // Finance Supervisor – EPIC (6 KPI)
  ...spvFinanceTemplate.map((item) => ({
    scope: "INDIVIDUAL" as const,
    roleGroup: "SPV_FINANCE",
    entity: "EPIC" as const,
    ...item,
  })),

  // Warehouse Supervisor – EPIC (3 KPI)
  {
    scope: "INDIVIDUAL",
    roleGroup: "SPV_WAREHOUSE",
    entity: "EPIC",
    pilar: "Kontrol & Standarisasi Mutu",
    department: "Warehouse",
    name: "Inventory Accuracy Rate",
    targetText: "Target 100%",
    targetValue: "100",
    scoringType: "HIGHER_BETTER",
    weight: "40",
    sortOrder: 1,
  },
  {
    scope: "INDIVIDUAL",
    roleGroup: "SPV_WAREHOUSE",
    entity: "EPIC",
    pilar: "Penambahan Outlet",
    department: "Warehouse",
    name: "On-Time Shipment Rate",
    targetText: "Target 100% H+1",
    targetValue: "100",
    scoringType: "HIGHER_BETTER",
    weight: "40",
    sortOrder: 2,
  },
  {
    scope: "INDIVIDUAL",
    roleGroup: "SPV_WAREHOUSE",
    entity: "EPIC",
    pilar: "Kepuasan Pelanggan",
    department: "Lintas fungsi",
    name: "Kepuasan franchisee terhadap layanan Business Operations",
    targetText: "Target >95%",
    targetValue: "95",
    scoringType: "GT_95",
    weight: "20",
    sortOrder: 3,
  },

  // Staff Accounting — 2 KPI (total bobot 100)
  {
    scope: "INDIVIDUAL",
    roleGroup: "STAFF_ACCOUNTING",
    entity: null,
    pilar: "Kontrol & Standarisasi Mutu",
    department: "Accounting",
    name: "Akurasi laporan keuangan",
    targetText: "Target 0 koreksi material",
    targetValue: "0",
    scoringType: "LOWER_BETTER",
    weight: "50",
    sortOrder: 1,
  },
  {
    scope: "INDIVIDUAL",
    roleGroup: "STAFF_ACCOUNTING",
    entity: null,
    pilar: "Kontrol & Standarisasi Mutu",
    department: "Accounting",
    name: "Ketepatan waktu closing laporan keuangan bulanan",
    targetText: "Target 100%",
    targetValue: "100",
    scoringType: "HIGHER_BETTER",
    weight: "50",
    sortOrder: 2,
  },

  // Staff Finance — 2 KPI (total bobot 100)
  {
    scope: "INDIVIDUAL",
    roleGroup: "STAFF_FINANCE",
    entity: null,
    pilar: "Kontrol & Standarisasi Mutu",
    department: "Finance",
    name: "Collection Rate",
    targetText: "Target 100%",
    targetValue: "100",
    scoringType: "HIGHER_BETTER",
    weight: "60",
    sortOrder: 1,
  },
  {
    scope: "INDIVIDUAL",
    roleGroup: "STAFF_FINANCE",
    entity: null,
    pilar: "Penambahan Outlet",
    department: "Finance",
    name: "Outlet Capex Compliance",
    targetText: "Target <=100% plafon",
    targetValue: "100",
    scoringType: "LOWER_BETTER",
    weight: "40",
    sortOrder: 2,
  },

  // Staff Tax — 2 KPI (total bobot 100)
  {
    scope: "INDIVIDUAL",
    roleGroup: "STAFF_TAX",
    entity: null,
    pilar: "Kontrol & Standarisasi Mutu",
    department: "Tax",
    name: "Kepatuhan pelaporan SPT masa",
    targetText: "Target 100%",
    targetValue: "100",
    scoringType: "HIGHER_BETTER",
    weight: "60",
    sortOrder: 1,
  },
  {
    scope: "INDIVIDUAL",
    roleGroup: "STAFF_TAX",
    entity: null,
    pilar: "Kontrol & Standarisasi Mutu",
    department: "Tax",
    name: "Jumlah temuan pajak material",
    targetText: "Target 0 temuan",
    targetValue: "0",
    scoringType: "BINARY_ZERO",
    weight: "40",
    sortOrder: 2,
  },

  // Staff Warehouse — 2 KPI (total bobot 100)
  {
    scope: "INDIVIDUAL",
    roleGroup: "STAFF_WAREHOUSE",
    entity: null,
    pilar: "Kontrol & Standarisasi Mutu",
    department: "Warehouse",
    name: "Inventory Accuracy Rate",
    targetText: "Target 100%",
    targetValue: "100",
    scoringType: "HIGHER_BETTER",
    weight: "60",
    sortOrder: 1,
  },
  {
    scope: "INDIVIDUAL",
    roleGroup: "STAFF_WAREHOUSE",
    entity: null,
    pilar: "Penambahan Outlet",
    department: "Warehouse",
    name: "On-Time Shipment Rate",
    targetText: "Target 100% H+1",
    targetValue: "100",
    scoringType: "HIGHER_BETTER",
    weight: "40",
    sortOrder: 2,
  },
];

export const kpiMasterSeeds: KpiSeed[] = [...departmentKpis, ...individualKpis];

export async function seedKpiMaster() {
  await ensureSchema();

  // Migrasi aman (tanpa hapus data): normalisasi definisi SPV lama (entity null)
  // agar sesuai arsitektur v2.0 R3 dan tidak menggandakan scorecard.
  // - SPV_WAREHOUSE null -> EPIC (satu-satunya entitas warehouse)
  // - SPV_FINANCE null -> AEI sebagai baseline aman (data/kpi_entries tetap terhubung)
  //   Scorecard EPIC Finance akan di-seed sebagai definisi terpisah.
  await db.execute(sql`
    UPDATE kpi_definitions
    SET entity = 'EPIC'
    WHERE scope = 'INDIVIDUAL'
      AND role_group = 'SPV_WAREHOUSE'
      AND entity IS NULL
  `);
  await db.execute(sql`
    UPDATE kpi_definitions
    SET entity = 'AEI'
    WHERE scope = 'INDIVIDUAL'
      AND role_group = 'SPV_FINANCE'
      AND entity IS NULL
  `);

  const inserted = await db
    .insert(kpiDefinitions)
    .values(kpiMasterSeeds)
    .onConflictDoNothing()
    .returning({ id: kpiDefinitions.id });

  const [totals] = await db
    .select({
      total: sql<number>`count(*)::int`,
      department: sql<number>`count(*) filter (where ${kpiDefinitions.scope} = 'DEPARTMENT')::int`,
      individual: sql<number>`count(*) filter (where ${kpiDefinitions.scope} = 'INDIVIDUAL')::int`,
    })
    .from(kpiDefinitions);

  return {
    inserted: inserted.length,
    skipped: kpiMasterSeeds.length - inserted.length,
    totals: totals ?? { total: 0, department: 0, individual: 0 },
  };
}
