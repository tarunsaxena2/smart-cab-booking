const db = require("../config/db");

const getVehiclesByDriver = async (driverId) =>
  (await db.query("SELECT * FROM vehicles WHERE driver_id=$1 ORDER BY id DESC", [driverId])).rows;

const createVehicle = async (driverId, v) =>
  (await db.query(
    `INSERT INTO vehicles (driver_id, vehicle_type, vehicle_name, vehicle_model, vehicle_number, vehicle_color, seating_capacity)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
    [driverId, v.vehicleType, v.vehicleName, v.vehicleModel || v.vehicleName, v.vehicleNumber, v.vehicleColor || null, v.seatingCapacity || 4]
  )).rows[0];

module.exports = { getVehiclesByDriver, createVehicle };
