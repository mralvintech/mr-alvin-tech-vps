
import express from "express";
import qrcode from "qrcode";
import pkg from "whatsapp-web.js";

const { Client, LocalAuth } = pkg;
const app = express();

const PORT = process.env.PORT || 3000;
const API_SECRET = process.env.BOT_API_SECRET;

if (!API_SECRET) {
  throw new Error("BOT_API_SECRET is required");
}

app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization"
  );

  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }

  next();
});

app.use(express.json());

let client = null;
let status = "STOPPED";
let qrCode = null;
let lastError = null;

function protect(req, res, next) {
  if (req.headers.authorization !== `Bearer ${API_SECRET}`) {
    return res.status(401).json({
      error: "Unauthorized"
    });
  }

  next();
}

async function startBot() {
  if (client) return;

  status = "STARTING";
  lastError = null;

  client = new Client({
    authStrategy: new LocalAuth({
      clientId: "mr-alvin-bot"
    }),

    puppeteer: {
      headless: true,
      dumpio: true,
      timeout: 120000,
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-dev-shm-usage",
        "--disable-gpu",
        "--no-zygote"
      ]
    }
  });

  client.on("qr", async qr => {
    try {
      qrCode = await qrcode.toDataURL(qr);
      status = "QR_REQUIRED";
      console.log("WhatsApp QR code generated");
    } catch (error) {
      status = "ERROR";
      lastError = error.message;
      console.error("QR error:", error);
    }
  });

  client.on("ready", () => {
    qrCode = null;
    status = "CONNECTED";
    lastError = null;
    console.log("WhatsApp connected successfully");
  });

  client.on("authenticated", () => {
    status = "AUTHENTICATED";
    console.log("WhatsApp authenticated");
  });

  client.on("auth_failure", message => {
    status = "AUTH_FAILED";
    lastError = String(message);
    console.error("Authentication failed:", message);
  });

  client.on("disconnected", message => {
    status = "DISCONNECTED";
    lastError = String(message);

    client = null;
    qrCode = null;

    console.log("WhatsApp disconnected:", message);
  });

  try {
    await client.initialize();
  } catch (error) {
    status = "ERROR";
    lastError = error.stack || error.message;

    console.error("Bot startup error:", error);

    try {
      await client.destroy();
    } catch (destroyError) {
      console.error("Cleanup error:", destroyError.message);
    }

    client = null;
  }
}

app.get("/health", (req, res) => {
  res.json({
    online: true,
    service: "MR ALVIN Bot Runtime"
  });
});

app.get("/api/status", protect, (req, res) => {
  res.json({
    status,
    lastError
  });
});

app.get("/api/qr", protect, (req, res) => {
  res.json({
    qr: qrCode
  });
});

app.post("/api/start", protect, async (req, res) => {
  await startBot();

  res.json({
    message: "Bot starting",
    status
  });
});

app.post("/api/stop", protect, async (req, res) => {
  if (client) {
    const oldClient = client;
    client = null;

    try {
      await oldClient.destroy();
    } catch (error) {
      lastError = error.message;
      console.error("Bot stop error:", error);
    }
  }

  qrCode = null;
  status = "STOPPED";

  res.json({
    status
  });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`MR ALVIN Bot Runtime running on port ${PORT}`);
});
