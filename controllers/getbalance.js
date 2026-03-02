import { pool as db } from "../db.js";

export const getBalance = async (req, res) => {
  const userId = req.userId;

  try {
    const [rows] = await db.query(
      "SELECT balance FROM wallet WHERE user_id = ?",
      [userId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: "Wallet not found" });
    }

    res.json({
      message: "Current wallet balance fetched successfully",
      balance: parseFloat(rows[0].balance).toFixed(2)
    });
  } catch (error) {
    console.error("Error fetching balance:", error);
    res.status(500).json({ message: "Server error" });
  }
};