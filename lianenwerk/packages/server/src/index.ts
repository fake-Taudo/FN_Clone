// Einstieg des Koop-Servers (Render Web Service). PORT setzt Render; ALLOWED_ORIGINS: Kommaliste erlaubter Seiten.
import { startServer } from "./server";

const port = Number(process.env.PORT) || 8787;
const origins = (process.env.ALLOWED_ORIGINS || "https://lianenwerk.onrender.com").split(",").map((s) => s.trim()).filter(Boolean);
const maxRooms = Number(process.env.MAX_ROOMS) || 200;

startServer({ port, origins, lobby: { maxRooms } }).then((s) => {
  console.log(`Lianenwerk-Koopserver auf Port ${s.port} (erlaubt: ${origins.join(", ")}, höchstens ${maxRooms} Räume)`);
  const stop = () => { s.close().then(() => process.exit(0)); };
  process.on("SIGTERM", stop);
  process.on("SIGINT", stop);
});
