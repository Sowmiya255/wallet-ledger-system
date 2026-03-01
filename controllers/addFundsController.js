import { pool as db } from "../db.js";

export const addFunds = async (req, res) => {
  const userId = req.userId;
  const { amount, description } = req.body;

  try {
    // Validate amount
    if (!amount || amount <= 0)
      return res.status(400).json({ message: "Invalid amount" });

    // Fetch current balance
    const [rows] = await db.query("SELECT balance FROM wallet WHERE user_id = ?", [userId]);
    if (rows.length === 0)
      return res.status(404).json({ message: "Wallet not found" });

    // Convert to number and add
    const currentBalance = parseFloat(rows[0].balance);
    const addedAmount = parseFloat(amount);
    const newBalance = currentBalance + addedAmount;

    // Update wallet
    await db.query(
      "UPDATE wallet SET balance = ?, updated_at = NOW() WHERE user_id = ?",
      [newBalance, userId]
    );

    // Insert into ledger
    await db.query(
      "INSERT INTO ledger (user_id, type, amount, description, created_at) VALUES (?, 'credit', ?, ?, NOW())",
      [userId, addedAmount, description || "Funds added"]
    );

    // Return clean response
    res.json({
      message: "Funds added successfully",
      previousBalance: currentBalance.toFixed(2),
      addedAmount: addedAmount.toFixed(2),
      newBalance: newBalance.toFixed(2)
    });
  } catch (error) {
    console.error("Error adding funds:", error);
    res.status(500).json({ message: "Server error" });
  }
};