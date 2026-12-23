// Har response: success, message, data (purani keys bhi rehti hain)
module.exports = (req, res, next) => {
  const json = res.json.bind(res);
  res.json = (body) => {
    if (!body || typeof body.success !== "boolean") return json(body);
    const { success, message, data, errors, ...rest } = body;
    return json({ ...rest, ...(errors && { errors }), success, message: message || (success ? "OK" : "Request failed"), data: data ?? (success ? rest : null) });
  };
  next();
};
