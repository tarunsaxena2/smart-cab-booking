const notFound = (req, res) =>
  res.status(404).json({ success: false, message: `API not found: ${req.method} ${req.originalUrl}` });

const errorHandler = (err, req, res, next) => {
  console.error(err);
  const dbCodes = { 23505: 409, 23503: 400, "22P02": 400, 23502: 400 };
  const status = err.status || dbCodes[err.code] || 500;
  const message =
    err.type === "entity.parse.failed" ? "Invalid JSON" :
    err.code === "23505" ? "Ye record pehle se maujood hai" :
    err.expose ? err.message :
    status < 500 ? "Invalid request data" : "Server Error";
  res.status(status).json({ success: false, message });
};

module.exports = { notFound, errorHandler };
