import { pool as db } from "../db.js";
import { isExactSplit, isNonNegativeAmount, isPositiveAmount, toAmount } from "../utils/money.js";

export const checkout = async (req, res) => {
  const userId = req.userId;
  const { walletAmount, cardAmount, total, transactionRef } = req.body;
  const walletPart = toAmount(walletAmount || 0);
  const cardPart = toAmount(cardAmount || 0);
  const totalAmount = toAmount(total);
  const idempotencyKey = transactionRef || req.header("Idempotency-Key");
  const systemUserId = Number(process.env.SYSTEM_USER_ID || 0);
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

    const walletDebitRef = idempotencyKey ? `${idempotencyKey}:wallet-debit` : null;
    await conn.query(
      "INSERT INTO ledger (user_id, type, amount, description, ref_id, created_at) VALUES (?, 'debit', ?, 'Checkout Payment (Wallet)', ?, NOW())",
      [userId, walletPart, walletDebitRef]
    );

    if (walletPart > 0 && systemUserId > 0) {
      const systemCreditRef = idempotencyKey ? `${idempotencyKey}:system-credit` : null;
      await conn.query(
        "INSERT INTO ledger (user_id, type, amount, description, ref_id, created_at) VALUES (?, 'credit', ?, ?, ?, NOW())",
        [systemUserId, walletPart, `Received from user ${userId}`, systemCreditRef]
      );
    }

    if (cardPart > 0) {
      const cardRef = idempotencyKey ? `${idempotencyKey}:card` : null;
      await conn.query(
        "INSERT INTO ledger (user_id, type, amount, description, ref_id, created_at) VALUES (?, 'debit', ?, 'Checkout Payment (Card Portion)', ?, NOW())",
        [userId, cardPart, cardRef]
      );
    }

    await conn.commit();

    res.json({
      message: "Checkout successful",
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
        detail: "Use a unique Idempotency-Key or transactionRef."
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
