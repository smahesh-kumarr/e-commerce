const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const config = require('./shared/config');
const { checkReadiness } = require('./shared/db');
const { sendSuccess, sendError } = require('./shared/response');
const requestIdMiddleware = require('./shared/middleware/requestId');
const requestLogger = require('./shared/middleware/requestLogger');
const errorHandler = require('./shared/middleware/errorHandler');

const SERVICE_MOUNT_MAP = {
  'auth-service': { prefix: '/auth', load: () => require('./services/auth-service/routes') },
  'catalog-service': { prefix: '/products', load: () => require('./services/catalog-service/routes') },
  'cart-service': { prefix: '/cart', load: () => require('./services/cart-service/routes') },
  'order-service': { prefix: '/orders', load: () => require('./services/order-service/routes') },
  'payment-service': { prefix: '/payments', load: () => require('./services/payment-service/routes') },
};

const activeServiceLabel =
  config.serviceName === 'all' ? 'cloud-ecommerce-api' : config.serviceName;

const parseCorsOrigin = (rawOrigin) => {
  const trimmed = (rawOrigin || '').trim();
  if (trimmed === '*') return '*';
  return trimmed.split(',').map((o) => o.trim()).filter(Boolean);
};

const app = express();

app.set('trust proxy', 1);

app.use(helmet());
app.use(
  cors({
    origin: parseCorsOrigin(config.corsOrigin),
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Idempotency-Key', 'X-Request-Id'],
    exposedHeaders: ['X-Request-Id'],
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(requestIdMiddleware);
app.use(requestLogger);

// Kubernetes / Cloud-Native Liveness & Readiness Probes
app.get('/health', (_req, res) => {
  return sendSuccess(res, {
    status: 'alive',
    service: activeServiceLabel,
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

app.get('/ready', async (_req, res) => {
  try {
    const dbStatus = await checkReadiness();
    if (!dbStatus.ready) {
      return sendError(res, 503, 'NOT_READY', 'Database connection is not ready', dbStatus);
    }
    return sendSuccess(res, {
      status: 'ready',
      service: activeServiceLabel,
      database: 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return sendError(res, 503, 'NOT_READY', 'Readiness check failed', {
      reason: err.message,
    });
  }
});

// Versioned Microservice-Style API Modules
const apiV1 = express.Router();
if (config.serviceName === 'all') {
  Object.values(SERVICE_MOUNT_MAP).forEach(({ prefix, load }) => {
    apiV1.use(prefix, load());
  });
} else {
  const entry = SERVICE_MOUNT_MAP[config.serviceName];
  if (!entry) {
    throw new Error(
      `Unknown SERVICE_NAME "${config.serviceName}". Expected one of: all, ${Object.keys(SERVICE_MOUNT_MAP).join(', ')}`
    );
  }
  apiV1.use(entry.prefix, entry.load());
}

app.use('/api/v1', apiV1);

app.use((req, res) => {
  return sendError(res, 404, 'ROUTE_NOT_FOUND', `Route ${req.method} ${req.originalUrl} not found`, {
    requestId: req.requestId,
  });
});

app.use(errorHandler);

module.exports = app;
