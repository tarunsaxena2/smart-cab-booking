const db = require("../config/db");

// Create Driver
const createDriver = async (
  userId,
  licenseNumber,
  experience
) => {
  const query = `
    INSERT INTO drivers
    (
      user_id,
      license_number,
      experience
    )
    VALUES ($1,$2,$3)
    RETURNING *;
  `;

  const result = await db.query(query, [
    userId,
    licenseNumber,
    experience,
  ]);

  return result.rows[0];
};

// Find Driver By User ID
const findDriverByUserId = async (userId) => {
  const result = await db.query(
    "SELECT * FROM drivers WHERE user_id=$1",
    [userId]
  );

  return result.rows[0];
};

// Update Driver Details
const updateDriver = async (driverId, licenseNumber, experience) => {
  const result = await db.query(
    "UPDATE drivers SET verified = verified AND license_number=$1, license_number=$1, experience=$2 WHERE id=$3 RETURNING *",
    [licenseNumber, experience, driverId]
  );
  return result.rows[0];
};

// Update Driver Availability
const updateAvailability = async (
  driverId,
  availability
) => {
  const result = await db.query(
    `
    UPDATE drivers
    SET availability=$1
    WHERE id=$2
    RETURNING *;
    `,
    [availability, driverId]
  );

  return result.rows[0];
};

// Get All Drivers with user info (Admin)
const getAllDrivers = async () => {
  const result = await db.query(
    `
    SELECT
      d.id,
      d.license_number,
      d.experience,
      d.availability,
      d.rating,
      u.name,
      u.email,
      u.phone
    FROM drivers d
    JOIN users u ON u.id = d.user_id
    ORDER BY d.id DESC
    `
  );

  return result.rows;
};

// Delete Driver By Id (Admin)
const deleteDriverById = async (driverId) => {
  const result = await db.query(
    "DELETE FROM drivers WHERE id = $1 RETURNING id",
    [driverId]
  );

  return result.rows[0];
};

module.exports = {
  createDriver,
  updateDriver,
  findDriverByUserId,
  updateAvailability,
  getAllDrivers,
  deleteDriverById,
};
