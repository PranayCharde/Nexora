import http from 'http';
import app from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { initSocketIO } from './sockets/index.js';

async function startServer() {
  await connectDB();

  const httpServer = http.createServer(app);
  initSocketIO(httpServer);

  httpServer.listen(env.port, () => {
    console.log(
      `[Server] Nexora API + Socket.IO running in ${env.nodeEnv} mode on http://localhost:${env.port}`
    );
  });

  const shutdown = () => {
    console.log('\n[Server] Shutting down gracefully...');
    httpServer.close(() => {
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer();
