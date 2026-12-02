import http from 'node:http';
import { Server as SocketIOServer } from 'socket.io';
import { createApp } from './app.js';
import { connectDatabase } from './config/db.js';
import { env } from './config/env.js';
import { registerSocketHandlers } from './sockets/socketHandler.js';

export async function startServer(port = env.PORT) {
  await connectDatabase();
  const app = createApp();
  const httpServer = http.createServer(app);

  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: env.ALLOWED_ORIGINS.length > 0 ? env.ALLOWED_ORIGINS : true,
      credentials: true
    }
  });
  app.set('io', io);
  registerSocketHandlers(io);

  await new Promise((resolve) => {
    httpServer.listen(port, resolve);
  });

  const address = httpServer.address();
  const activePort = typeof address === 'object' && address ? address.port : port;
  console.log(`[Bonsai Archimedes API] Listening on http://localhost:${activePort}`);

  const shutdown = () => {
    io.close();
    httpServer.close(() => process.exit(0));
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  return { app, httpServer, io, port: activePort };
}

// Start directly when executed as main entry module
const isMain = process.argv[1] && process.argv[1].endsWith('server.js');
if (isMain) {
  startServer();
}
