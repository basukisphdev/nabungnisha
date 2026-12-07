import { ImapFlow } from "imapflow";
import { simpleParser } from "mailparser";
import {
  getMerchantRules,
  getSettings,
  insertTransactionsIgnoreDuplicates,
  updateSettings,
  type CreateTransactionInput,
} from "./db";
import { parseMandiriEmail } from "./mandiri-parser";
import type { SyncResult } from "./types";

const LIVIN_SENDER = "noreply.livin@bankmandiri.co.id";
const MAX_UIDS_PER_SYNC = 40;

export function isImapConfigured(): boolean {
  const user = process.env.GMAIL_USER?.trim();
  const pass = process.env.GMAIL_APP_PASSWORD?.trim();
  return Boolean(user && pass);
}

export async function syncMandiriEmails(
  explicitDaysBack?: number
): Promise<SyncResult> {
  const settings = await getSettings();

  if (!isImapConfigured()) {
    return {
      ok: false,
      configured: false,
      scanned: 0,
      parsed: 0,
      inserted: 0,
      skippedFailed: 0,
      skippedDuplicate: 0,
      skippedUnrecognized: 0,
      lastSyncedAt: settings.last_synced_at,
      message:
        "Gmail IMAP belum dikonfigurasi (GMAIL_USER & GMAIL_APP_PASSWORD kosong di .env). Gunakan mode Paste Email di menu Transaksi atau isi .env terlebih dahulu.",
    };
  }

  const user = process.env.GMAIL_USER!.trim();
  const pass = process.env.GMAIL_APP_PASSWORD!.trim().replace(/\s+/g, "");
  const merchantRules = await getMerchantRules();

  // Incremental sync: if no explicit daysBack and we synced before, look back from last_synced_at - 24h
  let sinceDate: Date;
  if (explicitDaysBack !== undefined && explicitDaysBack > 0) {
    sinceDate = new Date(Date.now() - explicitDaysBack * 24 * 60 * 60 * 1000);
  } else if (settings.last_synced_at) {
    const lastSyncMs = new Date(settings.last_synced_at).getTime();
    sinceDate = Number.isNaN(lastSyncMs)
      ? new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
      : new Date(lastSyncMs - 24 * 60 * 60 * 1000);
  } else {
    sinceDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  }

  const client = new ImapFlow({
    host: "imap.gmail.com",
    port: 993,
    secure: true,
    auth: { user, pass },
    logger: false,
  });

  let scanned = 0;
  let parsedCount = 0;
  let skippedFailed = 0;
  let skippedUnrecognized = 0;
  const toInsert: CreateTransactionInput[] = [];

  try {
    await client.connect();
    const lock = await client.getMailboxLock("INBOX");

    try {
      const uids = await client.search(
        {
          from: LIVIN_SENDER,
          since: sinceDate,
        },
        { uid: true }
      );

      if (uids && uids.length > 0) {
        const targetUids = uids.slice(-MAX_UIDS_PER_SYNC);
        for await (const msg of client.fetch(
          targetUids,
          { source: true, uid: true },
          { uid: true }
        )) {
          scanned += 1;
          if (!msg.source) continue;

          const parsedMail = await simpleParser(msg.source);
          const rawBody =
            parsedMail.text && parsedMail.text.trim().length > 0
              ? parsedMail.text
              : typeof parsedMail.html === "string"
                ? parsedMail.html
                : "";

          if (!rawBody) {
            skippedUnrecognized += 1;
            continue;
          }

          const result = parseMandiriEmail(
            rawBody,
            settings.saving_keywords,
            merchantRules,
            settings.auto_saving_enabled
          );

          if (!result.ok) {
            if (result.reason === "failed_transaction") {
              skippedFailed += 1;
            } else {
              skippedUnrecognized += 1;
            }
            continue;
          }

          parsedCount += 1;
          toInsert.push({
            ...result.data,
            source: "email_mandiri",
          });
        }
      }
    } finally {
      lock.release();
    }

    await client.logout();
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Gagal terhubung ke Gmail IMAP.";
    return {
      ok: false,
      configured: true,
      scanned,
      parsed: parsedCount,
      inserted: 0,
      skippedFailed,
      skippedDuplicate: 0,
      skippedUnrecognized,
      lastSyncedAt: settings.last_synced_at,
      message: `Gagal sync Gmail IMAP: ${msg}`,
    };
  }

  const { inserted, skippedDuplicate } =
    await insertTransactionsIgnoreDuplicates(toInsert);

  const nowIso = new Date().toISOString();
  await updateSettings({ last_synced_at: nowIso });

  return {
    ok: true,
    configured: true,
    scanned,
    parsed: parsedCount,
    inserted,
    skippedFailed,
    skippedDuplicate,
    skippedUnrecognized,
    lastSyncedAt: nowIso,
    message:
      inserted > 0
        ? `Berhasil menambahkan ${inserted} transaksi baru dari email Livin' by Mandiri.`
        : `Sync selesai (${scanned} email dicek). Belum ada transaksi baru.`,
  };
}
