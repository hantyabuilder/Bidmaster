import { useMemo, useState } from "react";
import { AlertTriangle, CheckSquare, RotateCw, Square } from "lucide-react";
import type { ParserOutput, RequirementCategory } from "../types/tender";
import { getCategoryLabel } from "../utils/exportPackage";

interface ParserViewProps {
  data: ParserOutput;
  checkedIds: string[];
  onToggleCheck: (id: string) => void;
  onRerun?: () => void;
  isBusy: boolean;
}

const FILTER_OPTIONS: Array<{ key: "all" | RequirementCategory; label: string }> = [
  { key: "all", label: "Semua" },
  { key: "scope_of_work", label: "Lingkup Kerja" },
  { key: "timeline", label: "Jadwal" },
  { key: "technical_qualification", label: "Teknis" },
  { key: "administrative_doc", label: "Administrasi" },
  { key: "evaluation_criteria", label: "Evaluasi" },
];

export function ParserView({
  data,
  checkedIds,
  onToggleCheck,
  onRerun,
  isBusy,
}: ParserViewProps) {
  const [filter, setFilter] = useState<"all" | RequirementCategory>("all");

  const filtered = useMemo(() => {
    if (filter === "all") return data.requirements;
    return data.requirements.filter((req) => req.category === filter);
  }, [data.requirements, filter]);

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: data.requirements.length };
    for (const r of data.requirements) {
      map[r.category] = (map[r.category] || 0) + 1;
    }
    return map;
  }, [data.requirements]);

  const checkedCount = data.requirements.filter((r) => checkedIds.includes(r.id)).length;
  const wajibCount = data.requirements.filter((r) => r.priority === "wajib").length;

  return (
    <div className="space-y-8 p-6 lg:p-8">
      {/* Header summary */}
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between pb-6 border-b border-slate-200">
        <div className="space-y-2 max-w-3xl">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-slate-500">
            <span>{data.clientName}</span>
            <span aria-hidden="true">·</span>
            <span>{data.projectCategory}</span>
            <span aria-hidden="true">·</span>
            <span>{data.estimatedDurationText}</span>
          </div>
          <h2 className="text-xl lg:text-2xl font-bold tracking-tight text-slate-900 text-balance">
            {data.projectTitle}
          </h2>
          <p className="text-sm leading-relaxed text-slate-600">{data.executiveSummary}</p>
        </div>

        {onRerun && (
          <button
            type="button"
            onClick={onRerun}
            disabled={isBusy}
            className="inline-flex items-center gap-2 self-start px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
            Ulangi Parser
          </button>
        )}
      </div>

      {/* Flat stats strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6 pb-6 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-slate-500">Total Persyaratan</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {data.requirements.length}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500">Syarat Wajib</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {wajibCount}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500">Ditandai Siap</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-[#0F3D5E] tabular-nums">
            {checkedCount}/{data.requirements.length}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500">Poin Perlu Klarifikasi</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-amber-700 tabular-nums">
            {data.potentialAmbiguities.length}
          </p>
        </div>
      </div>

      {/* Interactive requirement checklist */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="text-base font-semibold text-slate-900">
            Checklist Persyaratan Terstruktur
          </h3>
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-md">
            {FILTER_OPTIONS.map((opt) => {
              const count = counts[opt.key] || 0;
              if (opt.key !== "all" && count === 0) return null;
              const active = filter === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setFilter(opt.key)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {opt.label} ({count})
                </button>
              );
            })}
          </div>
        </div>

        <div className="border border-slate-200 rounded-lg overflow-hidden bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-3 w-10 text-center">Cek</th>
                  <th className="py-2.5 px-3 w-24 whitespace-nowrap">Kode</th>
                  <th className="py-2.5 px-3 w-36 whitespace-nowrap">Kategori</th>
                  <th className="py-2.5 px-3">Uraian Persyaratan & Kutipan TOR</th>
                  <th className="py-2.5 px-3 w-28 text-right whitespace-nowrap">Sifat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filtered.map((req) => {
                  const isChecked = checkedIds.includes(req.id);
                  return (
                    <tr
                      key={req.id}
                      onClick={() => onToggleCheck(req.id)}
                      className={`cursor-pointer transition-colors ${
                        isChecked ? "bg-emerald-50/40" : "hover:bg-slate-50"
                      }`}
                    >
                      <td className="py-3 px-3 text-center align-top">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleCheck(req.id);
                          }}
                          aria-label={`Tandai ${req.id} sebagai siap`}
                          className="inline-flex items-center justify-center text-slate-500 hover:text-[#0F3D5E] cursor-pointer"
                        >
                          {isChecked ? (
                            <CheckSquare className="w-4 h-4 text-emerald-700" />
                          ) : (
                            <Square className="w-4 h-4" />
                          )}
                        </button>
                      </td>
                      <td className="py-3 px-3 align-top font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {req.id}
                      </td>
                      <td className="py-3 px-3 align-top text-xs font-medium text-slate-700 whitespace-nowrap">
                        {getCategoryLabel(req.category)}
                      </td>
                      <td className="py-3 px-3 align-top">
                        <p
                          className={`font-medium text-slate-900 ${
                            isChecked ? "line-through text-slate-500" : ""
                          }`}
                        >
                          {req.title}
                        </p>
                        <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                          {req.description}
                        </p>
                        {req.sourceExcerpt && (
                          <p className="mt-1.5 text-xs text-slate-500 italic">
                            Sumber TOR: “{req.sourceExcerpt}”
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-3 align-top text-right whitespace-nowrap text-xs font-medium">
                        <span
                          className={
                            req.priority === "wajib" ? "text-red-700" : "text-slate-600"
                          }
                        >
                          {req.priority === "wajib" ? "Wajib" : "Nilai tambah"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-sm text-slate-500">
                      Tidak ada item pada kategori ini.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Deadlines & ambiguities side by side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 pt-2">
        <section className="space-y-3">
          <h3 className="text-base font-semibold text-slate-900">
            Tenggat Waktu Kritis
          </h3>
          {data.criticalDeadlines.length > 0 ? (
            <div className="border border-slate-200 rounded-lg divide-y divide-slate-200 bg-white">
              {data.criticalDeadlines.map((item, i) => (
                <div key={i} className="px-4 py-3 flex flex-col gap-0.5">
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="text-sm font-medium text-slate-900">{item.milestone}</span>
                    <span className="font-mono text-xs font-medium text-[#0F3D5E] whitespace-nowrap shrink-0 tabular-nums">
                      {item.dateOrWindow}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">{item.notes}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500">
              Tidak ada tenggat waktu spesifik yang tercantum di dokumen TOR.
            </p>
          )}
        </section>

        <section className="space-y-3">
          <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-700" aria-hidden="true" />
            Pertanyaan Klarifikasi (Aanwijzing)
          </h3>
          {data.potentialAmbiguities.length > 0 ? (
            <ul className="border border-amber-200 bg-amber-50/40 rounded-lg divide-y divide-amber-200/70">
              {data.potentialAmbiguities.map((note, i) => (
                <li key={i} className="px-4 py-3 text-sm text-slate-800 leading-relaxed">
                  <span className="font-mono text-xs text-amber-800 mr-2 tabular-nums">
                    {String(i + 1).padStart(2, "0")}.
                  </span>
                  {note}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500">
              Dokumen TOR sudah cukup jelas tanpa ambiguitas besar.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
