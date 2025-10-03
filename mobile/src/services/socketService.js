import { io } from "socket.io-client";

let socket = null;
export function connectSocket(serverUrl, userId) {
  if (socket) return socket;
  socket = io(serverUrl, { autoConnect: false });
  socket.connect();
  socket.on('connect', () => {
    console.log('socket connected', socket.id);
    socket.emit('register', { userId });
  });
  return socket;
}

export function getSocket() { return socket; }
