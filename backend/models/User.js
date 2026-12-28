const db = require("../config/db");

// Create New User
const createUser = async (name, email, phone, password, role) => {
  const query = `
    INSERT INTO users (name, email, phone, password, role)
    VALUES ($1, $2, $3, $4, $5)
    RETURNING id, name, email, phone, role, created_at
  `;

  const values = [name, email.trim().toLowerCase(), phone, password, role];

  const result = await db.query(query, values);
  return result.rows[0];
};

// Find User by Email
const findUserByEmail = async (email) => {
  const result = await db.query(
    "SELECT * FROM users WHERE lower(email) = lower(trim($1)) ORDER BY (email = $1) DESC, id LIMIT 1",
    [email]
  );

  return result.rows[0];
};

// Get All Users (Admin)
const getAllUsers = async () => {
  const result = await db.query(
    `
    SELECT id, name, email, phone, role, created_at
    FROM users
    ORDER BY created_at DESC
    `
  );

  return result.rows;
};

// Delete User By Id (Admin)
const deleteUserById = async (userId) => {
  const result = await db.query(
    "DELETE FROM users WHERE id = $1 RETURNING id",
    [userId]
  );

  return result.rows[0];
};

module.exports = {
  createUser,
  findUserByEmail,
  getAllUsers,
  deleteUserById,
};
