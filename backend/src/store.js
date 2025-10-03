const { v4: uuidv4 } = require('uuid');

const users = {};    // userId -> { id, username, socketId? }
const messages = {}; // conversationId -> [ messages ]

function createUser(username) {
  const id = uuidv4();
  const user = { id, username };
  users[id] = user;
  return user;
}

function getUserById(id) { return users[id]; }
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

module.exports = {
  users,
  messages,
  createUser,
  getUserById,
  getUserBySocketId,
  setUserSocket,
  saveMessage,
  getMessages,
};
