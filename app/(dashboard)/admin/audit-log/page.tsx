import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getAuditLogs } from "@/lib/actions/audit";
import { AuditLogClient } from "@/components/audit/audit-log-client";

export const metadata = { title: "Audit Log | Suppliq" };

export default async function AuditLogPage() {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") redirect("/dashboard");

  const data = await getAuditLogs();

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Audit Log</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Who did what, and when. Sales, voids, price changes, stock adjustments
          and sign-ins, alongside customer payments and stock movements
        </p>
      </div>
      <AuditLogClient data={data} currency={session?.user?.currency ?? "EUR"} />
    </div>
  );
}

