// controllers/authController.js
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { pool } from '../db.js';

const JWT_SECRET = process.env.JWT_SECRET;

// Register new user
export const registerUser = async (req, res) => {
  const { name, email, password } = req.body;
  let conn;
  if (!name || !email || !password) {
    return res.status(400).json({ message: 'All fields are required' });
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    conn = await pool.getConnection();
    await conn.beginTransaction();

    // insert user
    const [userResult] = await conn.query(
      'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)',
      [name, email, hashedPassword]
    );

    const userId = userResult.insertId;

    // create wallet for the user
    await conn.query('INSERT INTO wallet (user_id, balance) VALUES (?, ?)', [userId, 0]);
    await conn.commit();

    res.status(201).json({ message: 'User registered successfully' });
  } catch (err) {
    if (conn) {
      await conn.rollback();
    }
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ message: 'Email already exists' });
    }
    console.error(err);
    res.status(500).json({ message: 'Registration failed' });
  } finally {
    if (conn) {
      conn.release();
    }
  }
};

// 🔑 Login user
export const loginUser = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ message: 'Email and password required' });

  try {
    if (!JWT_SECRET) {
      return res.status(500).json({ message: 'Server auth configuration error' });
    }
    const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
    if (rows.length === 0)
      return res.status(404).json({ message: 'User not found' });

    const user = rows[0];
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) return res.status(401).json({ message: 'Invalid password' });

    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '2h' });

    res.json({ message: 'Login successful', token });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Login failed' });
  }
};

//  Get logged-in user info
export const getProfile = async (req, res) => {
  try {
    const [user] = await pool.query('SELECT id, name, email FROM users WHERE id = ?', [req.userId]);
    const [wallet] = await pool.query('SELECT balance FROM wallet WHERE user_id = ?', [req.userId]);
    res.json({ user: user[0], wallet: wallet[0] });
  } catch (err) {
    res.status(500).json({ message: 'Error fetching profile' });
  }
};
