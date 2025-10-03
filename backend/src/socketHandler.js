const { Server } = require('socket.io');
const { v4: uuidv4 } = require('uuid');

function initSocket(httpServer, store) {
  const io = new Server(httpServer, {
    cors: { origin: process.env.CORS_ORIGIN || '*' }
  });

  io.on('connection', (socket) => {
    console.log('socket connected', socket.id);

    // client should emit 'register' after connecting with { userId }
    socket.on('register', ({ userId }) => {
      console.log('register', userId);
      store.setUserSocket(userId, socket.id);
      socket.userId = userId;
      socket.join(userId); // personal room
      // send any offline messages stored
      // (we store messages in memory as demo)
    });

    // send one-to-one message
    socket.on('private_message', (payload) => {
      // payload: { toUserId, text, convId? }
      const { toUserId, text, convId } = payload;
      const fromUserId = socket.userId || 'unknown';
      const finalConvId = convId || makeConvId(fromUserId, toUserId);
      const message = {
        id: uuidv4(),
        convId: finalConvId,
        from: fromUserId,
        to: toUserId,
        text,
        ts: Date.now()
      };
      store.saveMessage(finalConvId, message);

      // Emit to recipient if online
      const recipient = store.getUserById(toUserId);
      if (recipient && recipient.socketId) {
        io.to(recipient.socketId).emit('private_message', message);
      }
      // ack back to sender
      socket.emit('message_ack', { id: message.id, ts: message.ts, convId: finalConvId });
    });

    socket.on('get_messages', ({ convId }) => {
      const msgs = store.getMessages(convId);
      socket.emit('messages', { convId, messages: msgs });
    });

    socket.on('disconnect', () => {
      console.log('socket disconnect', socket.id);
      // clear socketId
      const user = store.getUserBySocketId(socket.id);
      if (user) user.socketId = null;
    });
  });
}

function makeConvId(a, b) {
  // deterministic conversation id for 1:1
  return [a, b].sort().join(':');
}

module.exports = { initSocket };
