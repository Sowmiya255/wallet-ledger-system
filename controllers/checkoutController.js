// controllers/checkoutController.js
import { pool as db } from "../db.js";

export const checkout = async (req, res) => {
  const userId = req.userId;
  const { walletAmount, cardAmount, total } = req.body;

  try {
    const [rows] = await db.query("SELECT balance FROM wallet WHERE user_id = ?", [userId]);
    if (rows.length === 0)
      return res.status(404).json({ message: "Wallet not found" });

    const currentBalance = parseFloat(rows[0].balance);

    // Wallet usage
    if (walletAmount > currentBalance)
      return res.status(400).json({ message: "Insufficient wallet balance" });

    const newBalance = currentBalance - parseFloat(walletAmount);
    await db.query("UPDATE wallet SET balance = ?, updated_at = NOW() WHERE user_id = ?", [newBalance, userId]);

    await db.query(
      "INSERT INTO ledger (user_id, type, amount, description, created_at) VALUES (?, 'debit', ?, 'Checkout Payment', NOW())",
      [userId, walletAmount]
    );

    res.json({
      message: "Checkout successful",
      paidByWallet: walletAmount,
      paidByCard: cardAmount,
      remainingBalance: newBalance
    });
  } catch (error) {
    console.error("Error during checkout:", error);
    res.status(500).json({ message: "Server error" });
  }
};