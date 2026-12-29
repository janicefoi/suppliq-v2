import { db } from "@/lib/db";
import type { AuditAction, Prisma } from "@prisma/client";

/**
 * Writes the permanent record the product promises.
 *
 * Nothing wrote to audit_logs before this existed. The table was in the
 * schema, the page was built, and the landing page claimed every sale, void,
 * price change, stock adjustment and login was recorded, but the only rows
 * present came from the seed. The audit page papered over it by listing stock
 * movements and credit payments instead, which look like an audit trail
 * without being one: they show what changed, never who changed it.
 *
 * Deliberately non-throwing. A failed audit write must not roll back a sale
 * that a customer has already paid for, and a till that stops selling because
 * a log insert failed is worse than a gap in the log. Failures are logged
 * loudly instead, so they surface in Vercel's logs rather than vanishing.
 */
type AuditInput = {
  organizationId: string;
  userId: string;
  action: AuditAction;
  /** The model touched: "Sale", "Item", "User". */
  entity: string;
  entityId?: string | null;
  /** Written for a person reading the log, not for a machine parsing it. */
  description: string;
  /** Before/after values, amounts, anything worth keeping. */
  metadata?: Prisma.InputJsonValue;
};

export async function recordAudit(input: AuditInput): Promise<void> {
  try {
    await db.auditLog.create({
      data: {
        organizationId: input.organizationId,
        userId: input.userId,
        action: input.action,
        entity: input.entity,
        entityId: input.entityId ?? null,
        description: input.description,
        ...(input.metadata === undefined ? {} : { metadata: input.metadata }),
      },
    });
  } catch (err) {
    console.error(
      `[audit] FAILED to record ${input.action} on ${input.entity}` +
        `${input.entityId ? ` (${input.entityId})` : ""}:`,
      err
    );
  }
}

/**
 * Money and quantities arrive as Prisma Decimals, which do not survive
 * JSON.stringify as numbers. Normalise before storing so the metadata stays
 * readable and comparable later.
 */
export function auditValue(v: unknown): string | number | null {
  if (v === null || v === undefined) return null;
  if (typeof v === "number" || typeof v === "string") return v;
  return Number(v);
}
