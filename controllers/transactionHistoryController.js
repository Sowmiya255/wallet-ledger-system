
import { pool as db } from "../db.js";
import { toIST } from "../utils/timeHelper.js";

export const getTransactionHistory = async (req, res) => {
  const userId = req.userId;

  try {
    const [transactions] = await db.query(
      "SELECT type, amount, description, ref_id, created_at FROM ledger WHERE user_id = ? ORDER BY created_at DESC",
      [userId]
    );

    // Convert each UTC timestamp to IST before sending response
    const formattedTransactions = transactions.map(t => ({
      ...t,
      created_at: toIST(t.created_at)
    }));

    res.json({ transactions: formattedTransactions });
  } catch (error) {
    console.error("Error fetching history:", error);
    res.status(500).json({ message: "Server error" });
  }
};
