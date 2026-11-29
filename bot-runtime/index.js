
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

// CORS configuration
app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET, POST, OPTIONS"
  );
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

// API security
function protect(req, res, next) {
  if (
    req.headers.authorization !== `Bearer ${API_SECRET}`
  ) {
    return res.status(401).json({
      error: "Unauthorized"
    });
  }

  next();
}

// Start WhatsApp bot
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
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox"
      ]
    }
  });

  client.on("qr", async qr => {
    try {
      qrCode = await qrcode.toDataURL(qr);
      status = "QR_REQUIRED";
    } catch (error) {
      status = "ERROR";
      lastError = error.message;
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
  });

  client.on("auth_failure", message => {
    status = "AUTH_FAILED";
    lastError = String(message);
  });

  client.on("disconnected", message => {
    status = "DISCONNECTED";
    lastError = String(message);
    client = null;
    qrCode = null;
  });

  try {
    await client.initialize();
  } catch (error) {
    status = "ERROR";
    lastError = error.message;
    client = null;
  }
}

// Health check
app.get("/health", (req, res) => {
  res.json({
    online: true,
    service: "MR ALVIN Bot Runtime"
  });
});

// Bot status
app.get("/api/status", protect, (req, res) => {
  res.json({
    status,
    lastError
  });
});

// QR code
app.get("/api/qr", protect, (req, res) => {
  res.json({
    qr: qrCode
  });
});

// Start bot
app.post("/api/start", protect, async (req, res) => {
  await startBot();

  res.json({
    message: "Bot starting",
    status
  });
});

// Stop bot
app.post("/api/stop", protect, async (req, res) => {
  if (client) {
    const oldClient = client;
    client = null;

    try {
      await oldClient.destroy();
    } catch (error) {
      lastError = error.message;
    }
  }

  qrCode = null;
  status = "STOPPED";

  res.json({
    status
  });
});

// Start server
app.listen(PORT, () => {
  console.log(
    `MR ALVIN Bot Runtime running on port ${PORT}`
  );
});

