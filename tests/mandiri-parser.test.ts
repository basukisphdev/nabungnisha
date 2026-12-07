import assert from "node:assert/strict";
import test from "node:test";
import { parseMandiriEmail } from "../src/lib/mandiri-parser";

const CONTOH_1_BIFAST = `
Transfer dengan BI Fast
Berhasil

Halo BASUKI RAHMAT FIRMANSYAH,

Berikut adalah detail transaksi Anda:

Penerima

AAS ASTUTI
Bank Central Asia - 2831548136

Tanggal\t3 Des 2026
Jam\t12:09:56 WIB
Nominal Transfer\tRp 16.000,00
Biaya Transfer\tRp 2.500,00
Total Transaksi\tRp 18.500,00
Tujuan Transaksi\tLainnya
No. Referensi BI Fast\t20261203BMRIIDJA010O0222071006
Keterangan\t-

Rekening Sumber
BASUKI RAHMAT FIRMAN
****6829
`;

const CONTOH_2_QRIS = `
Pembayaran Berhasil

Halo BASUKI RAHMAT FIRMANSYAH ,

Berikut adalah detail transaksi Anda dengan QR:

Penerima

IDM QRIS LIVIN
Jakarta Utara - ID

Tanggal\t4 Des 2026
Jam\t08:38:31 WIB
Nominal Transaksi\tRp 53.600,00
No. Referensi\t612046041119
No. Referensi QRIS\tCPM-633842893857
Merchant PAN\t9360000071017497204
Customer PAN\t9360000812300368294
Pengakuisisi\tBank Mandiri
Terminal ID\t73565550

Sumber Dana
BASUKI RAHMAT FIRMAN
****6829
`;

const CONTOH_3_TOPUP = `
Top-up Berhasil

Halo BASUKI RAHMAT FIRMANSYAH,

Berikut adalah detail transaksi Anda:

Penyedia Jasa

GoPay Customer
****6266

Tanggal\t28 Okt 2026
Jam\t17:11:59 WIB
Nominal Top-up\tRp 245.000,00
Biaya Transaksi\tRp 1.200,00
Total Transaksi\tRp 246.200,00
No. Referensi\t702610281711541749

Rekening Sumber
BASUKI RAHMAT FIRMAN
****6829
`;

const CONTOH_4_TRANSFER = `
Transfer Berhasil

Halo BASUKI RAHMAT FIRMANSYAH,

Berikut adalah detail transaksi Anda:

Penerima

HANIF RIDAL WARITS
Bank Mandiri - 1300028312794

Tanggal\t4 Des 2026
Jam\t14:31:46 WIB
Jumlah Transfer\tRp 19.000,00
No. Referensi\t2612041122007326274
Keterangan\t-

Rekening Sumber
BASUKI RAHMAT FIRMAN
****6829
`;

const CONTOH_5_GAGAL = `
Pembayaran
Tidak Berhasil

Halo BASUKI RAHMAT FIRMANSYAH,

Berikut adalah detail transaksi Anda dengan QR:

Penerima

ABANGREDEEM 5
DEPOK - ID

Tanggal\t4 Des 2026
Jam\t13:45:40 WIB
Nominal Transaksi\tRp 240.000,00
No. Referensi\t2612041121509616787

Sumber Dana
BASUKI RAHMAT FIRMAN
****6829

Yuk, ulangi transaksi sesuai dengan kebutuhan Anda.
`;

const CONTOH_6_SUPERBANK_SAVING = `
Transfer dengan BI Fast
Berhasil

Berikut adalah detail transaksi Anda:

Penerima

BASUKI RAHMAT FIRMANSYAH
PT Super Bank Indonesia (SUPERBANK) - 100200300400

Tanggal\t5 Des 2026
Jam\t09:15:00 WIB
Nominal Transfer\tRp 2.000.000,00
Biaya Transfer\tRp 2.500,00
Total Transaksi\tRp 2.002.500,00
Tujuan Transaksi\tTabungan
No. Referensi BI Fast\t20261205BMRIIDJA010O0999999999
Keterangan\tTabungan Nikah
`;

test("Contoh 1: BI Fast parsing + fee + total", () => {
  const res = parseMandiriEmail(CONTOH_1_BIFAST);
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.data.type, "expense");
    assert.equal(res.data.sub_type, "bi_fast");
    assert.equal(res.data.counterparty, "AAS ASTUTI");
    assert.equal(res.data.bank_info, "Bank Central Asia - 2831548136");
    assert.equal(res.data.amount, 16000);
    assert.equal(res.data.fee, 2500);
    assert.equal(res.data.total_amount, 18500);
    assert.equal(res.data.occurred_at, "2026-12-03T12:09:56+07:00");
    assert.equal(res.data.reference_no, "20261203BMRIIDJA010O0222071006");
  }
});

test("Contoh 2: QRIS IDM parsing + kategori Belanja Harian", () => {
  const res = parseMandiriEmail(CONTOH_2_QRIS);
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.data.type, "expense");
    assert.equal(res.data.sub_type, "qris");
    assert.equal(res.data.counterparty, "IDM QRIS LIVIN");
    assert.equal(res.data.bank_info, "Jakarta Utara - ID");
    assert.equal(res.data.amount, 53600);
    assert.equal(res.data.fee, 0);
    assert.equal(res.data.total_amount, 53600);
    assert.equal(res.data.category, "Belanja Harian");
    assert.equal(res.data.occurred_at, "2026-12-04T08:38:31+07:00");
    assert.equal(res.data.reference_no, "612046041119");
  }
});

test("Contoh 3: Top-up GoPay parsing + biaya admin + kategori Top-up E-Wallet", () => {
  const res = parseMandiriEmail(CONTOH_3_TOPUP);
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.data.type, "expense");
    assert.equal(res.data.sub_type, "topup");
    assert.equal(res.data.counterparty, "GoPay Customer");
    assert.equal(res.data.bank_info, "****6266");
    assert.equal(res.data.amount, 245000);
    assert.equal(res.data.fee, 1200);
    assert.equal(res.data.total_amount, 246200);
    assert.equal(res.data.category, "Top-up E-Wallet");
    assert.equal(res.data.occurred_at, "2026-10-28T17:11:59+07:00");
    assert.equal(res.data.reference_no, "702610281711541749");
  }
});

test("Contoh 4: Transfer sesama Mandiri parsing", () => {
  const res = parseMandiriEmail(CONTOH_4_TRANSFER);
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.data.type, "expense");
    assert.equal(res.data.sub_type, "transfer");
    assert.equal(res.data.counterparty, "HANIF RIDAL WARITS");
    assert.equal(res.data.bank_info, "Bank Mandiri - 1300028312794");
    assert.equal(res.data.amount, 19000);
    assert.equal(res.data.fee, 0);
    assert.equal(res.data.total_amount, 19000);
    assert.equal(res.data.occurred_at, "2026-12-04T14:31:46+07:00");
    assert.equal(res.data.reference_no, "2612041122007326274");
  }
});

test("Contoh 5: Transaksi Tidak Berhasil harus diabaikan", () => {
  const res = parseMandiriEmail(CONTOH_5_GAGAL);
  assert.equal(res.ok, false);
  if (!res.ok) {
    assert.equal(res.reason, "failed_transaction");
  }
});

test("Contoh 6: Transfer ke Superbank otomatis masuk Tabungan Nikah", () => {
  const res = parseMandiriEmail(CONTOH_6_SUPERBANK_SAVING);
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.data.type, "saving");
    assert.equal(res.data.category, "Tabungan Nikah");
    assert.equal(res.data.amount, 2000000);
    assert.equal(res.data.fee, 2500);
    assert.equal(res.data.total_amount, 2002500);
  }
});

test("Contoh 7: Auto-tabungan dimatikan atau kata kunci kosong tetap jadi expense", () => {
  const disabledRes = parseMandiriEmail(
    CONTOH_6_SUPERBANK_SAVING,
    ["superbank"],
    [],
    false
  );
  assert.equal(disabledRes.ok, true);
  if (disabledRes.ok) {
    assert.equal(disabledRes.data.type, "expense");
    assert.equal(disabledRes.data.category, "Transfer");
  }

  const emptyKeywordsRes = parseMandiriEmail(
    CONTOH_6_SUPERBANK_SAVING,
    [],
    [],
    true
  );
  assert.equal(emptyKeywordsRes.ok, true);
  if (emptyKeywordsRes.ok) {
    assert.equal(emptyKeywordsRes.data.type, "expense");
  }
});
