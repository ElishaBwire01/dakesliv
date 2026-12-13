"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { equipmentApi, EquipmentSummary } from "@/lib/admin-api";

export default function EquipmentWidget() {
  const [s, setS] = useState<EquipmentSummary | null>(null);
  useEffect(() => { equipmentApi.summary().then(setS).catch(() => {}); }, []);
  if (!s) return null;

  const bg = s.overdue > 0 ? "bg-red-50" : s.due > 0 ? "bg-yellow-50" : "bg-green-50";
  const fg = s.overdue > 0 ? "text-red-800" : s.due > 0 ? "text-yellow-800" : "text-green-800";

  return (
    <Link href="/admin/equipment" className={`block rounded-md border border-[var(--paper-line)] ${bg} px-5 py-4 hover:shadow-sm`}>
      <p className="font-[family-name:var(--font-label)] text-[10px] tracking-[0.25em] uppercase opacity-70">Equipment</p>
      <p className={`mt-1 font-[family-name:var(--font-display)] text-2xl ${fg}`}>
        {s.ok} / {s.total} OK
      </p>
      {s.overdue > 0 && <p className="text-xs text-red-700">⚠️ {s.overdue} overdue</p>}
      {s.due > 0 && s.overdue === 0 && <p className="text-xs text-yellow-700">{s.due} due soon</p>}
      {!s.hasBackup && <p className="text-xs text-red-700">⚠️ No backup</p>}
    </Link>
  );
}