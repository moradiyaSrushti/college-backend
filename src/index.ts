import express from 'express';
import cors from 'cors';
import { pool } from './db';

import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

const SECRET = "college_app_secret";

const app = express();

app.use(cors());
app.use(express.json());

/* ❌ REMOVE TEMP MEMORY DB
const users: any[] = [];
*/

// ========================
// 🟢 REGISTER (DB + HASH)
// ========================
app.post('/register', async (req, res) => {
  const { email, password } = req.body;

  try {
    const userExists = await pool.query(
      "SELECT * FROM users WHERE email=$1",
      [email]
    );

    if (userExists.rows.length > 0) {
      return res.status(400).json("User already exists");
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await pool.query(
      "INSERT INTO users (email, password) VALUES ($1, $2)",
      [email, hashedPassword]
    );

    res.json("User registered");
  } catch (err) {
    console.error(err);
    res.status(500).json("Server error");
  }
});


// ========================
// 🟢 LOGIN (DB + JWT)
// ========================
app.post('/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    const result = await pool.query(
      "SELECT * FROM users WHERE email=$1",
      [email]
    );

    const user = result.rows[0];

    if (!user) return res.status(400).json("User not found");

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) return res.status(400).json("Wrong password");

    const token = jwt.sign(
      { email: user.email, id: user.id },
      SECRET,
      { expiresIn: "1h" }
    );

    res.json({ token });

  } catch (err) {
    console.error(err);
    res.status(500).json("Server error");
  }
});


// ========================
// 🛡️ TOKEN VERIFY MIDDLEWARE
// ========================
const verifyToken = (req: any, res: any, next: any) => {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return res.status(401).json("No token provided");
  }

  try {
    const token = authHeader.split(" ")[1]; // Bearer token
    const decoded = jwt.verify(token, SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json("Invalid token");
  }
};


// ========================
// 🔐 PROTECTED ROUTE
// ========================
app.get('/profile', verifyToken, (req, res) => {
  res.json("Protected data accessed 🚀");
});


// ========================
// 🏫 COLLEGES API (PROTECTED)
// ========================
app.get('/colleges', verifyToken, async (req, res) => {
  try {
    const data = await pool.query('SELECT * FROM colleges');
    res.json(data.rows);
  } catch (err) {
    res.status(500).json({ error: 'Error fetching colleges' });
  }
});


// ========================
// 🧠 PREDICTOR API
// ========================
app.get('/predict', (req, res) => {
  const rank = Number(req.query.rank);

  const colleges = [
    { name: "IIT Bombay", minRank: 1000 },
    { name: "NIT Trichy", minRank: 5000 },
    { name: "DAIICT", minRank: 10000 }
  ];

  const result = colleges.filter(c => rank <= c.minRank);

  res.json(result);
});


// ========================
// 🚀 SERVER START
// ========================
app.listen(5000, () => {
  console.log('Server running on port 5000 🚀');
});