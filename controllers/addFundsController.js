import { pool as db } from "../db.js";
import { isPositiveAmount, toAmount } from "../utils/money.js";
import { resolveTransactionRef } from "../utils/transactionRef.js";
import {
  buildAddLedgerEntries,
  isBalancedLedgerEntries
} from "../utils/ledgerEntries.js";
import { resolveCounterpartyUserId } from "../utils/counterparty.js";

export const addFunds = async (req, res) => {
  const userId = req.userId;
  const { amount, description } = req.body;
  const rawAmount = toAmount(amount);
  const idempotencyKey = resolveTransactionRef(req, "add");
  let conn;

  try {
    if (!isPositiveAmount(rawAmount)) {
      return res.status(400).json({ message: "Invalid amount" });
    }

    conn = await db.getConnection();
    await conn.beginTransaction();
    const counterpartyUserId = await resolveCounterpartyUserId(conn, userId);

    const [rows] = await conn.query(
      "SELECT balance FROM wallet WHERE user_id = ? FOR UPDATE",
      [userId]
    );
    if (rows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: "Wallet not found" });
    }

    const currentBalance = Number(rows[0].balance);
    const addedAmount = rawAmount;
    const newBalance = currentBalance + addedAmount;

    await conn.query(
      "UPDATE wallet SET balance = ?, updated_at = NOW() WHERE user_id = ?",
      [newBalance, userId]
    );

    const ledgerEntries = buildAddLedgerEntries({
      transactionRef: idempotencyKey,
      userId,
      counterpartyUserId,
      amount: addedAmount,
      description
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
      message: "Funds added successfully",
      transactionRef: idempotencyKey,
      ledgerEntriesPosted: ledgerEntries.length,
      previousBalance: currentBalance.toFixed(2),
      addedAmount: addedAmount.toFixed(2),
      newBalance: newBalance.toFixed(2)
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
    console.error("Error adding funds:", error);
    res.status(500).json({ message: "Server error" });
  } finally {
    if (conn) {
      conn.release();
    }
  }
};
