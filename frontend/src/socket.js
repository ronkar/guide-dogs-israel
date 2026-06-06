import { io } from "socket.io-client";

// In production the build is served by Flask on the same origin.
// In dev (vite proxy) requests are forwarded to Flask on :5000.
const socket = io(window.location.origin, {
  autoConnect: true,
  reconnectionAttempts: 5,
  reconnectionDelay: 1000,
});

export default socket;
