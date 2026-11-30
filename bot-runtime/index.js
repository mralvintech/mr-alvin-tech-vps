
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
let pairingRequest = null;

function protect(req, res, next) {
  if (req.headers.authorization !== `Bearer ${API_SECRET}`) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  next();
}

function createClient(phoneNumber = null) {
  status = "STARTING";
  lastError = null;
  qrCode = null;
  pairingCode = null;

  const options = {
    authStrategy: new LocalAuth({
      clientId: "mr-alvin-bot"
    }),

    authTimeoutMs: 180000,

    puppeteer: {
      headless: true,
      protocolTimeout: 180000,
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-dev-shm-usage",
        "--disable-gpu",
        "--no-zygote",
        "--disable-extensions",
        "--disable-background-networking"
      ]
    }
  };

  // Pairing mode is selected before WhatsApp initializes.
  if (phoneNumber) {
    options.pairWithPhoneNumber = {
      phoneNumber,
      showNotification: true,
      intervalMs: 180000
    };
  }

  const bot = new Client(options);
  client = bot;

  bot.on("qr", async qr => {
    try {
      qrCode = await qrcode.toDataURL(qr);
      pairingCode = null;
      status = "QR_REQUIRED";
      console.log("WhatsApp QR code generated");
    } catch (error) {
      status = "ERROR";
      lastError = error.message;
      console.error("QR error:", error);
    }
  });

  bot.on("code", code => {
    pairingCode = String(code);
    qrCode = null;
    status = "PAIRING_CODE";
    lastError = null;
    console.log("WhatsApp pairing code generated");
  });

  bot.on("authenticated", () => {
    status = "AUTHENTICATED";
    console.log("WhatsApp authenticated");
  });

  bot.on("ready", () => {
    qrCode = null;
    pairingCode = null;
    status = "CONNECTED";
    lastError = null;
    console.log("WhatsApp connected successfully");
  });

  bot.on("auth_failure", message => {
    status = "AUTH_FAILED";
    lastError = String(message);
    console.error("Authentication failed:", message);
  });

  bot.on("disconnected", message => {
    status = "DISCONNECTED";
    lastError = String(message);

    if (client === bot) {
      client = null;
    }

    qrCode = null;
    pairingCode = null;

    console.log("WhatsApp disconnected:", message);
  });

  const initPromise = bot.initialize();
  starting = initPromise;

  initPromise
    .catch(async error => {
      status = "ERROR";
      lastError = error.stack || error.message;

      console.error("Bot startup error:", error);

      bot.emit("runtime_init_error", error);

      if (client === bot) {
        client = null;
      }

      try {
        await bot.destroy();
      } catch (destroyError) {
        console.error("Cleanup error:", destroyError.message);
      }
    })
    .finally(() => {
      if (starting === initPromise) {
        starting = null;
      }
    });

  return bot;
}

function waitForPairingCode(bot, timeoutMs = 100000) {
  return new Promise((resolve, reject) => {
    let finished = false;

    const cleanup = () => {
      clearTimeout(timer);
      bot.off("code", onCode);
      bot.off("ready", onReady);
      bot.off("runtime_init_error", onError);
      bot.off("auth_failure", onAuthFailure);
    };

    const finish = (error, code) => {
      if (finished) return;
      finished = true;
      cleanup();

      if (error) reject(error);
      else resolve(code);
    };

    const onCode = code => finish(null, String(code));

    const onReady = () => {
      finish(new Error("WhatsApp is already connected."));
    };

    const onError = error => finish(error);

    const onAuthFailure = message => {
      finish(new Error(`WhatsApp authentication failed: ${message}`));
    };

    const timer = setTimeout(() => {
      finish(new Error(
        "Pairing code timed out. WhatsApp Web did not return a code."
      ));
    }, timeoutMs);

    bot.on("code", onCode);
    bot.on("ready", onReady);
    bot.on("runtime_init_error", onError);
    bot.on("auth_failure", onAuthFailure);
  });
}

async function startBot() {
  if (client) return client;

  if (starting) {
    await starting;
    if (client) return client;
  }

  return createClient();
}

async function stopCurrentClient() {
  const oldClient = client;

  client = null;
  starting = null;
  qrCode = null;
  pairingCode = null;

  if (oldClient) {
    try {
      await oldClient.destroy();
    } catch (error) {
      console.error("Bot cleanup error:", error.message);
    }
  }

  status = "STOPPED";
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
  res.json({
    qr: qrCode
  });
});

// Generate pairing code
app.post("/api/pair", protect, async (req, res) => {
  if (pairingRequest) {
    return res.status(409).json({
      error: "A pairing request is already running. Please wait."
    });
  }

  pairingRequest = (async () => {
    try {
      const phoneNumber = String(req.body?.phoneNumber || "")
        .replace(/[\s+\-()]/g, "");

      if (!/^\d{8,15}$/.test(phoneNumber)) {
        return res.status(400).json({
          error: "Enter a valid international phone number."
        });
      }

      if (
        status === "CONNECTED" ||
        status === "AUTHENTICATED"
      ) {
        return res.status(409).json({
          error: "WhatsApp is already connected."
        });
      }

      if (client) {
        await stopCurrentClient();
      }

      const bot = createClient(phoneNumber);

      const code = await waitForPairingCode(bot);

      pairingCode = code;
      qrCode = null;
      status = "PAIRING_CODE";
      lastError = null;

      console.log("WhatsApp pairing code generated");

      return {
        status,
        pairingCode
      };
    } catch (error) {
      lastError = error.message || "Pairing request failed";

      console.error("Pairing code error:", error);

      return {
        error: lastError,
        status: "ERROR"
      };
    }
  })();

  try {
    const result = await pairingRequest;

    if (result.error) {
      return res.status(502).json(result);
    }

    if (result.status === 409 || result.status === 400) {
      return res.status(result.status).json(result);
    }

    return res.json(result);
  } finally {
    pairingRequest = null;
  }
});

// Start bot using QR mode
app.post("/api/start", protect, async (req, res) => {
  try {
    await startBot();

    return res.json({
      message: "Bot starting",
      status
    });
  } catch (error) {
    lastError = error.message;

    return res.status(500).json({
      error: lastError,
      status
    });
  }
});

// Stop bot
app.post("/api/stop", protect, async (req, res) => {
  await stopCurrentClient();

  return res.json({
    status: "STOPPED"
  });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`MR ALVIN Bot Runtime running on port ${PORT}`);
});

