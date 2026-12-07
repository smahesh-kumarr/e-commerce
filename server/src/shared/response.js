const sendSuccess = (res, data = null, statusCode = 200) => {
  return res.status(statusCode).json({
    success: true,
    data,
    error: null,
  });
};

const sendError = (res, statusCode = 500, code = 'INTERNAL_ERROR', message = 'Internal server error', details = null) => {
  return res.status(statusCode).json({
    success: false,
    data: null,
    error: {
      code,
      message,
      ...(details ? { details } : {}),
    },
  });
};

module.exports = {
  sendSuccess,
  sendError,
};
