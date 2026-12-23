import type {
  BusinessEntity,
  KpiEntryStatus,
  KpiScoringType,
  KpiScope,
} from "@/lib/constants";

export type KpiDefinitionInput = {
  id: number;
  scope: KpiScope;
  roleGroup: string;
  entity?: BusinessEntity | null;
  pilar: string | null;
  department: string | null;
  name: string;
  targetText: string;
  targetValue: number | string;
  scoringType: KpiScoringType;
  weight: number | string;
  sortOrder: number;
};

export type KpiEntryInput = {
  id: number;
  kpiDefinitionId: number;
  periodMonth: string;
  userId: number | null;
  actualValue: number | string | null;
  score: number | string | null;
  status: KpiEntryStatus;
  naReason: string | null;
  evidenceNote: string | null;
  evidenceUrl: string | null;
  inputById: number;
  updatedAt: Date | string;
};

export type KpiScorecardItem = {
  definition: KpiDefinitionInput;
  weight: number;
  targetValue: number;
  entry: KpiEntryInput | null;
  actualValue: number | null;
  score: number | null;
  /** Kontribusi tertimbang: (skor capaian × bobot) ÷ 100. */
  weightedScore: number | null;
  status: KpiEntryStatus;
  naReason: string | null;
  evidenceNote: string | null;
  evidenceUrl: string | null;
  updatedAt: Date | null;
  applicable: boolean;
  validated: boolean;
};

export type KpiScorecardCounts = {
  total: number;
  applicable: number;
  validated: number;
  onTarget: number;
  offTarget: number;
  pending: number;
  empty: number;
  na: number;
};

export type KpiScorecardAggregate = {
  totalWeight: number;
  applicableWeight: number;
  validatedWeight: number;
  weightedScore: number;
  /** Total penjumlahan skor tertimbang semua indikator tervalidasi. */
  weightedTotal: number;
  coverage: number;
  counts: KpiScorecardCounts;
};

export type KpiPilarSummary = KpiScorecardAggregate & {
  pilar: string;
};

export type KpiScorecardSummary = KpiScorecardAggregate & {
  items: KpiScorecardItem[];
  followUps: KpiScorecardItem[];
  pilarSummaries: KpiPilarSummary[];
};

export function toNumber(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined || value === "") return null;
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Rumus scoring KPI v2.0:
 * - HIGHER_BETTER: min(100, actual / target * 100)
 * - LOWER_BETTER : actual <= target ? 100 : target / actual * 100
 * - BINARY_ZERO  : actual === 0 ? 100 : 0
 * - GT_95        : actual > 95 ? 100 : min(99.9, actual)
 */
export function calculateKpiScore(
  scoringType: KpiScoringType,
  actualValue: number | null | undefined,
  targetValue: number,
): number | null {
  const actual = toNumber(actualValue);
  const target = toNumber(targetValue);
  if (actual === null || target === null) return null;

  switch (scoringType) {
    case "HIGHER_BETTER": {
      if (target <= 0) return actual >= target ? 100 : 0;
      return Math.min(100, (actual / target) * 100);
    }
    case "LOWER_BETTER": {
      if (actual <= target) return 100;
      return (target / actual) * 100;
    }
    case "BINARY_ZERO":
      return actual === 0 ? 100 : 0;
    case "GT_95":
      return actual > 95 ? 100 : Math.min(99.9, actual);
    default:
      return null;
  }
}

/** Alias agar mudah dipakai sebagai helper generik. */
export const calculateScore = calculateKpiScore;

/**
 * Skor tertimbang (weighted contribution) = (Skor Capaian % × Bobot %) ÷ 100.
 * Contoh: bobot 40% dan capaian 100% menghasilkan 40%.
 */
export function calculateWeightedContribution(
  score: number | null,
  weight: number | null,
): number | null {
  if (score === null || weight === null) return null;
  return (score * weight) / 100;
}

export function evaluateKpiEntry(input: {
  scoringType: KpiScoringType;
  targetValue: number;
  actualValue: number | null | undefined;
  status?: KpiEntryStatus | null;
  naReason?: string | null;
}): { status: KpiEntryStatus; score: number | null } {
  if (input.status === "NA" && input.naReason?.trim()) {
    return { status: "NA", score: null };
  }

  const actual = toNumber(input.actualValue);
  if (actual === null) {
    return { status: "EMPTY", score: null };
  }

  const score = calculateKpiScore(
    input.scoringType,
    actual,
    input.targetValue,
  );
  if (score === null) return { status: "EMPTY", score: null };

  return {
    status: score >= 100 - 1e-9 ? "ON_TARGET" : "OFF_TARGET",
    score,
  };
}

export function isNaWithReason(
  entry: Pick<KpiEntryInput, "status" | "naReason"> | null | undefined,
): boolean {
  return Boolean(
    entry && entry.status === "NA" && entry.naReason?.trim().length,
  );
}

export function isValidatedEntry(
  entry: Pick<KpiEntryInput, "status" | "score"> | null | undefined,
): boolean {
  if (!entry) return false;
  if (entry.status !== "ON_TARGET" && entry.status !== "OFF_TARGET") {
    return false;
  }
  return toNumber(entry.score) !== null;
}

export function calculateCoverage(
  validatedWeight: number,
  applicableWeight: number,
): number {
  if (applicableWeight <= 0) return 0;
  return (validatedWeight / applicableWeight) * 100;
}

function aggregateItems(items: KpiScorecardItem[]): KpiScorecardAggregate {
  const counts: KpiScorecardCounts = {
    total: items.length,
    applicable: 0,
    validated: 0,
    onTarget: 0,
    offTarget: 0,
    pending: 0,
    empty: 0,
    na: 0,
  };

  let totalWeight = 0;
  let applicableWeight = 0;
  let validatedWeight = 0;
  let weightedSum = 0;

  for (const item of items) {
    totalWeight += item.weight;
    if (!item.applicable) {
      if (item.status === "NA") counts.na += 1;
      continue;
    }

    counts.applicable += 1;
    applicableWeight += item.weight;

    // KPI EMPTY / belum tervalidasi tetap berada di pembagi applicable,
    // tetapi tidak pernah diberi skor 0 secara eksplisit pada item.
    if (item.validated && item.score !== null) {
      counts.validated += 1;
      validatedWeight += item.weight;
      weightedSum += item.score * item.weight;
      if (item.status === "ON_TARGET") counts.onTarget += 1;
      if (item.status === "OFF_TARGET") counts.offTarget += 1;
    } else if (item.status === "PENDING_REVIEW") {
      counts.pending += 1;
    } else if (item.status === "NA") {
      counts.na += 1;
    } else {
      counts.empty += 1;
    }
  }

  return {
    totalWeight,
    applicableWeight,
    validatedWeight,
    weightedScore:
      applicableWeight > 0 ? weightedSum / applicableWeight : 0,
    weightedTotal: weightedSum / 100,
    coverage: calculateCoverage(validatedWeight, applicableWeight),
    counts,
  };
}

export function summarizeKpiScorecard(
  definitions: KpiDefinitionInput[],
  entries: KpiEntryInput[],
): KpiScorecardSummary {
  const entryByDefinition = new Map<number, KpiEntryInput>();
  for (const entry of entries) {
    if (!entryByDefinition.has(entry.kpiDefinitionId)) {
      entryByDefinition.set(entry.kpiDefinitionId, entry);
    }
  }

  const items: KpiScorecardItem[] = definitions.map((definition) => {
    const entry = entryByDefinition.get(definition.id) ?? null;
    const weight = toNumber(definition.weight) ?? 0;
    const targetValue = toNumber(definition.targetValue) ?? 0;
    const score = entry ? toNumber(entry.score) : null;
    const actualValue = entry ? toNumber(entry.actualValue) : null;

    return {
      definition,
      weight,
      targetValue,
      entry,
      actualValue,
      score,
      weightedScore: calculateWeightedContribution(score, weight),
      status: entry?.status ?? "EMPTY",
      naReason: entry?.naReason ?? null,
      evidenceNote: entry?.evidenceNote ?? null,
      evidenceUrl: entry?.evidenceUrl ?? null,
      updatedAt: entry ? new Date(entry.updatedAt) : null,
      applicable: !isNaWithReason(entry),
      validated: isValidatedEntry(entry),
    };
  });

  const aggregate = aggregateItems(items);

  const pilarOrder: string[] = [];
  const pilarItems = new Map<string, KpiScorecardItem[]>();
  for (const item of items) {
    const pilar = item.definition.pilar?.trim() || "Tanpa Pilar";
    if (!pilarItems.has(pilar)) {
      pilarItems.set(pilar, []);
      pilarOrder.push(pilar);
    }
    pilarItems.get(pilar)!.push(item);
  }

  const pilarSummaries: KpiPilarSummary[] = pilarOrder.map((pilar) => ({
    pilar,
    ...aggregateItems(pilarItems.get(pilar) ?? []),
  }));

  const followUps = items
    .filter((item) => item.validated && item.status === "OFF_TARGET")
    .sort((a, b) => {
      if (b.weight !== a.weight) return b.weight - a.weight;
      return (a.score ?? 0) - (b.score ?? 0);
    });

  return {
    ...aggregate,
    items,
    followUps,
    pilarSummaries,
  };
}
