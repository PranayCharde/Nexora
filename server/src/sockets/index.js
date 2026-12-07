import { Server } from 'socket.io';
import { env } from '../config/env.js';
import { AUTH_COOKIE_NAME, verifyToken } from '../utils/jwt.js';
import Membership from '../models/Membership.model.js';

function parseCookies(cookieHeader = '') {
  return cookieHeader.split(';').reduce((acc, part) => {
    const idx = part.indexOf('=');
    if (idx > -1) {
      const key = part.slice(0, idx).trim();
      const val = decodeURIComponent(part.slice(idx + 1).trim());
      acc[key] = val;
    }
    return acc;
  }, {});
}

let ioInstance = null;

export function initSocketIO(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: env.clientUrl,
      credentials: true,
    },
  });

  // Authenticate socket connection via HttpOnly JWT cookie
  io.use((socket, next) => {
    try {
      const rawCookies = socket.handshake.headers.cookie || '';
      const parsed = parseCookies(rawCookies);
      const token = parsed[AUTH_COOKIE_NAME];

      if (!token) {
        return next(new Error('Authentication required'));
      }

      const decoded = verifyToken(token);
      socket.userId = decoded.userId;
      next();
    } catch {
      next(new Error('Invalid session'));
    }
  });

  io.on('connection', (socket) => {
    // Join a tenant-scoped room only after verifying active Membership
    socket.on('workspace:join', async (businessId) => {
      if (!businessId) return;
      const membership = await Membership.findOne({
        userId: socket.userId,
        businessId,
        status: 'active',
      });
      if (!membership) return;

      // Leave previous business rooms
      for (const room of socket.rooms) {
        if (room.startsWith('business:')) socket.leave(room);
      }

      const roomName = `business:${businessId}`;
      socket.join(roomName);
      socket.activeBusinessRoom = roomName;
      io.to(roomName).emit('presence:update', {
        userId: socket.userId,
        status: 'online',
      });
    });

    socket.on('chat:typing', ({ conversationId, isTyping }) => {
      if (socket.activeBusinessRoom) {
        socket.to(socket.activeBusinessRoom).emit('chat:typing', {
          conversationId,
          userId: socket.userId,
          isTyping,
        });
      }
    });

    socket.on('disconnect', () => {
      if (socket.activeBusinessRoom) {
        io.to(socket.activeBusinessRoom).emit('presence:update', {
          userId: socket.userId,
          status: 'offline',
        });
      }
    });
  });

  ioInstance = io;
  return io;
}

export function emitToBusiness(businessId, event, payload) {
  if (!ioInstance || !businessId) return;
  ioInstance.to(`business:${businessId}`).emit(event, payload);
}
