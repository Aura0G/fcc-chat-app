import http from "http";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { WebSocketServer, WebSocket } from "ws";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = process.env.PORT || 3001;

const server = http.createServer((req, res) => {
  const parsedUrl = new URL(req.url, "http://localhost");
  let pathname = parsedUrl.pathname;

  if (pathname === "/") {
    pathname = "/index.html";
  }

  const filePath = path.join(__dirname, "public", pathname);

  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain" });
      res.end("Not Found");
    } else {
      const ext = path.extname(filePath);
      let contentType = "text/html";
      if (ext === ".js") contentType = "application/javascript";
      if (ext === ".css") contentType = "text/css";
      res.writeHead(200, { "Content-Type": contentType });
      res.end(content);
    }
  });
});

const wss = new WebSocketServer({ server });

wss.on("connection", (socket, req) => {
  const username = new URL(req.url, "http://localhost").searchParams.get("username") || "Anonymous";

  const joinMsg = JSON.stringify({ type: "system", text: `${username} joined` });
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(joinMsg);
    }
  });

  socket.on("message", (data) => {
    try {
      const parsed = JSON.parse(data.toString());
      const chatMsg = JSON.stringify({
        type: "chat",
        username: parsed.username || username,
        text: parsed.text || ""
      });
      wss.clients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(chatMsg);
        }
      });
    } catch (e) {
      console.error(e);
    }
  });

  socket.on("close", () => {
    const leaveMsg = JSON.stringify({ type: "system", text: `${username} left` });
    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(leaveMsg);
      }
    });
  });
});

server.listen(PORT, () => {
  console.log(`Chat server running at http://localhost:${PORT}`);
});
