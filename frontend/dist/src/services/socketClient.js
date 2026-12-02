import { io } from 'socket.io-client';

const DEFAULT_SOCKET_URL =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SOCKET_URL) || undefined;

/**
 * Reconnection-safe Socket.IO client for progress, session, and achievement events.
 */
export class SocketClient {
  constructor(url = DEFAULT_SOCKET_URL) {
    this.url = url;
    this.socket = null;
    this.connected = false;
  }

  connect(playerId, handlers = {}) {
    if (typeof window === 'undefined') return;
    if (this.socket) return;

    try {
      this.socket = io(this.url, {
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionAttempts: 6,
        reconnectionDelay: 1200,
        timeout: 4000,
        auth: { playerId }
      });

      this.socket.on('connect', () => {
        this.connected = true;
        this.socket.emit('player:connected', { playerId });
        handlers.onConnect?.();
      });

      this.socket.on('disconnect', () => {
        this.connected = false;
      });

      this.socket.on('progress:updated', (data) => handlers.onProgressUpdated?.(data));
      this.socket.on('achievement:unlocked', (data) => handlers.onAchievementUnlocked?.(data));
      this.socket.on('leaderboard:updated', (data) => handlers.onLeaderboardUpdated?.(data));
    } catch {
      this.connected = false;
    }
  }

  emitSessionStart(payload) {
    if (this.socket?.connected) {
      this.socket.emit('game:session-start', payload);
    }
  }

  emitSessionComplete(payload) {
    if (this.socket?.connected) {
      this.socket.emit('game:session-complete', payload);
    }
  }
}
