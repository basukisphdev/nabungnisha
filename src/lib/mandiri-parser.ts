import type { MerchantRule, ParsedMandiriEmail } from "./types";

const MONTH_MAP: Record<string, string> = {
  jan: "01",
  januari: "01",
  feb: "02",
  februari: "02",
  mar: "03",
  maret: "03",
  apr: "04",
  april: "04",
  mei: "05",
  may: "05",
  jun: "06",
  juni: "06",
  jul: "07",
  juli: "07",
  agu: "08",
  ags: "08",
  agustus: "08",
  aug: "08",
  sep: "09",
  sept: "09",
  september: "09",
  okt: "10",
  oktober: "10",
  oct: "10",
  nov: "11",
  november: "11",
  des: "12",
  desember: "12",
  dec: "12",
};

const DEFAULT_SAVING_KEYWORDS = ["superbank", "tabungan nikah", "deposito"];

const CATEGORY_KEYWORD_RULES: Array<{ category: string; keywords: string[] }> =
  [
    {
      category: "Belanja Harian",
      keywords: [
        "idm",
        "indomaret",
        "alfamart",
        "alfamidi",
        "superindo",
        "hypermart",
        "lottemart",
        "ranch market",
        "tokopedia",
        "shopee",
        "lazada",
        "blibli",
      ],
    },
    {
      category: "Top-up E-Wallet",
      keywords: [
        "gopay",
        "ovo",
        "dana",
        "shopeepay",
        "linkaja",
        "isaku",
        "astrapay",
      ],
    },
    {
      category: "Makan & Minum",
      keywords: [
        "kopi",
        "coffee",
        "cafe",
        "warung",
        "warteg",
        "bakso",
        "mie",
        "ayam",
        "nasi",
        "soto",
        "sate",
        "resto",
        "restoran",
        "food",
        "gofood",
        "grabfood",
        "mcd",
        "kfc",
        "hokben",
        "starbucks",
        "janji jiwa",
        "fore",
        "mixue",
        "chatime",
      ],
    },
    {
      category: "Transport",
      keywords: [
        "gojek",
        "grab",
        "maxim",
        "indrive",
        "pertamina",
        "shell",
        "bp",
        "vivo",
        "spbu",
        "parkir",
        "tol",
        "kai",
        "krl",
        "mrt",
        "transjakarta",
        "bluebird",
      ],
    },
    {
      category: "Tagihan & Pulsa",
      keywords: [
        "pln",
        "listrik",
        "pdam",
        "telkom",
        "indihome",
        "biznet",
        "myrepublic",
        "telkomsel",
        "xl",
        "indosat",
        "tri",
        "smartfren",
        "bpjs",
        "pulsa",
        "paket data",
      ],
    },
  ];

function htmlToPlainText(input: string): string {
  if (!/<[a-z][\s\S]*>/i.test(input)) {
    return input;
  }

  return input
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|tr|li|h[1-6]|table|section)>/gi, "\n")
    .replace(/<\/(td|th)>/gi, "\t")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n");
}

function normalizeLines(raw: string): string[] {
  const plain = htmlToPlainText(raw).replace(/\r\n?/g, "\n");
  return plain
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter((line) => line.length > 0);
}

export function parseRupiah(value: string | null | undefined): number {
  if (!value) return 0;
  // Example: "Rp 16.000,00" or "Rp245.000,00" or "Rp 53.600"
  const match = value.match(/Rp\s*([0-9.,]+)/i);
  const numericPart = match ? match[1] : value.replace(/[^0-9.,]/g, "");
  if (!numericPart) return 0;

  // Strip decimal part ",00" if present
  const withoutDecimal = numericPart.split(",")[0] ?? numericPart;
  const digitsOnly = withoutDecimal.replace(/\./g, "").replace(/[^0-9]/g, "");
  return digitsOnly ? Number.parseInt(digitsOnly, 10) : 0;
}

function extractFieldValue(lines: string[], labels: string[]): string | null {
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    for (const label of labels) {
      const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      // Case 1: "Label<spaces/tab>Value" on the same line
      const sameLineRegex = new RegExp(`^${escaped}\\s+(.+)$`, "i");
      const sameLineMatch = line.match(sameLineRegex);
      if (sameLineMatch) {
        return sameLineMatch[1].trim();
      }

      // Case 2: "Label" alone on a line, value on the next line
      const exactLabelRegex = new RegExp(`^${escaped}$`, "i");
      if (exactLabelRegex.test(line) && i + 1 < lines.length) {
        return lines[i + 1].trim();
      }
    }
  }
  return null;
}

function extractCounterpartyBlock(
  lines: string[],
  headerLabels: string[]
): { counterparty: string; bank_info: string } {
  const startIdx = lines.findIndex((line) =>
    headerLabels.some((label) => new RegExp(`^${label}$`, "i").test(line))
  );

  if (startIdx === -1) {
    return { counterparty: "", bank_info: "" };
  }

  const block: string[] = [];
  for (let i = startIdx + 1; i < lines.length; i += 1) {
    const line = lines[i];
    if (/^(Tanggal|Jam|Nominal|Jumlah|Biaya|Total|No\.?\s*Referensi)/i.test(line)) {
      break;
    }
    block.push(line);
    if (block.length >= 2) {
      break;
    }
  }

  return {
    counterparty: block[0] ?? "",
    bank_info: block[1] ?? "",
  };
}

function parseIndonesianDateTime(
  dateStr: string | null,
  timeStr: string | null
): string {
  const now = new Date();
  let year = now.getFullYear();
  let month = String(now.getMonth() + 1).padStart(2, "0");
  let day = String(now.getDate()).padStart(2, "0");

  if (dateStr) {
    const m = dateStr.match(/(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/);
    if (m) {
      day = m[1].padStart(2, "0");
      const monthKey = m[2].toLowerCase();
      month = MONTH_MAP[monthKey] ?? month;
      year = Number.parseInt(m[3], 10);
    }
  }

  let hour = "00";
  let minute = "00";
  let second = "00";
  if (timeStr) {
    const t = timeStr.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?/);
    if (t) {
      hour = t[1].padStart(2, "0");
      minute = t[2].padStart(2, "0");
      second = (t[3] ?? "00").padStart(2, "0");
    }
  }

  return `${year}-${month}-${day}T${hour}:${minute}:${second}+07:00`;
}

function detectSubType(
  fullText: string
): "bi_fast" | "qris" | "topup" | "transfer" | null {
  const lower = fullText.toLowerCase();
  if (lower.includes("bi fast")) {
    return "bi_fast";
  }
  if (
    lower.includes("dengan qr") ||
    lower.includes("referensi qris") ||
    lower.includes("qris")
  ) {
    return "qris";
  }
  if (lower.includes("top-up") || lower.includes("top up")) {
    return "topup";
  }
  if (lower.includes("transfer berhasil")) {
    return "transfer";
  }
  return null;
}

function classifyTransaction(params: {
  subType: "bi_fast" | "qris" | "topup" | "transfer";
  counterparty: string;
  bankInfo: string;
  note: string;
  savingKeywords: string[];
  merchantRules: MerchantRule[];
}): { type: "expense" | "saving"; category: string } {
  const haystack =
    `${params.counterparty} ${params.bankInfo} ${params.note}`.toLowerCase();

  // 1. Check user-learned merchant rules first
  for (const rule of params.merchantRules) {
    if (rule.keyword && haystack.includes(rule.keyword.toLowerCase())) {
      return {
        type: rule.type,
        category: rule.category,
      };
    }
  }

  // 2. Check saving keywords (e.g., Superbank) -> auto Tabungan Nikah
  for (const kw of params.savingKeywords) {
    const cleaned = kw.trim().toLowerCase();
    if (cleaned && haystack.includes(cleaned)) {
      return {
        type: "saving",
        category: "Tabungan Nikah",
      };
    }
  }

  // 3. Default category keyword rules
  for (const rule of CATEGORY_KEYWORD_RULES) {
    if (rule.keywords.some((kw) => haystack.includes(kw))) {
      return {
        type: "expense",
        category: rule.category,
      };
    }
  }

  // 4. Fallback by sub_type
  if (params.subType === "topup") {
    return { type: "expense", category: "Top-up E-Wallet" };
  }
  if (params.subType === "bi_fast" || params.subType === "transfer") {
    return { type: "expense", category: "Transfer" };
  }
  return { type: "expense", category: "Lainnya" };
}

export function parseMandiriEmail(
  rawTextOrHtml: string,
  savingKeywords: string[] = DEFAULT_SAVING_KEYWORDS,
  merchantRules: MerchantRule[] = []
): ParsedMandiriEmail {
  const lines = normalizeLines(rawTextOrHtml);
  const fullText = lines.join("\n");
  const lower = fullText.toLowerCase();

  // 1. Skip failed transactions (e.g., Contoh 5)
  if (
    lower.includes("tidak berhasil") ||
    lower.includes("transaksi gagal") ||
    lower.includes("yuk, ulangi transaksi")
  ) {
    return {
      ok: false,
      reason: "failed_transaction",
      message: "Transaksi tidak berhasil / gagal, diabaikan agar saldo akurat.",
    };
  }

  // 2. Detect transaction sub_type
  const subType = detectSubType(fullText);
  if (!subType) {
    return {
      ok: false,
      reason: "unrecognized_format",
      message: "Format email bukan notifikasi transaksi Livin' by Mandiri yang didukung.",
    };
  }

  // 3. Extract counterparty & bank info
  const { counterparty, bank_info } = extractCounterpartyBlock(lines, [
    "Penerima",
    "Penyedia Jasa",
  ]);

  // 4. Extract amount, fee, total
  const amountRaw = extractFieldValue(lines, [
    "Nominal Transfer",
    "Nominal Transaksi",
    "Nominal Top-up",
    "Jumlah Transfer",
  ]);
  const feeRaw = extractFieldValue(lines, [
    "Biaya Transfer",
    "Biaya Transaksi",
  ]);
  const totalRaw = extractFieldValue(lines, ["Total Transaksi"]);

  const amount = parseRupiah(amountRaw);
  const fee = parseRupiah(feeRaw);
  const parsedTotal = parseRupiah(totalRaw);
  const totalAmount = parsedTotal > 0 ? parsedTotal : amount + fee;

  if (!counterparty || amount <= 0) {
    return {
      ok: false,
      reason: "unrecognized_format",
      message: "Nominal atau penerima transaksi tidak ditemukan di email.",
    };
  }

  // 5. Extract date & time
  const dateRaw = extractFieldValue(lines, ["Tanggal"]);
  const timeRaw = extractFieldValue(lines, ["Jam"]);
  const occurredAt = parseIndonesianDateTime(dateRaw, timeRaw);

  // 6. Extract reference number & note
  const referenceNo =
    extractFieldValue(lines, ["No. Referensi BI Fast", "No. Referensi"]) ??
    `LIVIN-${occurredAt}-${amount}`;
  const rawNote = extractFieldValue(lines, ["Keterangan", "Tujuan Transaksi"]);
  const note = rawNote && rawNote !== "-" ? rawNote : "";

  // 7. Auto-classify expense vs saving & category
  const classified = classifyTransaction({
    subType,
    counterparty,
    bankInfo: bank_info,
    note,
    savingKeywords:
      savingKeywords.length > 0 ? savingKeywords : DEFAULT_SAVING_KEYWORDS,
    merchantRules,
  });

  return {
    ok: true,
    data: {
      occurred_at: occurredAt,
      type: classified.type,
      sub_type: subType,
      amount,
      fee,
      total_amount: totalAmount,
      counterparty,
      bank_info,
      category: classified.category,
      note,
      reference_no: referenceNo,
    },
  };
}
