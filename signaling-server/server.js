/**
 * WebRTC Signaling Server for HRMS Voice Calls & Real-time Chat
 * 
 * Node.js WebSocket server for real-time signaling and messaging.
 * All call lifecycle management is handled by PHP backend.
 * 
 * This server handles:
 * - JWT authentication
 * - Call room management
 * - SDP offer/answer relay
 * - ICE candidate relay
 * - Real-time chat messaging
 * - Online status tracking
 */

require('dotenv').config();
const http = require('http');
const https = require('https');
const fs = require('fs');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');

// Configuration
const config = {
  port: process.env.PORT || 8080,
  jwtSecret: process.env.JWT_SECRET || 'your-jwt-secret-key',
  corsOrigins: process.env.CORS_ORIGINS 
    ? process.env.CORS_ORIGINS.split(',') 
    : ['http://localhost:5173', 'http://localhost:3000'],
  sslEnabled: process.env.SSL_ENABLED === 'true',
  sslCert: process.env.SSL_CERT_PATH || '',
  sslKey: process.env.SSL_KEY_PATH || '',
};

// Create HTTP/HTTPS server
let server;
if (config.sslEnabled && config.sslCert && config.sslKey) {
  server = https.createServer({
    cert: fs.readFileSync(config.sslCert),
    key: fs.readFileSync(config.sslKey),
  });
  console.log('🔒 SSL enabled');
} else {
  server = http.createServer();
  console.log('⚠️  SSL disabled - use reverse proxy for production');
}

// Initialize Socket.IO
const io = new Server(server, {
  cors: {
    origin: config.corsOrigins,
    methods: ['GET', 'POST'],
    credentials: true,
  },
  pingTimeout: 60000,
  pingInterval: 25000,
});

// Store active connections and calls
const authenticatedUsers = new Map(); // socketId -> { userId, user }
const activeCallRooms = new Map();    // callRoomId -> Set of socketIds
const userSockets = new Map();        // userId -> socketId
const onlineUsers = new Map();        // userId -> { socketId, lastSeen, status }
const chatRooms = new Map();          // conversationId -> Set of socketIds

/**
 * Generate call room ID from call details
 */
function getCallRoomId(callId, callerId, receiverId) {
  return `call_${callId}_${Math.min(callerId, receiverId)}_${Math.max(callerId, receiverId)}`;
}

/**
 * Verify JWT token
 */
function verifyToken(token) {
  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    return decoded;
  } catch (error) {
    console.error('JWT verification failed:', error.message);
    return null;
  }
}

/**
 * Log with timestamp
 */
function log(message, ...args) {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${message}`, ...args);
}

// Socket.IO connection handling
io.on('connection', (socket) => {
  log(`New connection: ${socket.id}`);

  /**
   * Authentication
   * Client sends JWT token to authenticate
   */
  socket.on('auth', (data) => {
    const { token } = data;
    
    if (!token) {
      socket.emit('auth_error', { message: 'Token required' });
      return;
    }

    const decoded = verifyToken(token);
    if (!decoded) {
      socket.emit('auth_error', { message: 'Invalid token' });
      return;
    }

    const userId = decoded.user_id || decoded.id || decoded.sub;
    if (!userId) {
      socket.emit('auth_error', { message: 'Invalid token payload' });
      return;
    }

    // Store authenticated user
    authenticatedUsers.set(socket.id, {
      userId: parseInt(userId),
      user: decoded,
    });

    // Map user to socket for direct messaging
    userSockets.set(parseInt(userId), socket.id);

    // Track online status
    onlineUsers.set(parseInt(userId), {
      socketId: socket.id,
      lastSeen: new Date(),
      status: 'online'
    });

    // Broadcast online status to all connected users
    socket.broadcast.emit('user_online', { 
      userId: parseInt(userId),
      status: 'online'
    });

    log(`User ${userId} authenticated (socket: ${socket.id})`);
    socket.emit('auth_success', { userId });

    // Send current online users list
    const onlineUserIds = Array.from(onlineUsers.keys());
    socket.emit('online_users', { users: onlineUserIds });
  });

  /**
   * Join a chat conversation room
   */
  socket.on('join_chat', (data) => {
    const authUser = authenticatedUsers.get(socket.id);
    if (!authUser) {
      socket.emit('error', { message: 'Not authenticated' });
      return;
    }

    const { conversationId } = data;
    if (!conversationId) {
      socket.emit('error', { message: 'Missing conversation ID' });
      return;
    }

    const chatRoomId = `chat_${conversationId}`;
    socket.join(chatRoomId);

    // Track chat room participants
    if (!chatRooms.has(conversationId)) {
      chatRooms.set(conversationId, new Set());
    }
    chatRooms.get(conversationId).add(socket.id);

    log(`User ${authUser.userId} joined chat room: ${chatRoomId}`);
    socket.emit('joined_chat', { conversationId });
  });

  /**
   * Leave a chat conversation room
   */
  socket.on('leave_chat', (data) => {
    const authUser = authenticatedUsers.get(socket.id);
    if (!authUser) return;

    const { conversationId } = data;
    if (!conversationId) return;

    const chatRoomId = `chat_${conversationId}`;
    socket.leave(chatRoomId);

    // Remove from tracking
    const roomParticipants = chatRooms.get(conversationId);
    if (roomParticipants) {
      roomParticipants.delete(socket.id);
      if (roomParticipants.size === 0) {
        chatRooms.delete(conversationId);
      }
    }

    log(`User ${authUser.userId} left chat room: ${chatRoomId}`);
  });

  /**
   * Send a chat message (relay to other participants)
   */
  socket.on('chat_message', (data) => {
    const authUser = authenticatedUsers.get(socket.id);
    if (!authUser) {
      socket.emit('error', { message: 'Not authenticated' });
      return;
    }

    const { conversationId, message } = data;
    if (!conversationId || !message) {
      socket.emit('error', { message: 'Missing message data' });
      return;
    }

    const chatRoomId = `chat_${conversationId}`;
    
    // Broadcast message to all participants in the conversation
    socket.to(chatRoomId).emit('new_message', {
      conversationId,
      message: {
        ...message,
        sender_id: authUser.userId
      }
    });

    log(`Message sent in conversation ${conversationId} by user ${authUser.userId}`);
  });

  /**
   * Message read notification
   */
  socket.on('message_read', (data) => {
    const authUser = authenticatedUsers.get(socket.id);
    if (!authUser) return;

    const { conversationId, messageId } = data;
    if (!conversationId) return;

    const chatRoomId = `chat_${conversationId}`;
    
    // Notify sender that message was read
    socket.to(chatRoomId).emit('message_read_receipt', {
      conversationId,
      messageId,
      readBy: authUser.userId,
      readAt: new Date().toISOString()
    });
  });

  /**
   * Typing indicator
   */
  socket.on('typing_start', (data) => {
    const authUser = authenticatedUsers.get(socket.id);
    if (!authUser) return;

    const { conversationId } = data;
    if (!conversationId) return;

    const chatRoomId = `chat_${conversationId}`;
    socket.to(chatRoomId).emit('user_typing', {
      conversationId,
      userId: authUser.userId,
      isTyping: true
    });
  });

  socket.on('typing_stop', (data) => {
    const authUser = authenticatedUsers.get(socket.id);
    if (!authUser) return;

    const { conversationId } = data;
    if (!conversationId) return;

    const chatRoomId = `chat_${conversationId}`;
    socket.to(chatRoomId).emit('user_typing', {
      conversationId,
      userId: authUser.userId,
      isTyping: false
    });
  });

  /**
   * Join a call room
   * Called after call is accepted via PHP API
   */
  socket.on('join_call', (data) => {
    const authUser = authenticatedUsers.get(socket.id);
    if (!authUser) {
      socket.emit('error', { message: 'Not authenticated' });
      return;
    }

    const { callId, callerId, receiverId } = data;
    
    if (!callId || !callerId || !receiverId) {
      socket.emit('error', { message: 'Missing call parameters' });
      return;
    }

    // Verify user is part of this call
    const userId = authUser.userId;
    if (userId !== parseInt(callerId) && userId !== parseInt(receiverId)) {
      socket.emit('error', { message: 'Not authorized for this call' });
      return;
    }

    const callRoomId = getCallRoomId(callId, callerId, receiverId);
    
    // Join Socket.IO room
    socket.join(callRoomId);

    // Track room participants
    if (!activeCallRooms.has(callRoomId)) {
      activeCallRooms.set(callRoomId, new Set());
    }
    activeCallRooms.get(callRoomId).add(socket.id);

    // Store call room on socket for cleanup
    socket.callRoomId = callRoomId;
    socket.callRole = userId === parseInt(callerId) ? 'caller' : 'receiver';

    log(`User ${userId} joined call room: ${callRoomId} as ${socket.callRole}`);
    
    socket.emit('joined_call', { 
      callRoomId, 
      role: socket.callRole 
    });

    // Notify other participant
    socket.to(callRoomId).emit('peer_joined', { 
      peerId: userId,
      role: socket.callRole 
    });

    // Check if both participants are in the room
    const roomParticipants = activeCallRooms.get(callRoomId);
    if (roomParticipants && roomParticipants.size === 2) {
      io.to(callRoomId).emit('call_connected', { callRoomId });
      log(`Call ${callRoomId} connected - both participants present`);
    }
  });

  /**
   * Relay SDP offer to peer
   */
  socket.on('offer', (data) => {
    const authUser = authenticatedUsers.get(socket.id);
    if (!authUser || !socket.callRoomId) {
      socket.emit('error', { message: 'Not in a call' });
      return;
    }

    const { sdp } = data;
    if (!sdp) {
      socket.emit('error', { message: 'SDP required' });
      return;
    }

    log(`Relaying offer in room: ${socket.callRoomId}`);
    socket.to(socket.callRoomId).emit('offer', {
      sdp,
      from: authUser.userId,
    });
  });

  /**
   * Relay SDP answer to peer
   */
  socket.on('answer', (data) => {
    const authUser = authenticatedUsers.get(socket.id);
    if (!authUser || !socket.callRoomId) {
      socket.emit('error', { message: 'Not in a call' });
      return;
    }

    const { sdp } = data;
    if (!sdp) {
      socket.emit('error', { message: 'SDP required' });
      return;
    }

    log(`Relaying answer in room: ${socket.callRoomId}`);
    socket.to(socket.callRoomId).emit('answer', {
      sdp,
      from: authUser.userId,
    });
  });

  /**
   * Relay ICE candidate to peer
   */
  socket.on('ice_candidate', (data) => {
    const authUser = authenticatedUsers.get(socket.id);
    if (!authUser || !socket.callRoomId) {
      return; // Silently ignore - ICE candidates can arrive late
    }

    const { candidate } = data;
    if (!candidate) return;

    socket.to(socket.callRoomId).emit('ice_candidate', {
      candidate,
      from: authUser.userId,
    });
  });

  /**
   * User is busy (already in another call)
   */
  socket.on('busy', (data) => {
    const authUser = authenticatedUsers.get(socket.id);
    if (!authUser) return;

    const { callId } = data;
    log(`User ${authUser.userId} busy for call ${callId}`);

    // Notify caller if they're connected
    if (socket.callRoomId) {
      socket.to(socket.callRoomId).emit('user_busy', {
        userId: authUser.userId,
      });
    }
  });

  /**
   * Leave call room
   */
  socket.on('leave_call', () => {
    handleLeaveCall(socket);
  });

  /**
   * Handle disconnect
   */
  socket.on('disconnect', (reason) => {
    log(`Socket disconnected: ${socket.id} (${reason})`);
    handleLeaveCall(socket);
    
    const authUser = authenticatedUsers.get(socket.id);
    if (authUser) {
      // Broadcast offline status
      socket.broadcast.emit('user_offline', {
        userId: authUser.userId,
        lastSeen: new Date().toISOString()
      });
      
      // Clean up chat rooms
      chatRooms.forEach((participants, conversationId) => {
        if (participants.has(socket.id)) {
          participants.delete(socket.id);
          if (participants.size === 0) {
            chatRooms.delete(conversationId);
          }
        }
      });
      
      onlineUsers.delete(authUser.userId);
      userSockets.delete(authUser.userId);
      authenticatedUsers.delete(socket.id);
    }
  });
});

/**
 * Handle user leaving a call
 */
function handleLeaveCall(socket) {
  const authUser = authenticatedUsers.get(socket.id);
  const callRoomId = socket.callRoomId;

  if (!callRoomId) return;

  // Remove from room tracking
  const roomParticipants = activeCallRooms.get(callRoomId);
  if (roomParticipants) {
    roomParticipants.delete(socket.id);
    
    // Notify remaining participant
    socket.to(callRoomId).emit('call_ended', {
      endedBy: authUser?.userId,
      reason: 'peer_left',
    });

    // Clean up empty room
    if (roomParticipants.size === 0) {
      activeCallRooms.delete(callRoomId);
      log(`Call room ${callRoomId} cleaned up`);
    }
  }

  // Leave Socket.IO room
  socket.leave(callRoomId);
  socket.callRoomId = null;
  socket.callRole = null;

  if (authUser) {
    log(`User ${authUser.userId} left call room: ${callRoomId}`);
  }
}

// Health check endpoint
server.on('request', (req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      status: 'ok',
      connections: authenticatedUsers.size,
      onlineUsers: onlineUsers.size,
      activeCallRooms: activeCallRooms.size,
      activeChatRooms: chatRooms.size,
      uptime: process.uptime(),
    }));
  } else {
    res.writeHead(404);
    res.end();
  }
});

// Start server
server.listen(config.port, () => {
  console.log('═══════════════════════════════════════════════');
  console.log('  WebRTC Signaling Server for HRMS Voice Calls');
  console.log('═══════════════════════════════════════════════');
  console.log(`  Port: ${config.port}`);
  console.log(`  CORS Origins: ${config.corsOrigins.join(', ')}`);
  console.log(`  Health Check: http://localhost:${config.port}/health`);
  console.log('═══════════════════════════════════════════════');
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\nShutting down...');
  io.close(() => {
    console.log('Socket.IO closed');
    process.exit(0);
  });
});

process.on('SIGTERM', () => {
  console.log('\nShutting down...');
  io.close(() => {
    console.log('Socket.IO closed');
    process.exit(0);
  });
});
