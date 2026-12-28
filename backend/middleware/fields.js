const { body } = require("express-validator");

module.exports = {
  name: body("name").trim().isLength({ min: 1, max: 100 }).withMessage("Name 1-100 characters"),
  phone: body("phone").trim().matches(/^\+?\d{10,13}$/).withMessage("Phone me 10-13 digits likho"),
  email: body("email").trim().isEmail().isLength({ max: 150 }).withMessage("Sahi email likho"),
};
