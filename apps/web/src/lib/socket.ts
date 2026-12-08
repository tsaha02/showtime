import { io } from "socket.io-client";

// A single shared socket instance for the whole app. Created once at
// module load (not per-component) so every page sees the same connection
// and `show:join`/`show:leave` calls operate on one socket.
// Reuse this website's origin by default; retain explicit deployment overrides.
export const socket = io(import.meta.env.VITE_SOCKET_URL || window.location.origin, {
  withCredentials: true,
  autoConnect: true,
});
