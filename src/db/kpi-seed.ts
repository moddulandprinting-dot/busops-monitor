import { sql } from "drizzle-orm";

import { db } from "@/db";
import { kpiDefinitions } from "@/db/schema";
import { ensureSchema } from "@/db/ensure-schema";

type KpiSeed = typeof kpiDefinitions.$inferInsert;

const departmentKpis: KpiSeed[] = [
  {
    scope: "DEPARTMENT",
    roleGroup: "DEPT",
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

const individualKpis: KpiSeed[] = [
  // SPV Finance — 6 KPI (total bobot 100)
  {
    scope: "INDIVIDUAL",
    roleGroup: "SPV_FINANCE",
    pilar: "Kontrol & Standarisasi Mutu",
    department: "Finance",
    name: "Ketepatan waktu closing laporan keuangan bulanan",
    targetText: "Target 100%",
    targetValue: "100",
    scoringType: "HIGHER_BETTER",
    weight: "20",
    sortOrder: 1,
  },
  {
    scope: "INDIVIDUAL",
    roleGroup: "SPV_FINANCE",
    pilar: "Kontrol & Standarisasi Mutu",
    department: "Tax",
    name: "Tingkat kepatuhan kewajiban perpajakan",
    targetText: "Target 100%",
    targetValue: "100",
    scoringType: "HIGHER_BETTER",
    weight: "15",
    sortOrder: 2,
  },
  {
    scope: "INDIVIDUAL",
    roleGroup: "SPV_FINANCE",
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
    scope: "INDIVIDUAL",
    roleGroup: "SPV_FINANCE",
    pilar: "Penambahan Outlet",
    department: "Finance",
    name: "Outlet Capex Compliance",
    targetText: "Target <=100% plafon",
    targetValue: "100",
    scoringType: "LOWER_BETTER",
    weight: "15",
    sortOrder: 4,
  },
  {
    scope: "INDIVIDUAL",
    roleGroup: "SPV_FINANCE",
    pilar: "Kontrol & Standarisasi Mutu",
    department: "Accounting",
    name: "Akurasi laporan keuangan",
    targetText: "Target 0 koreksi material",
    targetValue: "0",
    scoringType: "LOWER_BETTER",
    weight: "15",
    sortOrder: 5,
  },
  {
    scope: "INDIVIDUAL",
    roleGroup: "SPV_FINANCE",
    pilar: "Kepuasan Pelanggan",
    department: "Lintas fungsi",
    name: "Kepuasan franchisee terhadap layanan Business Operations",
    targetText: "Target >95%",
    targetValue: "95",
    scoringType: "GT_95",
    weight: "15",
    sortOrder: 6,
  },

  // SPV Warehouse — 3 KPI (total bobot 100)
  {
    scope: "INDIVIDUAL",
    roleGroup: "SPV_WAREHOUSE",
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
