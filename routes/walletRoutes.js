// routes/walletRoutes.js
import express from 'express';
const router = express.Router();

// temporary test route to confirm it works
router.get('/', (req, res) => {
  res.send('Wallet routes working ✅');
});

export default router;