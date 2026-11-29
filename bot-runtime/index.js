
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
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

app.use(express.json({ limit: "20kb" }));

let client = null;
let status = "STOPPED";
let qrCode = null;
let pairingCode = null;
let lastError = null;
let starting = null;

function protect(req, res, next) {
  if (req.headers.authorization !== `Bearer ${API_SECRET}`) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  next();
}

async function startBot() {
  if (client) return;
  if (starting) return starting;

  starting = (async () => {
    status = "STARTING";
    lastError = null;
    qrCode = null;
    pairingCode = null;

    const bot = new Client({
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

    client = bot;

    bot.on("qr", async qr => {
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

    bot.on("ready", () => {
      qrCode = null;
      pairingCode = null;
      status = "CONNECTED";
      lastError = null;
      console.log("WhatsApp connected successfully");
    });

    bot.on("authenticated", () => {
      status = "AUTHENTICATED";
      console.log("WhatsApp authenticated");
    });

    bot.on("auth_failure", message => {
      status = "AUTH_FAILED";
      lastError = String(message);
      console.error("Authentication failed:", message);
    });

    bot.on("disconnected", message => {
      status = "DISCONNECTED";
      lastError = String(message);
      client = null;
      qrCode = null;
      pairingCode = null;
      console.log("WhatsApp disconnected:", message);
    });

    try {
      await bot.initialize();
    } catch (error) {
      status = "ERROR";
      lastError = error.stack || error.message;
      console.error("Bot startup error:", error);

      try {
        await bot.destroy();
      } catch (destroyError) {
        console.error("Cleanup error:", destroyError.message);
      }

      if (client === bot) client = null;
    }
  })();

  try {
    await starting;
  } finally {
    starting = null;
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
    lastError,
    pairingCode
  });
});

app.get("/api/qr", protect, (req, res) => {
  res.json({ qr: qrCode });
});

// Generate WhatsApp pairing code
app.post("/api/pair", protect, async (req, res) => {
  try {
    const phoneNumber = String(req.body?.phoneNumber || "")
      .replace(/[\s+\-()]/g, "");

    if (!/^\d{8,15}$/.test(phoneNumber)) {
      return res.status(400).json({
        error: "Enter a valid international phone number using digits only."
      });
    }

    if (status === "CONNECTED" || status === "AUTHENTICATED") {
      return res.status(409).json({
        error: "WhatsApp is already connected. Stop or logout before pairing another number."
      });
    }

    if (!client) {
      await startBot();
    }

    if (!client) {
      return res.status(503).json({
        error: lastError || "Bot could not start"
      });
    }

    const code = await client.requestPairingCode(
      phoneNumber,
      true,
      180000
    );

    pairingCode = String(code);
    qrCode = null;
    status = "PAIRING_CODE";
    lastError = null;

    console.log("WhatsApp pairing code generated");

    res.json({
      status,
      pairingCode
    });

  } catch (error) {
    lastError = error.message;

    console.error("Pairing code error:", error);

    res.status(500).json({
      error: error.message || "Could not generate pairing code"
    });
  }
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
  pairingCode = null;
  status = "STOPPED";

  res.json({ status });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`MR ALVIN Bot Runtime running on port ${PORT}`);
});

