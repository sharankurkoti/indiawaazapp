require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const { initSocket } = require('./socketHandler');

const PORT = process.env.PORT || 4000;
const app = express();
app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
app.use(express.json());

const server = http.createServer(app);

// Simple health + list users endpoints for demo
const store = require('./store');

app.get('/', (req, res) => res.json({ status: 'indiawaaz backend running' }));

app.get('/users', (req, res) => {
  res.json(Object.values(store.users));
});

app.post('/register', (req, res) => {
  const { username } = req.body;
  if (!username) return res.status(400).json({ error: 'username required' });
  // naive uniqueness check
  if (Object.values(store.users).find(u => u.username === username)) {
    return res.status(409).json({ error: 'username taken' });
  }
  const user = store.createUser(username);
  return res.json(user);
});

initSocket(server, store);

server.listen(PORT, () => console.log(`Server listening on ${PORT}`));
