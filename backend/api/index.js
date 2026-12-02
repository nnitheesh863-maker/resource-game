import http from 'node:http';
import { Server as SocketIOServer } from 'socket.io';
import { createApp } from '../src/app.js';
import { registerSocketHandlers } from '../src/sockets/socketHandler.js';

const app = createApp();
let ioAttached = false;

/**
 * Serverless Express + Socket.IO entrypoint.
 */
export default function handler(req, res) {
  if (!ioAttached && res?.socket?.server) {
    const server = res.socket.server;
    if (!server.io) {
      const io = new SocketIOServer(server, {
        path: '/socket.io',
        addTrailingSlash: false,
        cors: { origin: true, credentials: true }
      });
      registerSocketHandlers(io);
      server.io = io;
    }
    app.set('io', server.io);
    ioAttached = true;
  }

  return app(req, res);
}

export { http };
