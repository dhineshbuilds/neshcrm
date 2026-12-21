"use client";

import { useMemo, useState } from "react";
import { Search, Mail, MessageCircle } from "lucide-react";
import {
  B2C_OUTREACH_STYLES,
  B2C_PAYMENT_STYLES,
} from "@/config/constants";
import { toWhatsAppUrl } from "@/lib/format";
import type { B2CRow } from "@/features/b2c/types";

export function B2CTable({ rows }: { rows: B2CRow[] }) {
  const [search, setSearch] = useState("");
  const [payment, setPayment] = useState("All");
  const [outreach, setOutreach] = useState("All");
  const [duplicatesOnly, setDuplicatesOnly] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (payment !== "All" && r.paymentStatus !== payment) return false;
      if (outreach !== "All" && r.outreachStatus !== outreach) return false;
      if (duplicatesOnly && !r.isDuplicate) return false;
      if (q) {
        const hay = [
          r.fullName,
          r.registerNumber,
          r.email,
          r.phone,
          r.department,
          r.program,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [rows, search, payment, outreach, duplicatesOnly]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-4 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, phone, ID..."
            className="w-full rounded-lg border border-gray-200 bg-gray-50 py-2 pr-3 pl-9 text-sm text-gray-900 placeholder:text-gray-400 focus:border-[#4500A0] focus:bg-white focus:outline-none"
          />
        </div>

        <select
          value={payment}
          onChange={(e) => setPayment(e.target.value)}
          className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 focus:border-[#4500A0] focus:outline-none"
        >
          <option value="All">All payments</option>
          <option value="Cash">Cash</option>
          <option value="GPay">GPay</option>
          <option value="Not Paid">Not Paid</option>
        </select>

        <select
          value={outreach}
          onChange={(e) => setOutreach(e.target.value)}
          className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 focus:border-[#4500A0] focus:outline-none"
        >
          <option value="All">All email statuses</option>
          <option value="Delivered">Delivered</option>
          <option value="Bounced">Bounced</option>
          <option value="Skipped (Typo)">Skipped (Typo)</option>
          <option value="Not contacted">Not contacted</option>
        </select>

        <label className="inline-flex items-center gap-2 text-xs font-medium text-gray-600 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={duplicatesOnly}
            onChange={(e) => setDuplicatesOnly(e.target.checked)}
            className="h-4 w-4 rounded border-gray-300 text-[#4500A0] focus:ring-[#4500A0]"
          />
          Duplicates only
        </label>

        <span className="ml-auto text-xs font-medium text-gray-500 tabular-nums">
          {filtered.length} of {rows.length}
        </span>
      </div>

      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gray-200 bg-gray-50 text-xs font-semibold uppercase tracking-wide text-gray-500">
              <tr className="divide-x divide-gray-200">
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Group / Year</th>
                <th className="px-4 py-3">Program</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Outreach</th>
                <th className="px-4 py-3 text-right">Contact</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((row) => (
                <tr
                  key={row.id}
                  className="divide-x divide-gray-100 transition hover:bg-gray-50/70"
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-gray-900">
                        {row.fullName}
                      </span>
                      {row.isDuplicate && (
                        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-amber-800">
                          Dup
                        </span>
                      )}
                    </div>
                    {row.email && (
                      <div className="text-xs text-gray-400">{row.email}</div>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-gray-600 whitespace-nowrap">
                    {row.registerNumber ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-600 whitespace-nowrap">
                    {row.department?.split(" - ")[0] ?? "—"}
                    {row.yearOfStudy ? ` · ${row.yearOfStudy}` : ""}
                  </td>
                  <td className="px-4 py-3 text-gray-700 whitespace-nowrap">
                    {row.program ?? "—"}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        B2C_PAYMENT_STYLES[row.paymentStatus] ??
                        "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {row.paymentStatus}
                    </span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        B2C_OUTREACH_STYLES[row.outreachStatus] ??
                        B2C_OUTREACH_STYLES["Not contacted"]
                      }`}
                    >
                      {row.outreachStatus}
                    </span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-right">
                    <div className="inline-flex items-center gap-1.5">
                      {row.email && (
                        <a
                          href={`mailto:${row.email}`}
                          title={row.email}
                          className="rounded-lg border border-gray-200 p-1.5 text-gray-500 transition hover:border-[#4500A0]/40 hover:text-[#4500A0]"
                        >
                          <Mail className="h-3.5 w-3.5" />
                        </a>
                      )}
                      {row.phone && (
                        <a
                          href={toWhatsAppUrl(row.phone)}
                          target="_blank"
                          rel="noreferrer"
                          title={`WhatsApp ${row.phone}`}
                          className="rounded-lg border border-gray-200 p-1.5 text-gray-500 transition hover:border-emerald-400 hover:text-emerald-600"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-10 text-center text-sm text-gray-500"
                  >
                    No B2C contacts match your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
