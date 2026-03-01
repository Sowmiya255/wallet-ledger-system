import express from 'express';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import authRoutes from './routes/authRoutes.js';
import walletRoutes from './routes/walletRoutes.js';

dotenv.config();

const app = express();
app.use(express.json());
app.use(cookieParser());

// Routes
app.use('/auth', authRoutes);
app.use('/wallet', walletRoutes);

// Root route
app.get('/', (req, res) => {
  res.send('Wallet System Backend Running 🚀');
});

// 🧩 Debug route — to check headers from Postman
app.get('/debug', (req, res) => {
  console.log("🧩 Full headers received:", req.headers);
  res.json({ headers: req.headers });
});

// Start the server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`✅ Server running on port ${PORT}`));