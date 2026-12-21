const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const { validateEnv } = require('./config/env');
const { createApp } = require('./app');
const { bootstrap } = require('./bootstrap');

async function start() {
  validateEnv();
  await connectDB();
  await bootstrap();

  const server = createApp().listen(process.env.PORT || 5000, () =>
    console.log('SJLC API listening on port ' + (process.env.PORT || 5000))
  );

  for (const sig of ['SIGTERM', 'SIGINT']) {
    process.once(sig, () =>
      server.close(async () => {
        await mongoose.disconnect();
        process.exit(0);
      })
    );
  }
  return server;
}

if (require.main === module) {
  start().catch((err) => {
    console.error('Startup failed:', err.message);
    process.exit(1);
  });
}

module.exports = { start };