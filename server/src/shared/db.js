const mongoose = require('mongoose');
const config = require('./config');
const logger = require('./logger');

const connectDB = async () => {
  mongoose.set('strictQuery', true);
  await mongoose.connect(config.mongodbUri, {
    serverSelectionTimeoutMS: 5000,
  });
  logger.info('MongoDB connected', { host: mongoose.connection.host, db: mongoose.connection.name });
};

const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
    logger.info('MongoDB disconnected');
  }
};

const checkReadiness = async () => {
  if (mongoose.connection.readyState !== 1) {
    return { ready: false, state: mongoose.connection.readyState };
  }
  await mongoose.connection.db.admin().ping();
  return { ready: true, state: mongoose.connection.readyState };
};

module.exports = {
  connectDB,
  disconnectDB,
  checkReadiness,
};
