const bcrypt = require("bcryptjs");
const db = require("../config/db");
const { signToken } = require("../utils/jwt");

async function register(req, res, next) {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ message: "Username, email, and password are required." });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters." });
    }

    const existing = await db.query("SELECT id FROM users WHERE email = $1 OR username = $2", [
      email,
      username,
    ]);

    if (existing.rowCount > 0) {
      return res.status(409).json({ message: "User with this email or username already exists." });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const userCountResult = await db.query("SELECT COUNT(*)::int AS total FROM users");
    const shouldBeAdmin = userCountResult.rows[0]?.total === 0;

    const inserted = await db.query(
      "INSERT INTO users (username, email, password_hash, is_admin) VALUES ($1, $2, $3, $4) RETURNING id, username, email, is_admin",
      [username, email, passwordHash, shouldBeAdmin]
    );

    const user = inserted.rows[0];
    const token = signToken({ userId: user.id, isAdmin: user.is_admin });

    return res.status(201).json({ user, token });
  } catch (error) {
    return next(error);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required." });
    }

    const result = await db.query(
      "SELECT id, username, email, password_hash, is_admin FROM users WHERE email = $1 LIMIT 1",
      [email]
    );

    const user = result.rows[0];

    if (!user) {
      return res.status(401).json({ message: "Invalid credentials." });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);

    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials." });
    }

    const token = signToken({ userId: user.id, isAdmin: user.is_admin });

    return res.json({
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        is_admin: Boolean(user.is_admin),
      },
      token,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  register,
  login,
};
