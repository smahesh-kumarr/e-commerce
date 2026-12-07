const writeLog = (level, message, meta = {}) => {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    service: 'cloud-ecommerce-api',
    message,
    ...meta,
  };
  const serialized = JSON.stringify(entry);
  if (level === 'error') {
    console.error(serialized);
  } else if (level === 'warn') {
    console.warn(serialized);
  } else {
    console.log(serialized);
  }
};

const logger = {
  info: (message, meta) => writeLog('info', message, meta),
  warn: (message, meta) => writeLog('warn', message, meta),
  error: (message, meta) => writeLog('error', message, meta),
  debug: (message, meta) => {
    if (process.env.NODE_ENV !== 'production') {
      writeLog('debug', message, meta);
    }
  },
  withRequest: (req) => ({
    info: (message, meta = {}) => writeLog('info', message, { requestId: req?.requestId, ...meta }),
    warn: (message, meta = {}) => writeLog('warn', message, { requestId: req?.requestId, ...meta }),
    error: (message, meta = {}) => writeLog('error', message, { requestId: req?.requestId, ...meta }),
  }),
};

module.exports = logger;
