import express from "express";
import { verifyToken } from "../middleware/authMiddleware.js";
import { addFunds } from "../controllers/addFundsController.js";
import { deductFunds } from "../controllers/deductFundsController.js";
import { getTransactionHistory } from "../controllers/transactionHistoryController.js";
import { checkout } from "../controllers/checkoutController.js";
import { getBalance } from "../controllers/getbalance.js";

const router = express.Router();

router.post("/add", verifyToken, addFunds);
router.post("/deduct", verifyToken, deductFunds);
router.get("/history", verifyToken, getTransactionHistory);
router.post("/checkout", verifyToken, checkout);
router.get("/balance", verifyToken, getBalance);

export default router;