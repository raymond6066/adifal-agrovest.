import { randomUUID } from "node:crypto";
import { z } from "zod";
import { getConfig } from "@agrovest/config";
import { DomainError, getDemoWorkflowStore } from "@agrovest/domain";
import { parseMoney } from "@agrovest/finance";
import { assertPermission } from "@agrovest/permissions";
import {
  contributionReservationSchema,
  fieldLogSchema,
  incidentSchema,
  kycSubmissionSchema,
} from "@agrovest/validation";
import { getSession, requestMetadata } from "@/lib/auth";
import { getDatabaseRepository } from "@/lib/data";
import { jsonError, jsonWithBigInt } from "@/lib/http";

interface RouteProperties {
  params: Promise<{ command: string }>;
}

function assertSameOrigin(request: Request): void {
  const origin = request.headers.get("origin");
  if (!origin) return;
  const originUrl = new URL(origin);
  const host =
    request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() ?? request.headers.get("host");
  const protocol =
    request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() ??
    new URL(request.url).protocol.replace(":", "");
  if (!host || originUrl.host !== host || originUrl.protocol !== `${protocol}:`) {
    throw new DomainError("CSRF_ORIGIN_MISMATCH", "Request origin is not allowed.", 403);
  }
}

export async function POST(request: Request, { params }: RouteProperties) {
  const requestId = request.headers.get("x-request-id") ?? randomUUID();
  try {
    assertSameOrigin(request);
    const session = await getSession();
    if (!session) {
      return Response.json(
        { error: { code: "UNAUTHENTICATED", message: "Sign in required.", requestId } },
        { status: 401 },
      );
    }
    const command = (await params).command;
    const body: unknown = await request.json();
    const metadata = await requestMetadata();
    const store = getDemoWorkflowStore();
    const actor = store.getUser(session.id);
    if (!actor) throw new DomainError("USER_NOT_FOUND", "Session user not found.", 401);
    const context = {
      actor,
      requestId: metadata.requestId,
      ipAddress: metadata.ipAddress,
      userAgent: metadata.userAgent,
    };

    let result: unknown;
    switch (command) {
      case "create-campaign": {
        const input = z
          .object({
            title: z.string().trim().min(5).max(160),
            code: z
              .string()
              .trim()
              .regex(/^AGV-[A-Z0-9-]{4,40}$/),
            slug: z
              .string()
              .trim()
              .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
            category: z.string().trim().min(2).max(80),
            state: z.string().trim().min(2).max(80),
            farmName: z.string().trim().min(3).max(160),
            managerName: z.string().trim().min(3).max(160),
            hectares: z.string().regex(/^\d+(?:\.\d{1,2})?$/),
            target: z.string().min(1),
            minimumContribution: z.string().min(1),
            unitSize: z.string().min(1),
            fundingOpensAt: z.iso.datetime(),
            fundingClosesAt: z.iso.datetime(),
            productionStartsAt: z.iso.datetime(),
            expectedHarvestAt: z.iso.datetime(),
          })
          .parse(body);
        result = await store.createCampaignDraft({
          context,
          ...input,
          targetMinor: parseMoney(input.target),
          minimumContributionMinor: parseMoney(input.minimumContribution),
          unitSizeMinor: parseMoney(input.unitSize),
          fundingOpensAt: new Date(input.fundingOpensAt),
          fundingClosesAt: new Date(input.fundingClosesAt),
          productionStartsAt: new Date(input.productionStartsAt),
          expectedHarvestAt: new Date(input.expectedHarvestAt),
        });
        break;
      }
      case "reserve-contribution": {
        const input = contributionReservationSchema.parse(body);
        const amountMinor = parseMoney(input.amount);
        if (!getConfig().DEMO_FIXTURE_MODE) {
          if (!session.investorId) {
            throw new DomainError("INVESTOR_PROFILE_REQUIRED", "Investor profile required.", 403);
          }
          result = await getDatabaseRepository().reserveContribution({
            context: {
              actorId: session.id,
              actorRole: session.role,
              requestId: metadata.requestId,
              ipAddress: metadata.ipAddress,
              userAgent: metadata.userAgent,
            },
            campaignId: input.campaignId,
            investorId: session.investorId,
            amountMinor,
            unitCount: input.unitCount ?? null,
            idempotencyKey: input.idempotencyKey,
            reservationMinutes: getConfig().CONTRIBUTION_RESERVATION_MINUTES,
          });
        } else {
          result = await store.reserveContribution({
            context,
            campaignId: input.campaignId,
            amountMinor,
            unitCount: input.unitCount,
            idempotencyKey: input.idempotencyKey,
            reservationMinutes: getConfig().CONTRIBUTION_RESERVATION_MINUTES,
          });
        }
        break;
      }
      case "settle-contribution": {
        const input = z
          .object({
            reservationId: z.uuid(),
            paymentEventId: z.string().min(16).max(120),
            paymentReference: z.string().min(8).max(120),
          })
          .parse(body);
        result = getConfig().DEMO_FIXTURE_MODE
          ? await store.settleContribution({ context, ...input })
          : await getDatabaseRepository().settleMockPayment({
              context: {
                actorId: session.id,
                actorRole: session.role,
                requestId: metadata.requestId,
                ipAddress: metadata.ipAddress,
                userAgent: metadata.userAgent,
              },
              ...input,
              providerEventId: input.paymentEventId,
              providerReference: input.paymentReference,
            });
        break;
      }
      case "submit-kyc": {
        const input = kycSubmissionSchema.parse(body);
        result = await store.submitKyc({
          context,
          identityNumber: input.identificationNumber,
          politicallyExposed: input.politicallyExposed,
          sourceOfFunds: input.sourceOfFunds,
        });
        break;
      }
      case "review-kyc": {
        const input = z
          .object({
            kycCaseId: z.uuid(),
            decision: z.enum(["VERIFIED", "NEEDS_INFORMATION", "REJECTED"]),
            reason: z.string().trim().min(5).max(1000),
          })
          .parse(body);
        result = await store.reviewKyc({ context, ...input });
        break;
      }
      case "approve-campaign-stage": {
        const input = z
          .object({
            campaignId: z.uuid(),
            stage: z.enum(["OPERATIONS", "FINANCE", "RISK", "COMPLIANCE", "EXECUTIVE"]),
            decision: z.enum(["APPROVED", "REJECTED"]),
            comment: z.string().trim().min(5).max(1000),
          })
          .parse(body);
        result = await store.approveCampaignStage({ context, ...input });
        break;
      }
      case "publish-campaign": {
        const input = z.object({ campaignId: z.uuid() }).parse(body);
        result = await store.publishCampaign(context, input.campaignId);
        break;
      }
      case "start-production": {
        const input = z.object({ campaignId: z.uuid() }).parse(body);
        result = await store.startProduction(context, input.campaignId);
        break;
      }
      case "submit-field-log": {
        const input = fieldLogSchema.parse(body);
        result = await store.submitFieldLog({
          context,
          ...input,
          offlineCreatedAt: new Date(input.offlineCreatedAt),
        });
        break;
      }
      case "approve-progress-update": {
        const input = z
          .object({
            fieldLogId: z.uuid(),
            title: z.string().trim().min(3).max(160),
            narrative: z.string().trim().min(10).max(2000),
          })
          .parse(body);
        result = await store.approveProgressUpdate({ context, ...input });
        break;
      }
      case "publish-progress-update": {
        const input = z.object({ progressUpdateId: z.uuid() }).parse(body);
        result = await store.publishProgressUpdate(context, input.progressUpdateId);
        break;
      }
      case "report-incident": {
        const input = incidentSchema.parse({
          ...(body as Record<string, unknown>),
          idempotencyKey: (body as Record<string, unknown>).idempotencyKey ?? randomUUID(),
        });
        result = await store.reportIncident({
          context,
          campaignId: input.campaignId,
          category: input.category,
          severity: input.severity,
          summary: input.summary,
          action: input.action,
        });
        break;
      }
      case "record-harvest": {
        const input = z
          .object({
            campaignId: z.uuid(),
            product: z.string().trim().min(2).max(100),
            quantity: z.string().trim().min(1).max(30),
            unit: z.string().trim().min(1).max(30),
            grade: z.string().trim().min(2).max(100),
            warehouse: z.string().trim().min(2).max(120),
          })
          .parse(body);
        result = await store.recordHarvest({ context, ...input });
        break;
      }
      case "reconcile-sale": {
        const input = z
          .object({
            campaignId: z.uuid(),
            buyer: z.string().trim().min(2).max(160),
            quantity: z.string().trim().min(1).max(30),
            unit: z.string().trim().min(1).max(30),
            revenue: z.coerce.string(),
          })
          .parse(body);
        result = await store.recordAndReconcileSale({
          context,
          campaignId: input.campaignId,
          buyer: input.buyer,
          quantity: input.quantity,
          unit: input.unit,
          revenueMinor: parseMoney(input.revenue),
        });
        break;
      }
      case "calculate-returns": {
        const input = z
          .object({
            campaignId: z.uuid(),
            allowableCosts: z.string().min(1),
            principalRecovery: z.string().optional().or(z.literal("")),
          })
          .parse(body);
        result = await store.prepareDistribution({
          context,
          campaignId: input.campaignId,
          allowableCostsMinor: parseMoney(input.allowableCosts),
          principalRecoveryPoolMinor: input.principalRecovery
            ? parseMoney(input.principalRecovery)
            : undefined,
        });
        break;
      }
      case "approve-distribution": {
        const input = z.object({ distributionId: z.uuid() }).parse(body);
        result = await store.approveDistribution(context, input.distributionId);
        break;
      }
      case "execute-payout": {
        const input = z.object({ distributionId: z.uuid() }).parse(body);
        result = await store.executePayout(context, input.distributionId);
        break;
      }
      case "fail-campaign-refund": {
        const input = z.object({ campaignId: z.uuid() }).parse(body);
        result = await store.failCampaignAndRefund(context, input.campaignId);
        break;
      }
      case "support-ticket": {
        const input = z
          .object({
            category: z.string().trim().min(2).max(80),
            subject: z.string().trim().min(5).max(1000),
            priority: z.enum(["LOW", "NORMAL", "HIGH", "URGENT"]).default("NORMAL"),
          })
          .parse(body);
        result = await store.createSupportTicket({ context, ...input });
        break;
      }
      case "create-announcement": {
        assertPermission(actor.role, "content:manage");
        const input = z
          .object({
            title: z.string().trim().min(3).max(160),
            body: z.string().trim().min(10).max(2000),
            audience: z.enum(["ALL", "INVESTORS", "STAFF"]),
          })
          .parse(body);
        result = await store.createAnnouncement({ context, ...input });
        break;
      }
      case "enable-mfa":
        result = await store.enableMfa(context);
        break;
      case "revoke-sessions":
        result = await store.recordSecurityAction(context, "SESSIONS_REVOKED", {
          exceptCurrentSession: session.sessionId,
        });
        break;
      case "notification-preferences": {
        const input = z
          .object({ preferredChannel: z.enum(["EMAIL", "SMS", "IN_APP"]) })
          .parse(body);
        result = await store.recordSecurityAction(
          context,
          "NOTIFICATION_PREFERENCES_UPDATED",
          input,
        );
        break;
      }
      default:
        throw new DomainError("UNKNOWN_COMMAND", "This workflow command does not exist.", 404);
    }
    return jsonWithBigInt({ data: result }, { status: 200 });
  } catch (error) {
    return jsonError(error, requestId);
  }
}
