"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Power, MapPin, Phone, Users, GitBranch, Upload } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BranchDialog } from "@/components/admin/branch-dialog";
import { CsvImportDialog } from "@/components/ui/csv-import-dialog";
import { toggleBranchActive, importBranches } from "@/lib/actions/branches";
import type { BranchRow } from "@/lib/actions/branches";
import { cn } from "@/lib/utils";
import { DISPLAY_LOCALE } from "@/lib/format";

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString(DISPLAY_LOCALE, { day: "2-digit", month: "short", year: "numeric" });
}

interface Props { branches: BranchRow[] }

export function BranchesClient({ branches }: Props) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editBranch, setEditBranch] = useState<BranchRow | null>(null);
  const [csvOpen, setCsvOpen] = useState(false);

  function refresh() {
    setDialogOpen(false);
    setEditBranch(null);
    startTransition(() => router.refresh());
  }

  async function handleToggle(id: string) {
    setTogglingId(id);
    await toggleBranchActive(id);
    setTogglingId(null);
    startTransition(() => router.refresh());
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-slate-400">{branches.length} branch{branches.length !== 1 ? "es" : ""}</p>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" className="gap-1.5" onClick={() => setCsvOpen(true)}>
            <Upload className="h-3.5 w-3.5" /> Import CSV
          </Button>
          <Button size="sm" className="gap-1.5" onClick={() => { setEditBranch(null); setDialogOpen(true); }}>
            <Plus className="h-3.5 w-3.5" /> Add branch
          </Button>
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white overflow-hidden [&_th]:h-8 [&_th]:py-2 [&_th]:text-[11px] [&_td]:py-2 [&_td]:align-middle">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50 hover:bg-slate-50">
              <TableHead className="w-10 text-center text-slate-400">#</TableHead>
              <TableHead className="min-w-[140px]">Name</TableHead>
              <TableHead>Address</TableHead>
              <TableHead className="w-32">Phone</TableHead>
              <TableHead className="w-20 text-right">Staff</TableHead>
              <TableHead className="w-24 text-right">Customers</TableHead>
              <TableHead className="w-20 text-right">Sales</TableHead>
              <TableHead className="w-20">Status</TableHead>
              <TableHead className="w-28 whitespace-nowrap">Created</TableHead>
              <TableHead className="w-20 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {branches.length === 0 ? (
              <TableRow>
                <TableCell colSpan={10} className="py-10 text-center text-xs text-slate-400">
                  <GitBranch className="h-7 w-7 mx-auto mb-1.5 opacity-30" />
                  No branches yet.
                </TableCell>
              </TableRow>
            ) : (
              branches.map((b, idx) => {
                const isToggling = togglingId === b.id;
                return (
                  <TableRow key={b.id} className={cn("hover:bg-slate-50/60", !b.isActive && "opacity-60 bg-slate-50")}>
                    <TableCell className="text-center text-xs font-medium text-slate-400 tabular-nums">{idx + 1}</TableCell>
                    <TableCell className="text-xs font-semibold text-slate-800">{b.name}</TableCell>
                    <TableCell className="text-xs text-slate-500">
                      {b.address ? (
                        <span className="flex items-center gap-1">
                          <MapPin className="h-3 w-3 text-slate-300 shrink-0" />{b.address}
                        </span>
                      ) : <span className="text-slate-300">-</span>}
                    </TableCell>
                    <TableCell className="text-xs text-slate-500">
                      {b.phone ? (
                        <span className="flex items-center gap-1">
                          <Phone className="h-3 w-3 text-slate-300 shrink-0" />{b.phone}
                        </span>
                      ) : <span className="text-slate-300">-</span>}
                    </TableCell>
                    <TableCell className="text-right">
                      <span className="flex items-center justify-end gap-1 text-xs text-slate-600">
                        <Users className="h-3 w-3 text-slate-300" />{b._count.users}
                      </span>
                    </TableCell>
                    <TableCell className="text-right text-xs text-slate-600">{b._count.customers}</TableCell>
                    <TableCell className="text-right text-xs text-slate-600">{b._count.sales}</TableCell>
                    <TableCell>
                      <Badge className={cn("text-[10px] font-medium border px-1.5 py-0",
                        b.isActive ? "bg-green-50 text-green-700 border-green-200" : "bg-slate-100 text-slate-500 border-slate-200"
                      )}>
                        {b.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-slate-500 tabular-nums">{fmtDate(b.createdAt)}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-0.5">
                        <Button size="icon" variant="ghost" className="h-6 w-6 text-slate-400 hover:text-blue-600"
                          title="Edit branch" onClick={() => { setEditBranch(b); setDialogOpen(true); }}>
                          <Pencil className="h-3 w-3" />
                        </Button>
                        <Button size="icon" variant="ghost"
                          className={cn("h-6 w-6", b.isActive ? "text-slate-300 hover:text-red-500" : "text-slate-300 hover:text-green-600")}
                          title={b.isActive ? "Deactivate" : "Reactivate"}
                          disabled={isToggling}
                          onClick={() => handleToggle(b.id)}>
                          <Power className="h-3 w-3" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      <BranchDialog
        open={dialogOpen}
        onClose={() => { setDialogOpen(false); setEditBranch(null); }}
        branch={editBranch}
        onSuccess={refresh}
      />

      <CsvImportDialog
        open={csvOpen}
        onClose={() => setCsvOpen(false)}
        onSuccess={() => startTransition(() => router.refresh())}
        title="Import branches"
        formatCols={[
          { key: "name",    required: true,  note: "Branch name (must be unique, min 2 characters)" },
          { key: "address", required: false, note: "Street address" },
          { key: "phone",   required: false, note: "Branch phone number" },
          { key: "paybill", required: false, note: "Payment / paybill reference" },
          { key: "pin",     required: false, note: "Branch PIN" },
        ]}
        previewCols={[
          { key: "name",    label: "Name" },
          { key: "address", label: "Address" },
          { key: "phone",   label: "Phone" },
        ]}
        exampleRows={[["Main Branch", "123 High Street", "+1 555 0100", "", ""]]}
        onImport={importBranches}
      />
    </div>
  );
}
