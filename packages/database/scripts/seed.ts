import { hash } from "bcryptjs";
import { demonstrationCampaigns, demonstrationUsers } from "@agrovest/domain";
import { chartOfAccounts } from "@agrovest/finance";
import {
  getPermissionsForRole,
  permissions as permissionCodes,
  roles as roleNames,
} from "@agrovest/permissions";
import { createDatabaseClient } from "../src/client";
import {
  campaignBudgetLines,
  campaignBudgets,
  campaignReturnPolicies,
  campaigns,
  contributions,
  contributionReservations,
  farms,
  investors,
  ledgerAccounts,
  permissions,
  plots,
  rolePermissions,
  roles,
  systemSettings,
  userProfiles,
  userRoles,
  users,
} from "../src/schema";

if (process.env.NODE_ENV === "production" || process.env.DEMO_MODE === "false") {
  throw new Error("Demonstration seed data is disabled in production and non-demo environments.");
}

const connectionString =
  process.env.DATABASE_URL ?? "postgresql://agrovest:agrovest_dev@localhost:5432/agrovest";
const { database, pool } = createDatabaseClient({ connectionString, maxConnections: 2 });
const demoPassword = process.env.DEMO_PASSWORD ?? "AgrovestDemo!2026";
const passwordHash = await hash(demoPassword, 12);

const roleIds = new Map(
  roleNames.map((role, index) => [
    role,
    `30000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
  ]),
);
const permissionIds = new Map(
  permissionCodes.map((permission, index) => [
    permission,
    `31000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
  ]),
);

try {
  await database.transaction(async (transaction) => {
    await transaction
      .insert(roles)
      .values(
        roleNames.map((name) => ({
          id: roleIds.get(name)!,
          name,
          description: `${name.replaceAll("_", " ").toLowerCase()} role`,
          privileged: !["GUEST", "INVESTOR", "INVESTOR_ORGANISATION_REPRESENTATIVE"].includes(name),
        })),
      )
      .onConflictDoNothing();
    await transaction
      .insert(permissions)
      .values(
        permissionCodes.map((code) => ({
          id: permissionIds.get(code)!,
          code,
          description: code.replaceAll(":", " "),
        })),
      )
      .onConflictDoNothing();
    await transaction
      .insert(rolePermissions)
      .values(
        roleNames.flatMap((role) =>
          getPermissionsForRole(role).map((permission) => ({
            roleId: roleIds.get(role)!,
            permissionId: permissionIds.get(permission)!,
          })),
        ),
      )
      .onConflictDoNothing();

    for (const demoUser of demonstrationUsers) {
      await transaction
        .insert(users)
        .values({
          id: demoUser.id,
          email: demoUser.email,
          passwordHash,
          status: demoUser.accountStatus,
          emailVerifiedAt: new Date("2026-01-01T08:00:00Z"),
          telephoneVerifiedAt: new Date("2026-01-01T08:00:00Z"),
          privilegedSessionVersion: 1,
        })
        .onConflictDoNothing();
      await transaction
        .insert(userProfiles)
        .values({
          userId: demoUser.id,
          fullName: demoUser.fullName,
          preferredChannel: "EMAIL",
          timezone: "Africa/Lagos",
          locale: "en-NG",
        })
        .onConflictDoNothing();
      const roleId = roleIds.get(demoUser.role);
      if (!roleId) throw new Error(`Role identifier missing for ${demoUser.role}`);
      await transaction
        .insert(userRoles)
        .values({
          userId: demoUser.id,
          roleId,
          assignedBy: demonstrationUsers.at(-2)?.id,
          approvalReference: "DEMO-SEED",
        })
        .onConflictDoNothing();
      if (demoUser.investorId) {
        await transaction
          .insert(investors)
          .values({
            id: demoUser.investorId,
            userId: demoUser.id,
            type: "INDIVIDUAL",
            legalName: demoUser.fullName,
            city: "Abuja",
            state: "FCT",
            country: "Nigeria",
            nationality: "Nigerian",
            occupationOrSector: "Fictional professional",
            pepDeclared: false,
            sourceOfFunds: "Employment income",
            kycStatus: demoUser.kycStatus,
            reference: "INV-DEMO-0001",
          })
          .onConflictDoNothing();
      }
    }

    const farmIds = new Map<string, string>();
    for (const [index, campaign] of demonstrationCampaigns.entries()) {
      const farmId = `32000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`;
      farmIds.set(campaign.id, farmId);
      const hectares = campaign.hectares ?? "1.00";
      await transaction
        .insert(farms)
        .values({
          id: farmId,
          code: `FARM-DEMO-${String(index + 1).padStart(3, "0")}`,
          name: campaign.farmName,
          ownershipStatus: "DEMONSTRATION_LEASE",
          state: campaign.state,
          lga: "Fictional demonstration LGA",
          geopoliticalZone: campaign.geopoliticalZone,
          safePublicLocation: campaign.safeLocation,
          gpsCentre: { precision: "withheld in demonstration public views" },
          totalHectares: hectares,
          usableHectares: hectares,
          managerId: demonstrationUsers[1]?.id,
          status: "ACTIVE",
        })
        .onConflictDoNothing();
      await transaction
        .insert(plots)
        .values({
          id: `33000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
          farmId,
          code: `PLOT-${String(index + 1).padStart(3, "0")}`,
          areaHectares: hectares,
          boundaryGeoJson: { type: "Polygon", coordinates: [] },
          status: "ASSIGNED",
          version: 1,
        })
        .onConflictDoNothing();
    }

    for (const campaign of demonstrationCampaigns) {
      const farmId = farmIds.get(campaign.id);
      if (!farmId) throw new Error(`Farm identifier missing for ${campaign.id}`);
      await transaction
        .insert(campaigns)
        .values({
          id: campaign.id,
          code: campaign.code,
          slug: campaign.slug,
          title: campaign.title,
          summary: campaign.summary,
          category: campaign.category,
          farmId,
          status: campaign.status,
          fundingMode: campaign.fundingMode,
          fundingThresholdBps: campaign.fundingThresholdBps,
          productionModel: campaign.productionModel,
          hectares: campaign.hectares,
          capacityLabel: campaign.capacityLabel,
          targetMinor: campaign.targetMinor,
          minimumContributionMinor: campaign.minimumContributionMinor,
          unitSizeMinor: campaign.unitSizeMinor,
          amountCommittedMinor: campaign.amountCommittedMinor,
          amountSettledMinor: campaign.amountSettledMinor,
          investorCount: campaign.investorCount,
          currency: "NGN",
          fundingOpensAt: campaign.fundingOpensAt,
          fundingClosesAt: campaign.fundingClosesAt,
          productionStartsAt: campaign.productionStartsAt,
          expectedHarvestAt: campaign.expectedHarvestAt,
          version: campaign.version,
          createdBy: "20000000-0000-4000-8000-000000000005",
          demonstration: true,
        })
        .onConflictDoNothing();
      const budgetId = `34000000-0000-4000-8000-${campaign.id.slice(-12)}`;
      await transaction
        .insert(campaignBudgets)
        .values({
          id: budgetId,
          campaignId: campaign.id,
          version: 1,
          status: "APPROVED",
          totalMinor: campaign.targetMinor,
          currency: "NGN",
          approvedBy: demonstrationUsers[5]?.id,
          approvedAt: new Date("2026-01-01T08:00:00Z"),
        })
        .onConflictDoNothing();
      await transaction
        .insert(campaignBudgetLines)
        .values(
          campaign.budgetLines.map((line) => ({
            id: line.id.replace("90000000", `9${campaign.id.slice(1, 8)}`),
            budgetId,
            category: line.category,
            description: line.description,
            plannedMinor: line.amountMinor,
            committedMinor: line.spentMinor,
            spentMinor: line.spentMinor,
          })),
        )
        .onConflictDoNothing();
      await transaction
        .insert(campaignReturnPolicies)
        .values({
          campaignId: campaign.id,
          version: 1,
          type: campaign.returnPolicy,
          investorShareBps: campaign.investorProfitShareBps,
          adifalShareBps: campaign.adifalProfitShareBps,
          lossAllocation: {
            principalRecovery: "actual campaign outcome under signed agreement",
            guaranteed: false,
          },
          productSettlementEnabled: campaign.returnPolicy === "PRODUCT_RETURN",
          targetReturnEnabled: false,
          effectiveFrom: campaign.fundingOpensAt,
        })
        .onConflictDoNothing();
    }

    await transaction
      .insert(ledgerAccounts)
      .values(
        chartOfAccounts.map((account) => ({
          code: account.code,
          name: account.name,
          type: account.type,
          currency: "NGN",
          active: true,
        })),
      )
      .onConflictDoNothing();

    const investor = demonstrationUsers.find((user) => user.investorId);
    const completed = demonstrationCampaigns.find((campaign) => campaign.status === "COMPLETED");
    if (investor?.investorId && completed) {
      const reservationId = "41000000-0000-4000-8000-000000000001";
      await transaction
        .insert(contributionReservations)
        .values({
          id: reservationId,
          reference: "RSV-DEMO-0001",
          campaignId: completed.id,
          investorId: investor.investorId,
          amountMinor: 10_000_000n,
          unitCount: 10,
          status: "SETTLED",
          idempotencyKey: "seed-completed-groundnut-contribution",
          expiresAt: new Date("2025-04-10T10:15:00Z"),
          createdAt: new Date("2025-04-10T10:00:00Z"),
        })
        .onConflictDoNothing();
      await transaction
        .insert(contributions)
        .values({
          id: "40000000-0000-4000-8000-000000000001",
          reference: "CON-DEMO-0001",
          campaignId: completed.id,
          investorId: investor.investorId,
          reservationId,
          amountMinor: 10_000_000n,
          unitCount: 10,
          status: "SETTLED",
          settledAt: new Date("2025-04-10T10:00:00Z"),
          refundedMinor: 0n,
          createdAt: new Date("2025-04-10T10:00:00Z"),
        })
        .onConflictDoNothing();
    }

    await transaction
      .insert(systemSettings)
      .values([
        {
          key: "platform.mode",
          value: { mode: "DEMO", liveMoneyAcceptance: false },
          sensitive: false,
          version: 1,
          approvedBy: demonstrationUsers[11]?.id,
        },
        {
          key: "campaign.defaults",
          value: {
            referenceCostPerHectareMinor: "100000000",
            minimumContributionMinor: "500000",
            unitSizeMinor: "1000000",
            investorProfitShareBps: 3000,
            adifalProfitShareBps: 7000,
            fundingMode: "ALL_OR_NOTHING",
            guaranteedReturn: false,
          },
          sensitive: false,
          version: 1,
          approvedBy: demonstrationUsers[11]?.id,
        },
      ])
      .onConflictDoNothing();
  });

  console.log(`Seeded ${demonstrationUsers.length} fictional users.`);
  console.log(`Seeded ${demonstrationCampaigns.length} demonstration campaigns.`);
  console.log("Demo password: AgrovestDemo!2026 (development and test only).");
} finally {
  await pool.end();
}
