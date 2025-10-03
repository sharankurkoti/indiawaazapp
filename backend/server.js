require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const { Server } = require('socket.io');
const { v4: uuidv4 } = require('uuid');

const PORT = process.env.PORT || 4000;
const CORS_ORIGIN = process.env.CORS_ORIGIN || '*';

// In-memory stores for users and messages
const users = {};    // userId -> { id, username, socketId? }
const messages = {}; // convId -> [ message ]

function createUser(username) {
  const id = uuidv4();
  const user = { id, username };
  users[id] = user;
  return user;
}

function getUserById(id) {
  return users[id];
}

function getUserBySocketId(sid) {
  return Object.values(users).find(u => u.socketId === sid);
}

function setUserSocket(userId, socketId) {
  if (users[userId]) users[userId].socketId = socketId;
}

function saveMessage(convId, msg) {
  if (!messages[convId]) messages[convId] = [];
  messages[convId].push(msg);
}

function getMessages(convId) {
  return messages[convId] || [];
}

function makeConvId(a, b) {
  return [a, b].sort().join(':');
}

// Express app setup
const app = express();
app.use(cors({ origin: CORS_ORIGIN }));
app.use(express.json());

app.get('/', (req, res) => {
  res.json({ status: 'indiawaaz backend running' });
});

app.get('/users', (req, res) => {
  res.json(Object.values(users));
});

app.post('/register', (req, res) => {
  const { username } = req.body;
  if (!username) return res.status(400).json({ error: 'username required' });

  if (Object.values(users).find(u => u.username === username)) {
    return res.status(409).json({ error: 'username taken' });
  }

  const user = createUser(username);
  return res.json(user);
});

const server = http.createServer(app);

// Socket.IO setup
const io = new Server(server, {
  cors: { origin: CORS_ORIGIN }
});

io.on('connection', (socket) => {
  console.log('Socket connected:', socket.id);

  // Register user with socket
  socket.on('register', ({ userId }) => {
    console.log('Register user:', userId);
    setUserSocket(userId, socket.id);
    socket.userId = userId;
    socket.join(userId);
  });

  // Handle private messages
  socket.on('private_message', (payload) => {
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

    saveMessage(finalConvId, message);

    // Send message to recipient if connected
    const recipient = getUserById(toUserId);
    if (recipient && recipient.socketId) {
      io.to(recipient.socketId).emit('private_message', message);
    }

    // Acknowledge sender
    socket.emit('message_ack', { id: message.id, ts: message.ts, convId: finalConvId });
  });

  // Fetch messages for a conversation
  socket.on('get_messages', ({ convId }) => {
    const msgs = getMessages(convId);
    socket.emit('messages', { convId, messages: msgs });
  });

  socket.on('disconnect', () => {
    console.log('Socket disconnected:', socket.id);
    const user = getUserBySocketId(socket.id);
    if (user) user.socketId = null;
  });
});

// Start the server
server.listen(PORT, () => {
  console.log(`IndiaWaazApp backend running on port ${PORT}`);
});