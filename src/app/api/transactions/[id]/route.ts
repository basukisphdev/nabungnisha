import { NextResponse, type NextRequest } from "next/server";
import { isAuthorizedApiRequest } from "@/lib/auth";
import {
  deleteTransaction,
  updateTransaction,
  upsertMerchantRule,
} from "@/lib/db";
import type { TransactionType } from "@/lib/types";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isAuthorizedApiRequest(req)) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const body = (await req.json()) as {
      type?: TransactionType;
      category?: string;
      note?: string;
      counterparty?: string;
      amount?: number;
      fee?: number;
      rememberRule?: boolean;
    };

    const updated = await updateTransaction(id, {
      type: body.type,
      category: body.category,
      note: body.note,
      counterparty: body.counterparty,
      amount: body.amount,
      fee: body.fee,
    });

    if (!updated) {
      return NextResponse.json(
        { message: "Transaksi tidak ditemukan." },
        { status: 404 }
      );
    }

    if (
      body.rememberRule &&
      updated.counterparty &&
      (updated.type === "expense" || updated.type === "saving")
    ) {
      await upsertMerchantRule({
        keyword: updated.counterparty,
        category: updated.category,
        type: updated.type,
      });
    }

    return NextResponse.json({ transaction: updated });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memperbarui transaksi.";
    return NextResponse.json({ message }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isAuthorizedApiRequest(req)) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const deleted = await deleteTransaction(id);
    if (!deleted) {
      return NextResponse.json(
        { message: "Transaksi tidak ditemukan." },
        { status: 404 }
      );
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal menghapus transaksi.";
    return NextResponse.json({ message }, { status: 500 });
  }
}
