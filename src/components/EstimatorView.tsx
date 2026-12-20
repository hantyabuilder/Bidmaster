import { AlertCircle, CheckCircle2, RotateCw } from "lucide-react";
import type { EstimatorOutput } from "../types/tender";
import { formatCompactIDR, formatIDR, parseBudgetCeiling } from "../utils/exportPackage";

interface EstimatorViewProps {
  data: EstimatorOutput;
  budgetCeiling: string;
  onRerun?: () => void;
  isBusy: boolean;
}

export function EstimatorView({
  data,
  budgetCeiling,
  onRerun,
  isBusy,
}: EstimatorViewProps) {
  const f = data.financialSummary;
  const ceilingNum = parseBudgetCeiling(budgetCeiling);
  const delta = ceilingNum !== null ? ceilingNum - f.grandTotal : null;
  const withinBudget = delta !== null ? delta >= 0 : null;

  return (
    <div className="space-y-8 p-6 lg:p-8">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between pb-6 border-b border-slate-200">
        <div className="space-y-1.5 max-w-3xl">
          <div className="flex flex-wrap items-center gap-x-2.5 text-xs font-medium text-slate-500">
            <span>Durasi {data.totalDurationWeeks} minggu</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{data.totalManDays} mandays</span>
            <span aria-hidden="true">·</span>
            <span>Mata uang {data.currency}</span>
          </div>
          <h2 className="text-xl lg:text-2xl font-bold tracking-tight text-slate-900">
            Rencana Anggaran Biaya (RAB) & Jadwal Kerja
          </h2>
          <p className="text-sm leading-relaxed text-slate-600">{data.summary}</p>
        </div>

        {onRerun && (
          <button
            type="button"
            onClick={onRerun}
            disabled={isBusy}
            className="inline-flex items-center gap-2 self-start px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
            Hitung Ulang RAB
          </button>
        )}
      </div>

      {/* 4-Column Financial Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 pb-6 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-slate-500">Total Biaya Langsung</p>
          <p className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
            {formatCompactIDR(f.directCost)}
          </p>
          <p className="mt-0.5 font-mono text-xs text-slate-500 tabular-nums">
            {formatIDR(f.directCost)}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500">
            Margin Target ({f.marginPercent}%)
          </p>
          <p className="mt-1 font-mono text-lg font-semibold text-emerald-700 tabular-nums">
            {formatCompactIDR(f.marginAmount)}
          </p>
          <p className="mt-0.5 font-mono text-xs text-slate-500 tabular-nums">
            {formatIDR(f.marginAmount)}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500">
            PPN ({f.taxPercent}%)
          </p>
          <p className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
            {formatCompactIDR(f.taxAmount)}
          </p>
          <p className="mt-0.5 font-mono text-xs text-slate-500 tabular-nums">
            {formatIDR(f.taxAmount)}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500">Total Nilai Penawaran</p>
          <p className="mt-1 font-mono text-lg font-semibold text-[#0F3D5E] tabular-nums">
            {formatCompactIDR(f.grandTotal)}
          </p>
          <p className="mt-0.5 font-mono text-xs text-slate-600 tabular-nums">
            {formatIDR(f.grandTotal)}
          </p>
        </div>
      </div>

      {/* Budget Ceiling Comparison */}
      {ceilingNum !== null && delta !== null && (
        <div
          className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 px-4 py-3 rounded-lg border text-sm ${
            withinBudget
              ? "bg-emerald-50/60 border-emerald-200 text-emerald-900"
              : "bg-red-50/60 border-red-200 text-red-900"
          }`}
        >
          <div className="flex items-center gap-2 font-medium">
            {withinBudget ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-700 shrink-0" aria-hidden="true" />
            )}
            <span>
              {withinBudget
                ? "Nilai penawaran berada di dalam batas anggaran klien."
                : "Nilai penawaran melampaui batas anggaran klien."}
            </span>
          </div>
          <span className="font-mono text-xs font-semibold tabular-nums whitespace-nowrap">
            {withinBudget ? "Sisa ruang: " : "Selisih lebih: "}
            {formatIDR(Math.abs(delta))}
          </span>
        </div>
      )}

      {/* WBS Horizontal Timeline */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <h3 className="text-base font-semibold text-slate-900">
            Jadwal Kerja (Work Breakdown Structure)
          </h3>
          <span className="font-mono text-xs text-slate-500 tabular-nums">
            Minggu 1 – Minggu {data.totalDurationWeeks}
          </span>
        </div>

        <div className="border border-slate-200 rounded-lg overflow-hidden bg-white">
          <div className="divide-y divide-slate-200">
            {data.wbsPhases.map((phase) => {
              const total = Math.max(data.totalDurationWeeks, 1);
              const leftPct = ((phase.weekStart - 1) / total) * 100;
              const widthPct = Math.max((phase.durationWeeks / total) * 100, 4);
              return (
                <div
                  key={phase.phaseCode}
                  className="p-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center"
                >
                  <div className="lg:col-span-5 space-y-1">
                    <div className="flex items-center gap-2 text-xs text-slate-500 font-mono tabular-nums">
                      <span>{phase.phaseCode}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        M{phase.weekStart}–M{phase.weekEnd} ({phase.durationWeeks} mgg)
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{phase.effortManDays} MD</span>
                    </div>
                    <p className="text-sm font-semibold text-slate-900">{phase.phaseName}</p>
                    <p className="text-xs text-slate-600">
                      Milestone: {phase.keyMilestone}
                    </p>
                  </div>

                  <div className="lg:col-span-7 space-y-2">
                    <div className="relative h-5 w-full bg-slate-100 rounded overflow-hidden">
                      <div
                        className="absolute top-0 bottom-0 rounded bg-[#0F3D5E]"
                        style={{
                          left: `${leftPct}%`,
                          width: `${Math.min(widthPct, 100 - leftPct)}%`,
                        }}
                      />
                    </div>
                    {phase.deliverables.length > 0 && (
                      <p className="text-xs text-slate-600 leading-relaxed">
                        <span className="font-medium text-slate-700">Deliverable:</span>{" "}
                        {phase.deliverables.join(" · ")}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Team Roles Table */}
      <section className="space-y-3">
        <h3 className="text-base font-semibold text-slate-900">
          Kebutuhan Tim & Tenaga Ahli
        </h3>
        <div className="border border-slate-200 rounded-lg overflow-hidden bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-3">Peran / Posisi</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Jml</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Durasi (Bln)</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Tarif / Bulan</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 tabular-nums">
                {data.teamRoles.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3">
                      <p className="font-medium text-slate-900">{row.role}</p>
                      <p className="text-xs text-slate-500">{row.justification}</p>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-xs text-slate-700">
                      {row.qty}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-xs text-slate-700">
                      {row.durationMonths}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-xs text-slate-700 whitespace-nowrap">
                      {formatIDR(row.ratePerMonth)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-xs font-semibold text-slate-900 whitespace-nowrap">
                      {formatIDR(row.subtotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Infrastructure & Materials Table */}
      <section className="space-y-3">
        <h3 className="text-base font-semibold text-slate-900">
          Komponen Infrastruktur, Lisensi & Material
        </h3>
        <div className="border border-slate-200 rounded-lg overflow-hidden bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-3">Komponen</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Kategori</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Vol</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Harga Satuan</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 tabular-nums">
                {data.infrastructureItems.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3">
                      <p className="font-medium text-slate-900">{row.item}</p>
                      <p className="text-xs text-slate-500">{row.notes}</p>
                    </td>
                    <td className="py-2.5 px-3 text-xs text-slate-600 whitespace-nowrap">
                      {row.category}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-xs text-slate-700 whitespace-nowrap">
                      {row.qty} {row.unit}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-xs text-slate-700 whitespace-nowrap">
                      {formatIDR(row.unitCost)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-xs font-semibold text-slate-900 whitespace-nowrap">
                      {formatIDR(row.subtotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* RAB Summary Breakdown & Assumptions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-2">
        <section className="lg:col-span-7 space-y-3">
          <h3 className="text-base font-semibold text-slate-900">
            Rekapitulasi Struktur RAB
          </h3>
          <div className="border border-slate-200 rounded-lg overflow-hidden bg-white">
            <table className="w-full text-sm border-collapse tabular-nums">
              <tbody className="divide-y divide-slate-200">
                <tr>
                  <td className="py-2.5 px-4 text-slate-600">Biaya Tenaga Ahli</td>
                  <td className="py-2.5 px-4 text-right font-mono text-slate-800 whitespace-nowrap">
                    {formatIDR(f.laborCost)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 text-slate-600">Biaya Infrastruktur & Material</td>
                  <td className="py-2.5 px-4 text-right font-mono text-slate-800 whitespace-nowrap">
                    {formatIDR(f.infraCost)}
                  </td>
                </tr>
                <tr className="bg-slate-50">
                  <td className="py-2.5 px-4 font-semibold text-slate-900">Total Biaya Langsung</td>
                  <td className="py-2.5 px-4 text-right font-mono font-semibold text-slate-900 whitespace-nowrap">
                    {formatIDR(f.directCost)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 text-slate-600">
                    Kontinjensi Risiko ({f.contingencyPercent}%)
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono text-slate-800 whitespace-nowrap">
                    {formatIDR(f.contingencyAmount)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 text-slate-600">Subtotal Sebelum Margin</td>
                  <td className="py-2.5 px-4 text-right font-mono text-slate-800 whitespace-nowrap">
                    {formatIDR(f.subtotalBeforeMargin)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 text-emerald-800 font-medium">
                    Margin Sehat ({f.marginPercent}%)
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono text-emerald-800 font-medium whitespace-nowrap">
                    {formatIDR(f.marginAmount)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-medium text-slate-900">Total Sebelum PPN</td>
                  <td className="py-2.5 px-4 text-right font-mono font-medium text-slate-900 whitespace-nowrap">
                    {formatIDR(f.totalBeforeTax)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 text-slate-600">PPN ({f.taxPercent}%)</td>
                  <td className="py-2.5 px-4 text-right font-mono text-slate-800 whitespace-nowrap">
                    {formatIDR(f.taxAmount)}
                  </td>
                </tr>
                <tr className="bg-[#0F3D5E] text-white">
                  <td className="py-3 px-4 font-semibold">
                    Total Penawaran (Termasuk PPN)
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-semibold whitespace-nowrap">
                    {formatIDR(f.grandTotal)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="lg:col-span-5 space-y-5">
          <div className="space-y-2">
            <h3 className="text-base font-semibold text-slate-900">
              Strategi Penetapan Harga
            </h3>
            <p className="text-sm leading-relaxed text-slate-600">
              {data.pricingStrategyNotes}
            </p>
          </div>
          {data.assumptions.length > 0 && (
            <div className="space-y-2 pt-4 border-t border-slate-200">
              <h3 className="text-sm font-semibold text-slate-900">
                Asumsi Perhitungan
              </h3>
              <ul className="space-y-1.5 text-xs leading-relaxed text-slate-600 list-disc pl-4">
                {data.assumptions.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
