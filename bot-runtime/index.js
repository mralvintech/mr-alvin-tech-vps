
import express from "express";
import qrcode from "qrcode";
import pkg from "whatsapp-web.js";

const { Client, LocalAuth } = pkg;
const app = express();

app.use(express.json());

const PORT = process.env.PORT || 3000;
const API_SECRET = process.env.BOT_API_SECRET;

if (!API_SECRET) {
  throw new Error("BOT_API_SECRET is required");
}

let client;
let status = "STOPPED";
let qrCode = null;
let lastError = null;

function protect(req, res, next) {
  if (req.headers.authorization !== `Bearer ${API_SECRET}`) {
    return res.status(401).json({ error: "Unauthorized" });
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
      args: ["--no-sandbox", "--disable-setuid-sandbox"]
    }
  });

  client.on("qr", async qr => {
    qrCode = await qrcode.toDataURL(qr);
    status = "QR_REQUIRED";
  });

  client.on("ready", () => {
    qrCode = null;
    status = "CONNECTED";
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
  });

  try {
    await client.initialize();
  } catch (error) {
    status = "ERROR";
    lastError = error.message;
    client = null;
  }
}

app.get("/health", (req, res) => {
  res.json({ online: true });
});

app.get("/api/status", protect, (req, res) => {
  res.json({ status, lastError });
});

app.get("/api/qr", protect, (req, res) => {
  res.json({ qr: qrCode });
});

app.post("/api/start", protect, async (req, res) => {
  await startBot();
  res.json({ message: "Bot starting", status });
});

app.post("/api/stop", protect, async (req, res) => {
  if (client) {
    await client.destroy();
    client = null;
  }

  qrCode = null;
  status = "STOPPED";
  res.json({ status });
});

app.listen(PORT, () => {
  console.log(`MR ALVIN Bot Runtime running on port ${PORT}`);
});
