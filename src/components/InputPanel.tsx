import { Loader2, Play, RotateCcw, StopCircle } from "lucide-react";
import { TENDER_SAMPLES } from "../data/samples";
import type { TenderSample } from "../types/tender";

interface InputPanelProps {
  torText: string;
  onChangeTor: (val: string) => void;
  companyProfile: string;
  onChangeProfile: (val: string) => void;
  targetMarginPercent: number;
  onChangeMargin: (val: number) => void;
  budgetCeiling: string;
  onChangeBudgetCeiling: (val: string) => void;
  activeSampleId: string | null;
  onLoadSample: (sample: TenderSample) => void;
  onRunAll: () => void;
  onStop: () => void;
  onReset: () => void;
  isRunning: boolean;
  validationError: string | null;
}

export function InputPanel({
  torText,
  onChangeTor,
  companyProfile,
  onChangeProfile,
  targetMarginPercent,
  onChangeMargin,
  budgetCeiling,
  onChangeBudgetCeiling,
  activeSampleId,
  onLoadSample,
  onRunAll,
  onStop,
  onReset,
  isRunning,
  validationError,
}: InputPanelProps) {
  return (
    <aside className="bg-white border border-slate-200 rounded-lg p-5 lg:p-6 space-y-5">
      <div className="space-y-1 pb-4 border-b border-slate-200">
        <h2 className="text-base font-bold text-slate-900">Input Dokumen Tender</h2>
        <p className="text-xs leading-relaxed text-slate-500">
          Masukkan dokumen TOR/RFP dan profil perusahaan Anda untuk diproses berurutan oleh 4 agen AI.
        </p>
      </div>

      {/* Preset Sample Buttons */}
      <div className="space-y-2">
        <span className="block text-xs font-semibold text-slate-700">
          Contoh Dokumen Tender
        </span>
        <div className="flex flex-col gap-1.5">
          {TENDER_SAMPLES.map((sample) => {
            const active = activeSampleId === sample.id;
            return (
              <button
                key={sample.id}
                type="button"
                disabled={isRunning}
                onClick={() => onLoadSample(sample)}
                className={`w-full text-left px-3 py-2 rounded-md border transition-colors disabled:opacity-50 cursor-pointer ${
                  active
                    ? "border-[#0F3D5E] bg-[#EEF4F8] text-[#0F3D5E]"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300"
                }`}
              >
                <span className="block text-xs font-semibold truncate">
                  {sample.label}
                </span>
                <span className="block text-[11px] text-slate-500 truncate">
                  {sample.sector} · {sample.budgetCeiling}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TOR Document Input */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="tor-input"
            className="text-xs font-semibold text-slate-800"
          >
            Isi Dokumen TOR / Spesifikasi Proyek
          </label>
          <span className="font-mono text-[11px] text-slate-400 tabular-nums">
            {torText.length.toLocaleString("id-ID")} kar
          </span>
        </div>
        <textarea
          id="tor-input"
          rows={9}
          value={torText}
          disabled={isRunning}
          onChange={(e) => onChangeTor(e.target.value)}
          placeholder="Tempelkan isi TOR, RFP, ruang lingkup pekerjaan, timeline, persyaratan teknis, dan dokumen administrasi tender di sini..."
          className="w-full rounded-md border border-slate-200 bg-slate-50/60 px-3 py-2.5 text-xs leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-[#0F3D5E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F3D5E]/15 disabled:opacity-60 resize-y"
        />
      </div>

      {/* Company Profile Input */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="profile-input"
            className="text-xs font-semibold text-slate-800"
          >
            Profil & Keunggulan Perusahaan Kita
          </label>
          <span className="font-mono text-[11px] text-slate-400 tabular-nums">
            {companyProfile.length.toLocaleString("id-ID")} kar
          </span>
        </div>
        <textarea
          id="profile-input"
          rows={5}
          value={companyProfile}
          disabled={isRunning}
          onChange={(e) => onChangeProfile(e.target.value)}
          placeholder="Jelaskan portofolio relevan, sertifikasi (ISO/partner), komposisi tim ahli, keunggulan solusi, dan status legalitas perusahaan..."
          className="w-full rounded-md border border-slate-200 bg-slate-50/60 px-3 py-2.5 text-xs leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-[#0F3D5E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F3D5E]/15 disabled:opacity-60 resize-y"
        />
      </div>

      {/* Margin & Budget Ceiling */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-3.5 pt-1">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="margin-input"
              className="text-xs font-semibold text-slate-800"
            >
              Target Margin Sehat (%)
            </label>
            <span className="font-mono text-xs font-semibold text-[#0F3D5E] tabular-nums">
              {targetMarginPercent}%
            </span>
          </div>
          <div className="flex items-center gap-3">
            <input
              id="margin-input"
              type="range"
              min={5}
              max={45}
              step={1}
              value={targetMarginPercent}
              disabled={isRunning}
              onChange={(e) => onChangeMargin(Number(e.target.value))}
              className="flex-1 accent-[#0F3D5E] cursor-pointer disabled:opacity-50"
            />
            <input
              type="number"
              aria-label="Nilai persentase margin"
              min={0}
              max={60}
              value={targetMarginPercent}
              disabled={isRunning}
              onChange={(e) => {
                const n = Number(e.target.value);
                if (Number.isFinite(n)) {
                  onChangeMargin(Math.min(Math.max(n, 0), 60));
                }
              }}
              className="w-16 rounded-md border border-slate-200 bg-white px-2 py-1 text-right font-mono text-xs text-slate-900 tabular-nums focus:border-[#0F3D5E] focus:outline-none focus:ring-2 focus:ring-[#0F3D5E]/15"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="budget-input"
            className="block text-xs font-semibold text-slate-800"
          >
            Batas Anggaran / Pagu Klien (Opsional)
          </label>
          <input
            id="budget-input"
            type="text"
            value={budgetCeiling}
            disabled={isRunning}
            onChange={(e) => onChangeBudgetCeiling(e.target.value)}
            placeholder="Contoh: Rp 2.000.000.000"
            className="w-full rounded-md border border-slate-200 bg-slate-50/60 px-3 py-2 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#0F3D5E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F3D5E]/15 disabled:opacity-60"
          />
        </div>
      </div>

      {/* Inline Validation Error */}
      {validationError && (
        <div
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-xs leading-relaxed text-red-800"
        >
          {validationError}
        </div>
      )}

      {/* Primary Action Controls */}
      <div className="space-y-2 pt-2 border-t border-slate-200">
        {!isRunning ? (
          <button
            type="button"
            onClick={onRunAll}
            className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-[#0F3D5E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0A2D47] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#0F3D5E] cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" aria-hidden="true" />
            Jalankan 4 Agen Berurutan
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <div className="flex-1 inline-flex items-center justify-center gap-2 rounded-md bg-[#0F3D5E]/90 px-4 py-2.5 text-sm font-semibold text-white">
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              Menganalisis...
            </div>
            <button
              type="button"
              onClick={onStop}
              className="inline-flex items-center justify-center gap-1.5 rounded-md border border-red-200 bg-white px-3 py-2.5 text-xs font-semibold text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
            >
              <StopCircle className="w-4 h-4" aria-hidden="true" />
              Batal
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={onReset}
          disabled={isRunning}
          className="w-full inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 hover:bg-slate-100 disabled:opacity-50 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          Reset Input & Hasil
        </button>
      </div>
    </aside>
  );
}
