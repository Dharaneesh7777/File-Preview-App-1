const db = require("../config/db");

async function listUsers(req, res, next) {
  try {
    const result = await db.query(
      `SELECT
        u.id,
        u.username,
        u.email,
        u.is_admin,
        u.created_at,
        COUNT(f.id)::int AS file_count
      FROM users u
      LEFT JOIN files f ON f.user_id = u.id
      GROUP BY u.id
      ORDER BY u.created_at DESC`
    );

    return res.json(result.rows);
  } catch (error) {
    return next(error);
  }
}

async function deleteUser(req, res, next) {
  try {
    const userId = Number(req.params.id);

    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({ message: "Valid user id is required." });
    }

    if (userId === req.user.id) {
      return res.status(400).json({ message: "You cannot delete your own admin account." });
    }

    const deleted = await db.query(
      "DELETE FROM users WHERE id = $1 RETURNING id, username, email",
      [userId]
    );

    if (deleted.rowCount === 0) {
      return res.status(404).json({ message: "User not found." });
    }

    return res.json({
      message: "User deleted successfully.",
      user: deleted.rows[0],
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  listUsers,
  deleteUser,
};
