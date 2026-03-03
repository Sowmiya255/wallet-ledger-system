import { pool as db } from "../db.js";
import { isExactSplit, isNonNegativeAmount, isPositiveAmount, toAmount } from "../utils/money.js";
import { resolveTransactionRef } from "../utils/transactionRef.js";
import {
  buildCheckoutLedgerEntries,
  isBalancedLedgerEntries
} from "../utils/ledgerEntries.js";
import { resolveCounterpartyUserId } from "../utils/counterparty.js";

export const checkout = async (req, res) => {
  const userId = req.userId;
  const { walletAmount, cardAmount, total } = req.body;
  const walletPart = toAmount(walletAmount || 0);
  const cardPart = toAmount(cardAmount || 0);
  const totalAmount = toAmount(total);
  const idempotencyKey = resolveTransactionRef(req, "checkout");
  let conn;

  try {
    if (
      !isPositiveAmount(totalAmount) ||
      !isNonNegativeAmount(walletPart) ||
      !isNonNegativeAmount(cardPart)
    ) {
      return res.status(400).json({ message: "Invalid checkout amounts" });
    }

    if (!isExactSplit(walletPart, cardPart, totalAmount)) {
      return res.status(400).json({
        message: "Invalid split",
        detail: "walletAmount + cardAmount must equal total."
      });
    }

    conn = await db.getConnection();
    await conn.beginTransaction();
    const systemUserId = await resolveCounterpartyUserId(conn, userId);

    const [rows] = await conn.query(
      "SELECT balance FROM wallet WHERE user_id = ? FOR UPDATE",
      [userId]
    );
    if (rows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: "Wallet not found" });
    }

    const currentBalance = Number(rows[0].balance);
    if (walletPart > currentBalance) {
      await conn.rollback();
      return res.status(400).json({ message: "Insufficient wallet balance" });
    }

    const newBalance = currentBalance - walletPart;
    await conn.query(
      "UPDATE wallet SET balance = ?, updated_at = NOW() WHERE user_id = ?",
      [newBalance, userId]
    );

    const ledgerEntries = buildCheckoutLedgerEntries({
      transactionRef: idempotencyKey,
      userId,
      counterpartyUserId: systemUserId,
      walletAmount: walletPart,
      cardAmount: cardPart
    });
    if (!isBalancedLedgerEntries(ledgerEntries)) {
      await conn.rollback();
      return res.status(500).json({ message: "Unbalanced ledger entries detected" });
    }

    for (const entry of ledgerEntries) {
      await conn.query(
        "INSERT INTO ledger (user_id, type, amount, description, ref_id, created_at) VALUES (?, ?, ?, ?, ?, NOW())",
        [entry.userId, entry.type, entry.amount, entry.description, entry.refId]
      );
    }

    await conn.commit();

    res.json({
      message: "Checkout successful",
      transactionRef: idempotencyKey,
      ledgerEntriesPosted: ledgerEntries.length,
      paidByWallet: walletPart.toFixed(2),
      paidByCard: cardPart.toFixed(2),
      total: totalAmount.toFixed(2),
      remainingBalance: newBalance.toFixed(2)
    });
  } catch (error) {
    if (conn) {
      await conn.rollback();
    }
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "Duplicate transaction",
        detail: "Retry with the same request key only once, or send a new key for a new transaction."
      });
    }
    console.error("Error during checkout:", error);
    res.status(500).json({ message: "Server error" });
  } finally {
    if (conn) {
      conn.release();
    }
  }
};
