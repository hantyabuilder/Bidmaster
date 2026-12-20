import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = "gemini-helium";

const app = express();
app.use(express.json({ limit: "2mb" }));

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    const err = new Error(
      "GEMINI_API_KEY belum dikonfigurasi pada server. Silakan periksa pengaturan Secrets."
    ) as Error & { statusCode?: number };
    err.statusCode = 500;
    throw err;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

function formatUpstreamError(error: unknown): { status: number; message: string } {
  const errObj = error as {
    status?: number;
    statusCode?: number;
    code?: number;
    message?: string;
  };
  const rawMessage = typeof errObj?.message === "string" ? errObj.message : "Terjadi kesalahan pada server AI.";
  const statusCandidate = errObj?.statusCode || errObj?.status || errObj?.code;
  const status = typeof statusCandidate === "number" && statusCandidate >= 400 && statusCandidate < 600
    ? statusCandidate
    : 500;

  if (
    rawMessage.includes("API_KEY_INVALID") ||
    rawMessage.includes("PERMISSION_DENIED") ||
    status === 403
  ) {
    return {
      status: status === 403 ? 403 : 400,
      message:
        "Kunci API Gemini tidak valid atau akses ditolak. Silakan periksa konfigurasi API key di panel Settings > Secrets.",
    };
  }
  if (rawMessage.includes("RESOURCE_EXHAUSTED") || status === 429) {
    return {
      status: 429,
      message:
        "Kuota Gemini API sedang terlampaui (429). Tunggu beberapa saat lalu coba kembali, atau gunakan API key dengan kuota lebih tinggi di Settings > Secrets.",
    };
  }
  if (rawMessage.includes("NOT_FOUND") || status === 404) {
    return {
      status: 404,
      message: `Model AI (${MODEL_NAME}) tidak ditemukan pada endpoint saat ini.`,
    };
  }
  return { status, message: rawMessage };
}

async function callGeminiWithRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const errObj = err as { status?: number; code?: number; message?: string };
      const msg = typeof errObj?.message === "string" ? errObj.message : "";
      const code = errObj?.status || errObj?.code;
      const isTransient =
        code === 429 ||
        code === 500 ||
        code === 502 ||
        code === 503 ||
        code === 504 ||
        msg.includes("UNAVAILABLE") ||
        msg.includes("DEADLINE_EXCEEDED");

      if (!isTransient || attempt === maxRetries) {
        throw err;
      }
      const delayMs = 1200 * Math.pow(2, attempt);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastError;
}

function safeJsonParse(rawText: string | undefined): Record<string, unknown> {
  const cleaned = (rawText || "")
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "");
  if (!cleaned) {
    throw new Error("Respons JSON dari model AI kosong.");
  }
  return JSON.parse(cleaned) as Record<string, unknown>;
}

function toSafeNumber(val: unknown, fallback = 0): number {
  const num = Number(val);
  return Number.isFinite(num) && num >= 0 ? num : fallback;
}

function validateBaseInputs(body: Record<string, unknown>): {
  torText: string;
  companyProfile: string;
  targetMarginPercent: number;
  budgetCeiling: string;
} | { error: string } {
  const torText = typeof body?.torText === "string" ? body.torText.trim() : "";
  const companyProfile = typeof body?.companyProfile === "string" ? body.companyProfile.trim() : "";
  const targetMarginRaw = Number(body?.targetMarginPercent);
  const targetMarginPercent = Number.isFinite(targetMarginRaw)
    ? Math.min(Math.max(targetMarginRaw, 0), 60)
    : 20;
  const budgetCeiling = typeof body?.budgetCeiling === "string" ? body.budgetCeiling.trim() : "";

  if (torText.length < 40) {
    return { error: "Isi Dokumen TOR / Spesifikasi Proyek minimal 40 karakter agar dapat dianalisis." };
  }
  if (torText.length > 60000) {
    return { error: "Dokumen TOR terlalu panjang (maksimal 60.000 karakter)." };
  }
  if (companyProfile.length < 20) {
    return { error: "Profil & Keunggulan Perusahaan minimal 20 karakter agar proposal relevan." };
  }
  return { torText, companyProfile, targetMarginPercent, budgetCeiling };
}

// ============================================================================
// AGEN 1: RFP & TOR Requirement Parser (Pembedah Syarat Tender)
// ============================================================================
const parserSchema = {
  type: "object",
  properties: {
    projectTitle: { type: "string" },
    clientName: { type: "string" },
    projectCategory: { type: "string" },
    executiveSummary: { type: "string" },
    estimatedDurationText: { type: "string" },
    requirements: {
      type: "array",
      items: {
        type: "object",
        properties: {
          id: { type: "string" },
          category: {
            type: "string",
            enum: [
              "scope_of_work",
              "timeline",
              "technical_qualification",
              "administrative_doc",
              "evaluation_criteria",
            ],
          },
          title: { type: "string" },
          description: { type: "string" },
          priority: { type: "string", enum: ["wajib", "nilai_tambah"] },
          sourceExcerpt: { type: "string" },
        },
        required: ["id", "category", "title", "description", "priority", "sourceExcerpt"],
      },
    },
    criticalDeadlines: {
      type: "array",
      items: {
        type: "object",
        properties: {
          milestone: { type: "string" },
          dateOrWindow: { type: "string" },
          notes: { type: "string" },
        },
        required: ["milestone", "dateOrWindow", "notes"],
      },
    },
    potentialAmbiguities: {
      type: "array",
      items: { type: "string" },
    },
  },
  required: [
    "projectTitle",
    "clientName",
    "projectCategory",
    "executiveSummary",
    "estimatedDurationText",
    "requirements",
    "criticalDeadlines",
    "potentialAmbiguities",
  ],
};

app.post("/api/agents/parser", async (req, res) => {
  const validated = validateBaseInputs(req.body || {});
  if ("error" in validated) {
    res.status(400).json({ error: validated.error });
    return;
  }

  try {
    const ai = getAiClient();
    const systemInstruction = `Anda adalah Agen 1: Pembedah Syarat Tender (RFP & TOR Requirement Parser) senior di konsultan pengadaan B2B Indonesia.
Tugas Anda mengekstrak SELURUH persyaratan wajib maupun nilai tambah dari dokumen TOR/RFP dalam Bahasa Indonesia yang akurat, presisi, dan terstruktur tanpa melewatkan satu detail pun.

Aturan kategori pada array "requirements":
- "scope_of_work": Ruang lingkup pekerjaan, deliverable, integrasi, SLA, pelatihan, garansi.
- "timeline": Tenggat waktu implementasi, fase pengiriman, jadwal aanwijzing/pemasukan dokumen/go-live.
- "technical_qualification": Sertifikasi perusahaan/personel, pengalaman proyek sejenis, standar keamanan/arsitektur, spesifikasi teknis.
- "administrative_doc": Legalitas, NIB, NPWP, PKP, SPT, pakta integritas, surat penawaran, jaminan penawaran/pelaksanaan, rekening koran.
- "evaluation_criteria": Bobot penilaian teknis/harga, metode evaluasi (sistem gugur/kualitas-biaya), ambang batas kelulusan.

Berikan id unik berurutan seperti "REQ-01", "REQ-02", dst. Pastikan minimal 12 hingga 24 item terstruktur yang benar-benar bersumber dari dokumen (jangan mengarang syarat di luar teks; jika informasi belum disebut di TOR, cantumkan sebagai poin di "potentialAmbiguities").`;

    const prompt = `Dokumen TOR / Spesifikasi Proyek:
${validated.torText}

Profil & Keunggulan Perusahaan Penawar (sebagai konteks relevansi):
${validated.companyProfile}

Batas Anggaran / Target Margin:
Margin target: ${validated.targetMarginPercent}%
Batas anggaran klien (jika disebut): ${validated.budgetCeiling || "Tidak ditentukan secara eksplisit"}

Ekstrak seluruh persyaratan wajib menjadi checklist terstruktur dalam format JSON sesuai skema.`;

    const interaction = await callGeminiWithRetry(() =>
      ai.interactions.create({
        model: MODEL_NAME,
        input: prompt,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: "medium" },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: parserSchema,
        },
        store: false,
      })
    );

    const parsed = safeJsonParse(interaction.output_text);
    res.json({ data: parsed });
  } catch (error) {
    const formatted = formatUpstreamError(error);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// ============================================================================
// AGEN 2: Effort & Cost Estimator (Perancang Sumber Daya & Estimasi Biaya)
// ============================================================================
const estimatorSchema = {
  type: "object",
  properties: {
    currency: { type: "string" },
    summary: { type: "string" },
    totalDurationWeeks: { type: "integer" },
    contingencyPercent: { type: "number" },
    taxPercent: { type: "number" },
    assumptions: {
      type: "array",
      items: { type: "string" },
    },
    teamRoles: {
      type: "array",
      items: {
        type: "object",
        properties: {
          role: { type: "string" },
          qty: { type: "number" },
          durationMonths: { type: "number" },
          ratePerMonth: { type: "number" },
          justification: { type: "string" },
        },
        required: ["role", "qty", "durationMonths", "ratePerMonth", "justification"],
      },
    },
    infrastructureItems: {
      type: "array",
      items: {
        type: "object",
        properties: {
          item: { type: "string" },
          category: { type: "string" },
          qty: { type: "number" },
          unit: { type: "string" },
          unitCost: { type: "number" },
          notes: { type: "string" },
        },
        required: ["item", "category", "qty", "unit", "unitCost", "notes"],
      },
    },
    wbsPhases: {
      type: "array",
      items: {
        type: "object",
        properties: {
          phaseCode: { type: "string" },
          phaseName: { type: "string" },
          weekStart: { type: "integer" },
          weekEnd: { type: "integer" },
          effortManDays: { type: "number" },
          deliverables: {
            type: "array",
            items: { type: "string" },
          },
          keyMilestone: { type: "string" },
        },
        required: [
          "phaseCode",
          "phaseName",
          "weekStart",
          "weekEnd",
          "effortManDays",
          "deliverables",
          "keyMilestone",
        ],
      },
    },
    pricingStrategyNotes: { type: "string" },
  },
  required: [
    "currency",
    "summary",
    "totalDurationWeeks",
    "contingencyPercent",
    "taxPercent",
    "assumptions",
    "teamRoles",
    "infrastructureItems",
    "wbsPhases",
    "pricingStrategyNotes",
  ],
};

app.post("/api/agents/estimator", async (req, res) => {
  const validated = validateBaseInputs(req.body || {});
  if ("error" in validated) {
    res.status(400).json({ error: validated.error });
    return;
  }

  const parserOutput = req.body?.parserOutput;
  if (!parserOutput || typeof parserOutput !== "object") {
    res.status(400).json({ error: "Hasil analisis Agen 1 (Parser) diperlukan sebelum menjalankan Agen 2." });
    return;
  }

  try {
    const ai = getAiClient();
    const systemInstruction = `Anda adalah Agen 2: Perancang Sumber Daya & Estimasi Biaya (Effort & Cost Estimator) dan Direktur Komersial berpengalaman di proyek B2B Indonesia.
Tugas Anda menyusun struktur kebutuhan tenaga ahli, infrastruktur/lisensi/material, jadwal kerja (Work Breakdown Structure / WBS), dan komponen Rencana Anggaran Biaya (RAB) dalam mata uang Rupiah (IDR) yang realistis sesuai standar pasar B2B/BUMN Indonesia.

Pedoman kalkulasi:
- Gunakan tarif pasar tenaga ahli Indonesia yang masuk akal (misal Project Manager senior Rp 28–45 jt/bln, Solution Architect Rp 32–55 jt/bln, Engineer/Developer Rp 18–35 jt/bln, QA/Security/Trainer Rp 15–28 jt/bln, sesuaikan dengan skala proyek & batas anggaran bila disebutkan).
- Pastikan seluruh komponen "qty", "durationMonths", "ratePerMonth", dan "unitCost" berupa angka numerik bulat (Rupiah penuh, bukan juta/ribu).
- Jika batas anggaran klien disebutkan, usahakan estimasi total penawaran (termasuk kontinjensi, margin target, dan PPN 11%) realistis dan kompetitif terhadap pagu tersebut.
- Pada "wbsPhases", pastikan weekStart mulai dari 1, weekEnd <= totalDurationWeeks, berurutan dan realistis sesuai durasi TOR.
- contingencyPercent biasanya 5% sampai 10%. taxPercent di Indonesia gunakan 11 (PPN 11%).
- Sistem server akan menghitung ulang subtotal, total biaya langsung, kontinjensi, margin, PPN, dan grand total secara otomatis dari angka dasar Anda.`;

    const prompt = `Hasil Ekstraksi Persyaratan (Agen 1):
${JSON.stringify(parserOutput, null, 2)}

Profil & Kapabilitas Perusahaan Kita:
${validated.companyProfile}

Target Margin Sehat: ${validated.targetMarginPercent}%
Batas Anggaran / Pagu Klien: ${validated.budgetCeiling || "Tidak ditentukan secara eksplisit — susun estimasi harga pasar wajar Indonesia"}

Susun estimasi kebutuhan tim, komponen infrastruktur/material, jadwal WBS per fase, dan strategi harga dalam JSON sesuai skema.`;

    const interaction = await callGeminiWithRetry(() =>
      ai.interactions.create({
        model: MODEL_NAME,
        input: prompt,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: "medium" },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: estimatorSchema,
        },
        store: false,
      })
    );

    const raw = safeJsonParse(interaction.output_text);

    const rawRoles = Array.isArray(raw.teamRoles) ? raw.teamRoles : [];
    const teamRoles = rawRoles.map((r) => {
      const roleObj = r as Record<string, unknown>;
      const qty = toSafeNumber(roleObj.qty, 1);
      const durationMonths = toSafeNumber(roleObj.durationMonths, 1);
      const ratePerMonth = Math.round(toSafeNumber(roleObj.ratePerMonth, 0));
      const subtotal = Math.round(qty * durationMonths * ratePerMonth);
      return {
        role: String(roleObj.role || "Tenaga Ahli"),
        qty,
        durationMonths,
        ratePerMonth,
        subtotal,
        justification: String(roleObj.justification || ""),
      };
    });

    const rawInfra = Array.isArray(raw.infrastructureItems) ? raw.infrastructureItems : [];
    const infrastructureItems = rawInfra.map((item) => {
      const obj = item as Record<string, unknown>;
      const qty = toSafeNumber(obj.qty, 1);
      const unitCost = Math.round(toSafeNumber(obj.unitCost, 0));
      const subtotal = Math.round(qty * unitCost);
      return {
        item: String(obj.item || "Komponen"),
        category: String(obj.category || "Infrastruktur"),
        qty,
        unit: String(obj.unit || "Paket"),
        unitCost,
        subtotal,
        notes: String(obj.notes || ""),
      };
    });

    const laborCost = teamRoles.reduce((acc, row) => acc + row.subtotal, 0);
    const infraCost = infrastructureItems.reduce((acc, row) => acc + row.subtotal, 0);
    const directCost = laborCost + infraCost;

    const contingencyPercent = Math.min(Math.max(toSafeNumber(raw.contingencyPercent, 5), 0), 25);
    const contingencyAmount = Math.round((directCost * contingencyPercent) / 100);
    const subtotalBeforeMargin = directCost + contingencyAmount;

    const marginPercent = validated.targetMarginPercent;
    const marginAmount = Math.round((subtotalBeforeMargin * marginPercent) / 100);
    const totalBeforeTax = subtotalBeforeMargin + marginAmount;

    const taxPercent = Math.min(Math.max(toSafeNumber(raw.taxPercent, 11), 0), 20);
    const taxAmount = Math.round((totalBeforeTax * taxPercent) / 100);
    const grandTotal = totalBeforeTax + taxAmount;

    const totalDurationWeeks = Math.max(
      1,
      Math.round(toSafeNumber(raw.totalDurationWeeks, 12))
    );

    const rawPhases = Array.isArray(raw.wbsPhases) ? raw.wbsPhases : [];
    const wbsPhases = rawPhases.map((p, idx) => {
      const obj = p as Record<string, unknown>;
      const weekStart = Math.max(1, Math.min(totalDurationWeeks, Math.round(toSafeNumber(obj.weekStart, idx + 1))));
      const weekEnd = Math.max(weekStart, Math.min(totalDurationWeeks, Math.round(toSafeNumber(obj.weekEnd, weekStart))));
      const deliverables = Array.isArray(obj.deliverables) ? obj.deliverables.map(String) : [];
      return {
        phaseCode: String(obj.phaseCode || `WBS-${idx + 1}`),
        phaseName: String(obj.phaseName || `Fase ${idx + 1}`),
        weekStart,
        weekEnd,
        durationWeeks: weekEnd - weekStart + 1,
        effortManDays: toSafeNumber(obj.effortManDays, 0),
        deliverables,
        keyMilestone: String(obj.keyMilestone || ""),
      };
    });

    const totalManDays = wbsPhases.reduce((acc, p) => acc + p.effortManDays, 0);

    const result = {
      currency: "IDR",
      summary: String(raw.summary || ""),
      totalDurationWeeks,
      totalManDays,
      assumptions: Array.isArray(raw.assumptions) ? raw.assumptions.map(String) : [],
      teamRoles,
      infrastructureItems,
      wbsPhases,
      pricingStrategyNotes: String(raw.pricingStrategyNotes || ""),
      financialSummary: {
        laborCost,
        infraCost,
        directCost,
        contingencyPercent,
        contingencyAmount,
        subtotalBeforeMargin,
        marginPercent,
        marginAmount,
        totalBeforeTax,
        taxPercent,
        taxAmount,
        grandTotal,
      },
    };

    res.json({ data: result });
  } catch (error) {
    const formatted = formatUpstreamError(error);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// ============================================================================
// AGEN 3: Technical Proposal Writer (Penulis Proposal Solusi Teknis)
// ============================================================================
app.post("/api/agents/proposal", async (req, res) => {
  const validated = validateBaseInputs(req.body || {});
  if ("error" in validated) {
    res.status(400).json({ error: validated.error });
    return;
  }

  const parserOutput = req.body?.parserOutput;
  const estimatorOutput = req.body?.estimatorOutput;
  if (!parserOutput || !estimatorOutput) {
    res.status(400).json({
      error: "Hasil dari Agen 1 dan Agen 2 diperlukan sebelum menyusun proposal teknis.",
    });
    return;
  }

  try {
    const ai = getAiClient();
    const systemInstruction = `Anda adalah Agen 3: Penulis Proposal Solusi Teknis (Principal Solution Architect & Bid Writer) untuk tender B2B dan korporasi/BUMN di Indonesia.
Tugas Anda menyusun draf proposal penawaran teknis profesional yang LENGKAP, persuasif, siap kirim, dan ditulis dalam Bahasa Indonesia korporat baku menggunakan format Markdown bersih.

Struktur wajib proposal Markdown:
# Proposal Teknis & Komersial: [Nama Proyek]
(Cantumkan blok informasi ringkas klien, penyusun, durasi, dan nilai penawaran)
## 1. Ringkasan Eksekutif
## 2. Pemahaman Kebutuhan & Tantangan Klien
(Jawab langsung seluruh persyaratan utama dari Agen 1 secara eksplisit)
## 3. Arsitektur Solusi & Keunggulan Kompetitif
(Hubungkan erat dengan profil & keunggulan perusahaan kita)
## 4. Metodologi Kerja & Penjaminan Mutu (QA/QC)
## 5. Rencana Implementasi, Deliverable & Jadwal (WBS)
(Selaras 100% dengan tabel WBS Agen 2, gunakan tabel Markdown)
## 6. Struktur Organisasi Tim & Tenaga Ahli
(Selaras dengan daftar peran tenaga ahli Agen 2, gunakan tabel Markdown)
## 7. Manajemen Risiko, Keamanan & SLA Pasca-Implementasi
## 8. Ringkasan Nilai Investasi (RAB) & Ketentuan Komersial
(Cantumkan tabel ringkasan biaya tepat sesuai angka Agen 2 dalam format Rupiah)
## 9. Kepatuhan Dokumen Administratif & Penutup

PENTING:
- Gunakan angka biaya PERSIS sesuai hasil Agen 2 (jangan mengubah total atau memunculkan angka fiktif baru).
- Hindari placeholder kosong seperti "[ISI DI SINI]" kecuali untuk data spesifik yang memang belum disediakan di profil perusahaan (beri tanda jelas seperti *[Lengkapi nomor akta/tanggal]* bila perlu).
- Langsung keluarkan dokumen Markdown murni tanpa pembungkus \`\`\`markdown.`;

    const prompt = `Dokumen TOR / Spesifikasi Proyek:
${validated.torText}

Profil & Keunggulan Perusahaan Kita:
${validated.companyProfile}

Hasil Pembedahan Syarat (Agen 1):
${JSON.stringify(parserOutput, null, 2)}

Hasil Estimasi Sumber Daya, WBS & RAB (Agen 2):
${JSON.stringify(estimatorOutput, null, 2)}

Target Margin: ${validated.targetMarginPercent}%
Batas Anggaran Klien: ${validated.budgetCeiling || "Tidak ditentukan"}

Susun draf proposal teknis dan ringkasan komersial lengkap dalam Bahasa Indonesia format Markdown siap pakai.`;

    const interaction = await callGeminiWithRetry(() =>
      ai.interactions.create({
        model: MODEL_NAME,
        input: prompt,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: "medium" },
        store: false,
      })
    );

    const rawText = (interaction.output_text || "")
      .trim()
      .replace(/^```(?:markdown|md)?\s*/i, "")
      .replace(/\s*```$/i, "");

    if (!rawText) {
      throw new Error("Draf proposal dari model AI kosong.");
    }

    const wordCount = rawText.split(/\s+/).filter(Boolean).length;
    res.json({
      data: {
        markdown: rawText,
        wordCount,
        readingTimeMinutes: Math.max(1, Math.ceil(wordCount / 200)),
      },
    });
  } catch (error) {
    const formatted = formatUpstreamError(error);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// ============================================================================
// AGEN 4: Bid Compliance & Win-Rate Auditor (Auditor Kepatuhan & Peluang Menang)
// ============================================================================
const auditorSchema = {
  type: "object",
  properties: {
    executiveVerdict: { type: "string" },
    winRatePercentage: { type: "integer" },
    readinessTier: {
      type: "string",
      enum: ["siap_ajukan", "perlu_revisi_minor", "perlu_revisi_mayor"],
    },
    coverageSummary: { type: "string" },
    adminComplianceChecklist: {
      type: "array",
      items: {
        type: "object",
        properties: {
          reqId: { type: "string" },
          requirement: { type: "string" },
          status: { type: "string", enum: ["terpenuhi", "sebagian", "belum"] },
          evidence: { type: "string" },
          actionNeeded: { type: "string" },
        },
        required: ["reqId", "requirement", "status", "evidence", "actionNeeded"],
      },
    },
    technicalComplianceChecklist: {
      type: "array",
      items: {
        type: "object",
        properties: {
          reqId: { type: "string" },
          requirement: { type: "string" },
          status: { type: "string", enum: ["terpenuhi", "sebagian", "belum"] },
          evidence: { type: "string" },
          actionNeeded: { type: "string" },
        },
        required: ["reqId", "requirement", "status", "evidence", "actionNeeded"],
      },
    },
    unmitigatedRisks: {
      type: "array",
      items: {
        type: "object",
        properties: {
          risk: { type: "string" },
          severity: { type: "string", enum: ["tinggi", "sedang", "rendah"] },
          impact: { type: "string" },
          mitigation: { type: "string" },
        },
        required: ["risk", "severity", "impact", "mitigation"],
      },
    },
    competitivenessSuggestions: {
      type: "array",
      items: {
        type: "object",
        properties: {
          title: { type: "string" },
          priority: { type: "string", enum: ["tinggi", "sedang", "rendah"] },
          recommendation: { type: "string" },
          expectedImpact: { type: "string" },
        },
        required: ["title", "priority", "recommendation", "expectedImpact"],
      },
    },
    budgetAuditNotes: { type: "string" },
  },
  required: [
    "executiveVerdict",
    "winRatePercentage",
    "readinessTier",
    "coverageSummary",
    "adminComplianceChecklist",
    "technicalComplianceChecklist",
    "unmitigatedRisks",
    "competitivenessSuggestions",
    "budgetAuditNotes",
  ],
};

app.post("/api/agents/auditor", async (req, res) => {
  const validated = validateBaseInputs(req.body || {});
  if ("error" in validated) {
    res.status(400).json({ error: validated.error });
    return;
  }

  const parserOutput = req.body?.parserOutput;
  const estimatorOutput = req.body?.estimatorOutput;
  const proposalMarkdown = typeof req.body?.proposalMarkdown === "string"
    ? req.body.proposalMarkdown
    : "";

  if (!parserOutput || !estimatorOutput || !proposalMarkdown) {
    res.status(400).json({
      error: "Hasil lengkap dari Agen 1, Agen 2, dan Agen 3 diperlukan untuk audit kepatuhan.",
    });
    return;
  }

  try {
    const ai = getAiClient();
    const systemInstruction = `Anda adalah Agen 4: Auditor Kepatuhan Tender & Peluang Menang (Bid Compliance & Win-Rate Auditor) independen dan kritis di komite evaluasi B2B/BUMN Indonesia.
Tugas Anda mengaudit SECARA OBJEKTIF dan JUJUR apakah draf proposal dari Agen 3 dan struktur RAB/WBS dari Agen 2 telah menjawab 100% syarat dari Agen 1.

Prinsip audit:
- Jangan memuji secara membabi buta. Beri status "sebagian" atau "belum" jika sebuah dokumen administratif (seperti jaminan bank, SPT, akta, sertifikasi tertentu) belum tercantum buktinya di profil perusahaan maupun draf proposal.
- Pastikan seluruh reqId yang diaudit merujuk ke id persyaratan dari Agen 1.
- Pisahkan pemeriksaan menjadi "adminComplianceChecklist" (persyaratan administratif & kualifikasi legal) dan "technicalComplianceChecklist" (lingkup kerja, timeline, kualifikasi teknis, kriteria evaluasi).
- Identifikasi potensi risiko proyek yang belum dimitigasi secara memadai (jadwal ketat, ketergantungan pihak ketiga, keamanan data, biaya tersembunyi, risiko SLA, atau ketidaksesuaian pagu).
- Berikan saran peningkatan daya saing (win themes) yang konkret dan bisa segera dieksekusi tim bid sebelum batas pemasukan dokumen.
- winRatePercentage harus realistis (0-100) berdasarkan kecocokan profil, kelengkapan dokumen, ketajaman solusi, dan kewajaran RAB.`;

    const prompt = `Hasil Ekstraksi Syarat (Agen 1):
${JSON.stringify(parserOutput, null, 2)}

Hasil Estimasi Sumber Daya & RAB (Agen 2):
${JSON.stringify(estimatorOutput, null, 2)}

Draf Proposal Teknis (Agen 3):
${proposalMarkdown}

Profil Perusahaan Kita:
${validated.companyProfile}

Batas Anggaran Klien: ${validated.budgetCeiling || "Tidak ditentukan secara eksplisit"}
Target Margin: ${validated.targetMarginPercent}%

Lakukan audit kepatuhan menyeluruh dan penilaian peluang menang dalam JSON sesuai skema.`;

    const interaction = await callGeminiWithRetry(() =>
      ai.interactions.create({
        model: MODEL_NAME,
        input: prompt,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: "high" },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: auditorSchema,
        },
        store: false,
      })
    );

    const parsed = safeJsonParse(interaction.output_text);
    const score = Math.max(0, Math.min(100, Math.round(toSafeNumber(parsed.winRatePercentage, 0))));
    res.json({
      data: {
        ...parsed,
        winRatePercentage: score,
      },
    });
  } catch (error) {
    const formatted = formatUpstreamError(error);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// ============================================================================
// Health endpoint & Vite/Static Serving
// ============================================================================
app.get("/api/health", (_req, res) => {
  res.json({ ok: true, model: MODEL_NAME });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === "production";
  if (isProd) {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      const indexFile = path.join(distPath, "index.html");
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send("Build belum tersedia. Jalankan npm run build terlebih dahulu.");
      }
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`BidMaster server berjalan pada http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Gagal memulai server:", err);
  process.exit(1);
});
