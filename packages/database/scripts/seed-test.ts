import { demonstrationCampaigns, demonstrationUsers } from "@agrovest/domain";
import { sumMoney } from "@agrovest/finance";
import { roles } from "@agrovest/permissions";

const emails = demonstrationUsers.map((user) => user.email);
if (new Set(emails).size !== emails.length) throw new Error("Demo account emails must be unique.");
if (demonstrationCampaigns.length < 5) throw new Error("At least five campaigns are required.");
if (
  !roles.every((role) => demonstrationUsers.some((user) => user.role === role) || role === "GUEST")
) {
  const missing = roles.filter(
    (role) => role !== "GUEST" && !demonstrationUsers.some((user) => user.role === role),
  );
  if (
    missing.some((role) =>
      [
        "INVESTOR",
        "FARM_MANAGER",
        "FIELD_OFFICER",
        "FARM_SUPERVISOR",
        "OPERATIONS_MANAGER",
        "FINANCE_MANAGER",
        "COMPLIANCE_MANAGER",
        "CUSTOMER_SUPPORT",
        "INTERNAL_AUDITOR",
        "EXECUTIVE_VIEWER",
        "ADMIN",
        "SUPER_ADMIN",
      ].includes(role),
    )
  ) {
    throw new Error(`Required demonstration roles missing: ${missing.join(", ")}`);
  }
}

for (const campaign of demonstrationCampaigns) {
  const budgetTotal = sumMoney(campaign.budgetLines.map((line) => line.amountMinor));
  if (budgetTotal !== campaign.targetMinor) {
    throw new Error(
      `${campaign.code} target ${campaign.targetMinor.toString()} does not match budget ${budgetTotal.toString()}.`,
    );
  }
  if (campaign.amountCommittedMinor > campaign.targetMinor) {
    throw new Error(`${campaign.code} is overcommitted.`);
  }
  if (campaign.amountSettledMinor > campaign.amountCommittedMinor) {
    throw new Error(`${campaign.code} settled amount exceeds committed amount.`);
  }
}

const maize = demonstrationCampaigns.find((campaign) => campaign.category === "Maize");
if (!maize || maize.targetMinor !== 100_000_000n || maize.minimumContributionMinor !== 500_000n) {
  throw new Error("The one-hectare maize seed campaign violates the crowdfunding assumptions.");
}

console.log(
  `Seed test passed: ${demonstrationUsers.length} fictional accounts and ${demonstrationCampaigns.length} budget-balanced campaigns.`,
);
