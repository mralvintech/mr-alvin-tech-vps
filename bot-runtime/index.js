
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
let generation = 0;

function protect(req, res, next) {
  if (req.headers.authorization !== `Bearer ${API_SECRET}`) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  next();
}

function createClient(phoneNumber = null, beforeInitialize = null) {
  const currentGeneration = generation;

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

  if (phoneNumber) {
    options.pairWithPhoneNumber = {
      phoneNumber,
      showNotification: true,
      intervalMs: 180000
    };
  }

  const bot = new Client(options);
  client = bot;

  const isCurrent = () =>
    client === bot && generation === currentGeneration;

  bot.on("qr", async qr => {
    try {
      const image = await qrcode.toDataURL(qr);

      if (!isCurrent()) return;

      qrCode = image;
      pairingCode = null;
      status = "QR_REQUIRED";

      console.log("WhatsApp QR code generated");
    } catch (error) {
      if (!isCurrent()) return;

      status = "ERROR";
      lastError = error.message;

      console.error("QR error:", error);
    }
  });

  bot.on("code", code => {
    if (!isCurrent()) return;

    pairingCode = String(code);
    qrCode = null;
    status = "PAIRING_CODE";
    lastError = null;

    console.log("WhatsApp pairing code generated");
  });

  bot.on("authenticated", () => {
    if (!isCurrent()) return;

    status = "AUTHENTICATED";
    console.log("WhatsApp authenticated");
  });

  bot.on("ready", () => {
    if (!isCurrent()) return;

    qrCode = null;
    pairingCode = null;
    status = "CONNECTED";
    lastError = null;

    console.log("WhatsApp connected successfully");
  });

  bot.on("auth_failure", message => {
    if (!isCurrent()) return;

    status = "AUTH_FAILED";
    lastError = String(message);

    console.error("Authentication failed:", message);
  });

  bot.on("disconnected", message => {
    if (!isCurrent()) return;

    status = "DISCONNECTED";
    lastError = String(message);

    client = null;
    qrCode = null;
    pairingCode = null;

    console.log("WhatsApp disconnected:", message);
  });

  if (beforeInitialize) {
    beforeInitialize(bot);
  }

  const initPromise = Promise.resolve().then(() => bot.initialize());

  starting = initPromise;

  initPromise
    .catch(async error => {
      if (isCurrent()) {
        status = "ERROR";
        lastError = error.stack || error.message;

        console.error("Bot startup error:", error);

        bot.emit("runtime_init_error", error);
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
      bot.off("pairing_cancelled", onCancelled);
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

    const onCancelled = () => {
      finish(new Error("Pairing request was cancelled."));
    };

    const timer = setTimeout(() => {
      finish(new Error(
        "Pairing code timed out. Please try again."
      ));
    }, timeoutMs);

    bot.on("code", onCode);
    bot.on("ready", onReady);
    bot.on("runtime_init_error", onError);
    bot.on("auth_failure", onAuthFailure);
    bot.on("pairing_cancelled", onCancelled);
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
  generation++;

  const oldClient = client;

  client = null;
  qrCode = null;
  pairingCode = null;
  starting = null;
  status = "STOPPED";

  if (oldClient) {
    oldClient.emit("pairing_cancelled");

    try {
      await oldClient.destroy();
    } catch (error) {
      console.error("Bot cleanup error:", error.message);
    }
  }

  console.log("Bot stopped");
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

// Pair WhatsApp using phone number
app.post("/api/pair", protect, async (req, res) => {
  if (pairingRequest) {
    return res.status(409).json({
      error: "A pairing request is already running. Please wait."
    });
  }

  const phoneNumber = String(req.body?.phoneNumber || "")
    .replace(/[\s+\-()]/g, "");

  if (!/^\d{8,15}$/.test(phoneNumber)) {
    return res.status(400).json({
      error: "Enter a valid international phone number."
    });
  }

  if (status === "CONNECTED" || status === "AUTHENTICATED") {
    return res.status(409).json({
      error: "WhatsApp is already connected."
    });
  }

  const request = (async () => {
    try {
      if (client) {
        await stopCurrentClient();
      }

      let codePromise;

      const bot = createClient(phoneNumber, newBot => {
        codePromise = waitForPairingCode(newBot);
      });

      const code = await codePromise;

      if (client !== bot) {
        throw new Error("Pairing session was replaced.");
      }

      pairingCode = code;
      qrCode = null;
      status = "PAIRING_CODE";
      lastError = null;

      console.log("WhatsApp pairing code generated");

      return {
        status: "PAIRING_CODE",
        pairingCode: code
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

  pairingRequest = request;

  try {
    const result = await request;

    if (result.error) {
      return res.status(502).json(result);
    }

    return res.json(result);

  } finally {
    if (pairingRequest === request) {
      pairingRequest = null;
    }
  }
});

// Start bot using QR mode
app.post("/api/start", protect, async (req, res) => {
  try {
    if (pairingRequest) {
      return res.status(409).json({
        error: "A pairing request is running. Please wait."
      });
    }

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

