// controllers/deductFundsController.js
import { pool as db } from "../db.js";

export const deductFunds = async (req, res) => {
  const userId = req.userId;
  const { amount, description } = req.body;

  try {
    if (!amount || amount <= 0)
      return res.status(400).json({ message: "Invalid amount" });

    const [rows] = await db.query("SELECT balance FROM wallet WHERE user_id = ?", [userId]);
    if (rows.length === 0)
      return res.status(404).json({ message: "Wallet not found" });

    if (rows[0].balance < amount)
      return res.status(400).json({ message: "Insufficient balance" });

    const newBalance = rows[0].balance - parseFloat(amount);

    await db.query("UPDATE wallet SET balance = ?, updated_at = NOW() WHERE user_id = ?", [newBalance, userId]);

    await db.query(
      "INSERT INTO ledger (user_id, type, amount, description, created_at) VALUES (?, 'debit', ?, ?, NOW())",
      [userId, amount, description || "Funds deducted"]
    );

    res.json({ message: "Funds deducted successfully", newBalance });
  } catch (error) {
    console.error("Error deducting funds:", error);
    res.status(500).json({ message: "Server error" });
  }
};