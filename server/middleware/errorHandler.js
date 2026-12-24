function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function errorHandler(err, req, res, next) {
  const badInput = err.name === "ValidationError" || err.name === "CastError";
  const status = badInput ? 400 : err.status || 500;

  if (status === 500) console.error(err);
  res.status(status).json({
    message: status === 500 ? "Something went wrong" : err.message,
  });
}

module.exports = { httpError, errorHandler };
