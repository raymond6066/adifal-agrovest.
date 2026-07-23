import { randomUUID } from "node:crypto";
import { getConfig } from "@agrovest/config";
import { getDemoWorkflowStore } from "@agrovest/domain";
import { MockPaymentProvider } from "@agrovest/providers";
import { getDatabaseRepository } from "@/lib/data";
import { jsonError, jsonWithBigInt } from "@/lib/http";

export async function POST(request: Request) {
  const requestId = request.headers.get("x-request-id") ?? randomUUID();
  try {
    const rawBody = new Uint8Array(await request.arrayBuffer());
    const provider = new MockPaymentProvider(getConfig().MOCK_PAYMENT_WEBHOOK_SECRET);
    const valid = await provider.verifyWebhook({
      signature: request.headers.get("x-agrovest-signature") ?? "",
      rawBody,
    });
    if (!valid) {
      return Response.json(
        {
          error: {
            code: "INVALID_WEBHOOK_SIGNATURE",
            message: "Webhook signature is invalid.",
            requestId,
          },
        },
        { status: 401 },
      );
    }
    const input = JSON.parse(new TextDecoder().decode(rawBody)) as {
      reservationId: string;
      eventId: string;
      paymentReference: string;
    };
    if (!input.reservationId || !input.eventId || !input.paymentReference) {
      throw new Error("Webhook payload is incomplete.");
    }
    if (getConfig().DEMO_FIXTURE_MODE) {
      const store = getDemoWorkflowStore();
      const actor =
        store.getUserByEmail("finance@agrovest.local") ??
        store.getUserByEmail("superadmin@agrovest.local");
      if (!actor) throw new Error("Webhook system actor is unavailable.");
      const contribution = await store.settleContribution({
        context: {
          actor,
          requestId,
          ipAddress: request.headers.get("x-forwarded-for") ?? "127.0.0.1",
          userAgent: "MOCK_PAYMENT_WEBHOOK",
        },
        reservationId: input.reservationId,
        paymentEventId: input.eventId,
        paymentReference: input.paymentReference,
      });
      return jsonWithBigInt({ data: contribution });
    }
    const result = await getDatabaseRepository().settleMockPayment({
      context: {
        actorId: "20000000-0000-4000-8000-000000000006",
        actorRole: "FINANCE_MANAGER",
        requestId,
        ipAddress: request.headers.get("x-forwarded-for") ?? "127.0.0.1",
        userAgent: "MOCK_PAYMENT_WEBHOOK",
      },
      reservationId: input.reservationId,
      providerEventId: input.eventId,
      providerReference: input.paymentReference,
    });
    return jsonWithBigInt({ data: result });
  } catch (error) {
    return jsonError(error, requestId);
  }
}
