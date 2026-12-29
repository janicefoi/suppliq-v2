"use server";

import { auth } from "@/auth";
import { db } from "@/lib/db";

export async function getAuditLogs() {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    throw new Error("Unauthorized");
  }

  const orgId = session.user.organizationId;

  // The audit table itself. This page used to show only credit payments and
  // stock movements, which look like an audit trail but are not one: they
  // record what changed, never who changed a price or who signed in.
  const [entries, creditPayments, stockLogs] = await Promise.all([
    db.auditLog.findMany({
      where: { organizationId: orgId },
      orderBy: { createdAt: "desc" },
      take: 500,
      include: { user: { select: { name: true, email: true } } },
    }),
    db.creditPayment.findMany({
      where: { customer: { organizationId: orgId } },
      orderBy: { createdAt: "desc" },
      include: {
        customer: { select: { name: true, branchId: true } },
        recordedBy: { select: { name: true } },
      },
    }),
    db.stockLog.findMany({
      where: { organizationId: orgId },
      orderBy: { createdAt: "desc" },
      include: {
        item: { select: { name: true, sku: true } },
        recordedBy: { select: { name: true } },
        branch: { select: { name: true } },
      },
    }),
  ]);

  return { entries, creditPayments, stockLogs };
}
