const morgan = require('morgan');
const logger = require('../logger');

morgan.token('requestId', (req) => req.requestId || 'unknown');

const requestLogger = morgan(
  (tokens, req, res) => {
    return JSON.stringify({
      requestId: tokens.requestId(req, res),
      method: tokens.method(req, res),
      path: tokens.url(req, res),
      status: Number(tokens.status(req, res)),
      contentLength: tokens.res(req, res, 'content-length') || 0,
      responseTimeMs: Number(tokens['response-time'](req, res)),
      remoteAddr: tokens['remote-addr'](req, res),
    });
  },
  {
    stream: {
      write: (message) => {
        try {
          const parsed = JSON.parse(message.trim());
          logger.info('http_request', parsed);
        } catch {
          logger.info('http_request', { raw: message.trim() });
        }
      },
    },
  }
);

module.exports = requestLogger;
