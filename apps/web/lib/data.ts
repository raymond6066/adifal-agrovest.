import "server-only";

import { getConfig } from "@agrovest/config";
import {
  createDatabaseClient,
  PostgresWorkflowRepository,
  type PublicCampaignRecord,
} from "@agrovest/database";
import { getDemoWorkflowStore, type Campaign, type DemoStoreSnapshot } from "@agrovest/domain";

const repositoryKey = "__adifalAgrovestPostgresRepository" as const;
const databaseKey = "__adifalAgrovestPostgresClient" as const;

type GlobalWithDatabase = typeof globalThis & {
  [repositoryKey]?: PostgresWorkflowRepository;
  [databaseKey]?: ReturnType<typeof createDatabaseClient>;
};

export function getDatabaseRepository(): PostgresWorkflowRepository {
  const globalObject = globalThis as GlobalWithDatabase;
  if (!globalObject[databaseKey]) {
    const configuration = getConfig();
    globalObject[databaseKey] = createDatabaseClient({
      connectionString: configuration.DATABASE_URL,
      maxConnections: configuration.DATABASE_POOL_MAX,
    });
  }
  globalObject[repositoryKey] ??= new PostgresWorkflowRepository(
    globalObject[databaseKey].database,
  );
  return globalObject[repositoryKey];
}

function databaseCampaignToDomain(record: PublicCampaignRecord): Campaign {
  return {
    id: record.id,
    code: record.code,
    slug: record.slug,
    title: record.title,
    summary: record.summary,
    category: record.category,
    productionModel: record.hectares ? "HECTARES" : "CAPACITY",
    hectares: record.hectares,
    capacityLabel: record.capacityLabel,
    costPerHectareMinor:
      record.hectares && Number(record.hectares) > 0
        ? record.targetMinor / BigInt(Math.max(1, Math.round(Number(record.hectares))))
        : null,
    targetMinor: record.targetMinor,
    minimumContributionMinor: record.minimumContributionMinor,
    unitSizeMinor: record.unitSizeMinor,
    amountCommittedMinor: record.amountCommittedMinor,
    amountSettledMinor: record.amountSettledMinor,
    investorCount: record.investorCount,
    fundingMode: record.fundingMode === "FLEXIBLE_FUNDING" ? "FLEXIBLE_FUNDING" : "ALL_OR_NOTHING",
    fundingThresholdBps: 10_000,
    returnPolicy:
      record.returnPolicy === "TARGET_RETURN" || record.returnPolicy === "PRODUCT_RETURN"
        ? record.returnPolicy
        : "PROFIT_SHARE",
    investorProfitShareBps: record.investorShareBps,
    adifalProfitShareBps: 10_000 - record.investorShareBps,
    status: record.status as Campaign["status"],
    riskLevel: "MODERATE",
    state: record.state,
    geopoliticalZone: record.geopoliticalZone,
    safeLocation: record.safeLocation,
    farmName: "ADIFAL registered farm",
    managerName: "Assigned farm manager",
    fundingOpensAt: new Date(),
    fundingClosesAt: record.fundingClosesAt,
    productionStartsAt: record.productionStartsAt,
    expectedHarvestAt: record.expectedHarvestAt,
    version: 1,
    createdBy: "",
    demonstration: record.demonstration,
    insuranceSummary: "Refer to the approved campaign disclosure for insurance details.",
    agronomySummary: record.summary,
    risks: ["Weather", "Production", "Market price", "Logistics"],
    timeline: [
      { label: "Crowdfunding", date: new Date(), state: "CURRENT" },
      { label: "Production", date: record.productionStartsAt, state: "UPCOMING" },
      { label: "Expected harvest", date: record.expectedHarvestAt, state: "UPCOMING" },
    ],
    budgetLines: [],
  };
}

export async function listCampaigns(): Promise<Campaign[]> {
  if (getConfig().DEMO_FIXTURE_MODE) return getDemoWorkflowStore().listCampaigns();
  return (await getDatabaseRepository().listPublicCampaigns()).map(databaseCampaignToDomain);
}

export async function findCampaign(identifier: string): Promise<Campaign | undefined> {
  if (getConfig().DEMO_FIXTURE_MODE) return getDemoWorkflowStore().getCampaign(identifier);
  const result = await getDatabaseRepository().findPublicCampaign(identifier);
  if (!result) return undefined;
  const campaign = databaseCampaignToDomain(result.campaign);
  campaign.budgetLines = result.budgetLines.map((line) => ({
    id: line.id,
    category: line.category as Campaign["budgetLines"][number]["category"],
    description: line.description,
    amountMinor: line.plannedMinor,
    spentMinor: line.spentMinor,
  }));
  return campaign;
}

export function getPortalSnapshot(): DemoStoreSnapshot {
  return getDemoWorkflowStore().snapshot();
}
