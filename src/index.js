
const SESSION_DURATION = 86400;
const PBKDF2_ITERATIONS = 100000;

const PLATFORM_NAME = "MR ALVIN🥷🇺🇲. | TECH CLOUD PLATFORM";
const BRAND_NAME = "MR ALVIN🥷🇺🇲. THE MUTUNZI BOY";

const WHATSAPP_1 = "https://wa.me/263780999801";
const WHATSAPP_2 = "https://wa.me/263718298396";
const SUPPORT_EMAIL = "mailto:Mutunzialvin@gmail.com";

function b64(bytes) {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function unb64(value) {
  const s = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = s + "=".repeat((4 - s.length % 4) % 4);
  return Uint8Array.from(atob(padded), c => c.charCodeAt(0));
}

function randomToken() {
  return b64(crypto.getRandomValues(new Uint8Array(32)));
}

async function digest(value) {
  const result = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value)
  );
  return b64(new Uint8Array(result));
}

async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );

  const result = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt,
      iterations: PBKDF2_ITERATIONS,
      hash: "SHA-256"
    },
    key,
    256
  );

  return `pbkdf2$${PBKDF2_ITERATIONS}$${b64(salt)}$${b64(new Uint8Array(result))}`;
}

async function verifyPassword(password, stored) {
  try {
    const [algorithm, iterations, saltText, expectedText] = stored.split("$");

    if (algorithm !== "pbkdf2") return false;

    const count = Number(iterations);

    if (!Number.isInteger(count) || count < 1 || count > 100000) {
      return false;
    }

    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(password),
      "PBKDF2",
      false,
      ["deriveBits"]
    );

    const result = await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        salt: unb64(saltText),
        iterations: count,
        hash: "SHA-256"
      },
      key,
      256
    );

    const actual = new Uint8Array(result);
    const expected = unb64(expectedText);

    if (actual.length !== expected.length) return false;

    let difference = 0;

    for (let i = 0; i < actual.length; i++) {
      difference |= actual[i] ^ expected[i];
    }

    return difference === 0;
  } catch {
    return false;
  }
}

async function sign(value, secret) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const result = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(value)
  );

  return b64(new Uint8Array(result));
}

async function verifyOwner(value, signature, secret) {
  const expected = await sign(value, secret);
  return expected === signature;
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[c]);
}

function getCookie(request, name) {
  const cookies = request.headers.get("Cookie") || "";

  const match = cookies.match(
    new RegExp("(?:^|;\\s*)" + name + "=([^;]+)")
  );

  return match ? match[1] : "";
}

function page(content, showContact = false) {
  const watermark = Array.from(
    { length: 18 },
    () => `<span>${BRAND_NAME}</span>`
  ).join("");

  return new Response(`<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#020711">
<title>${PLATFORM_NAME}</title>

<style>
*{box-sizing:border-box}
html{scroll-behavior:smooth}

body{
margin:0;
min-height:100vh;
background:
radial-gradient(ellipse at 50% 0%,#073b72 0%,transparent 45%),
radial-gradient(circle at 0% 50%,#05234a 0%,transparent 35%),
linear-gradient(145deg,#02050b,#061326 55%,#02050b);
color:#f4f8ff;
font-family:Arial,Helvetica,sans-serif;
overflow-x:hidden
}

body:before{
content:"";
position:fixed;
inset:0;
pointer-events:none;
z-index:0;
opacity:.15;
background-image:
linear-gradient(#168bff22 1px,transparent 1px),
linear-gradient(90deg,#168bff22 1px,transparent 1px);
background-size:35px 35px
}

.watermark{
position:fixed;
inset:-15%;
display:grid;
grid-template-columns:repeat(3,1fr);
align-items:center;
justify-items:center;
transform:rotate(-18deg);
opacity:.10;
pointer-events:none;
z-index:0
}

.watermark span{
color:#39baff;
font-size:clamp(14px,2.8vw,25px);
font-weight:900;
white-space:nowrap;
text-shadow:0 0 12px #078bff;
padding:35px 8px
}

main{
position:relative;
z-index:1;
width:100%;
max-width:1150px;
margin:25px auto;
padding:15px
}

.card{
background:linear-gradient(145deg,#101e33ee,#050d1bee);
border:1px solid #168bd1;
box-shadow:0 0 15px #078bff44,inset 0 0 20px #078bff0d;
padding:25px;
border-radius:17px;
margin-bottom:20px
}

h1{
color:#39baff;
text-shadow:0 0 12px #078bff77;
font-size:clamp(22px,5vw,31px)
}

h2{color:#e5f2ff}
h3{color:#56c5ff}
p{line-height:1.65}

input{
width:100%;
padding:15px;
margin:12px 0;
border-radius:9px;
border:1px solid #287db6;
background:#071426;
color:white;
font-size:16px
}

button{
background:linear-gradient(90deg,#087bff,#35c5ff);
color:white;
border:0;
padding:14px 23px;
border-radius:9px;
font-weight:bold;
cursor:pointer;
box-shadow:0 0 13px #078bff88
}

a{color:#42bdff;text-decoration:none}
a:hover{text-decoration:underline}
small{color:#a9c5df}

.item{
padding:14px;
background:#071a2d;
border:1px solid #17486d;
margin:10px 0;
border-radius:9px;
overflow-wrap:anywhere
}

.brand{
color:#42bdff;
font-weight:bold;
text-align:center;
line-height:1.6
}

hr{
border:0;
border-top:1px solid #28516f;
margin:20px 0
}

.top-header{
display:flex;
align-items:center;
justify-content:space-between;
gap:15px;
flex-wrap:wrap;
padding:18px;
background:linear-gradient(90deg,#030914,#10213a,#030914);
border:1px solid #168bff;
border-bottom:3px solid #168bff;
box-shadow:0 0 20px #078bff66;
border-radius:15px;
margin-bottom:25px
}

.header-brand{
font-size:clamp(16px,3vw,27px);
font-weight:1000;
color:#f5f8ff;
text-shadow:0 0 12px #078bff
}

.header-nav{
display:flex;
flex-wrap:wrap;
gap:9px
}

.nav-link{
display:inline-block;
padding:11px 16px;
border:1px solid #168bff;
border-radius:25px;
color:white;
background:#07182b;
font-weight:bold;
box-shadow:0 0 10px #078bff44
}

.hero{
position:relative;
overflow:hidden;
text-align:center;
padding:45px 20px 35px;
border:2px solid #168bff;
border-radius:20px;
background:
radial-gradient(circle at 50% 40%,#073e7a88,transparent 55%),
linear-gradient(145deg,#071a32,#020711);
box-shadow:0 0 25px #078bff66,inset 0 0 35px #078bff22
}

.hero:before{
content:"";
position:absolute;
inset:8px;
border:1px solid #b9eaff66;
border-radius:14px;
pointer-events:none
}

.hero-content{
position:relative;
z-index:1
}

.hero-kicker{
color:#fff;
font-size:clamp(25px,5vw,43px);
font-weight:1000;
letter-spacing:2px;
text-shadow:0 0 15px #168bff
}

.hero-title{
margin:15px 0;
font-size:clamp(35px,9vw,85px);
line-height:1.05;
font-weight:1000;
color:#25baff;
text-shadow:0 0 10px #078bff,0 0 30px #078bff
}

.hero-subtitle{
color:#eaf5ff;
font-size:clamp(15px,3vw,23px);
font-weight:bold;
margin:18px auto 30px
}

.hero-subtitle span{color:#22c1ff}

.hero-brand{
color:#dcecff;
font-weight:900;
font-size:clamp(15px,3vw,23px);
margin-top:28px;
text-shadow:0 0 12px #078bff
}

.home-buttons{
display:grid;
grid-template-columns:repeat(3,minmax(0,1fr));
gap:18px;
margin-top:30px
}

.home-button{
display:flex;
justify-content:center;
align-items:center;
min-height:100px;
padding:18px 12px;
text-align:center;
border:2px solid #26aaff;
border-radius:18px;
color:white;
font-size:clamp(14px,2vw,21px);
font-weight:1000;
background:linear-gradient(145deg,#13253b,#020711 65%);
box-shadow:0 0 12px #078bff,inset 0 0 15px #078bff22;
transition:all .2s ease
}

.home-button:hover{
transform:translateY(-4px);
color:white;
background:linear-gradient(90deg,#075dbe,#078bff);
box-shadow:0 0 25px #078bff;
text-decoration:none
}

.home-button .symbol{
display:block;
font-size:28px;
margin-bottom:8px;
color:#49caff
}

footer{
position:relative;
z-index:1;
text-align:center;
padding:30px 15px;
margin-top:25px;
border-top:2px solid #168bff;
color:#c2d5e9;
line-height:1.9;
background:linear-gradient(180deg,#07172c,#02050b);
box-shadow:0 -5px 25px #078bff22
}

.contact-title{
font-size:clamp(22px,4vw,32px);
color:#f4f8ff;
font-weight:1000;
text-shadow:0 0 12px #078bff;
margin-bottom:18px
}

.contact-links{
display:flex;
justify-content:center;
flex-wrap:wrap;
gap:12px;
margin:15px auto
}

.contact-link{
display:inline-block;
min-width:190px;
margin:5px;
padding:14px 18px;
border:2px solid #168bd1;
border-radius:14px;
background:linear-gradient(145deg,#10243b,#030914);
color:white;
font-weight:1000;
box-shadow:0 0 12px #078bff66
}

.contact-link:hover{
background:#087bff;
color:white;
text-decoration:none;
box-shadow:0 0 22px #078bff
}

.powered{
display:block;
margin-top:20px;
color:#35bfff;
font-weight:bold
}

.qr-image{
display:block;
width:min(100%,330px);
height:auto;
margin:18px auto;
background:white;
padding:12px;
border-radius:12px
}

.status{
display:inline-block;
padding:8px 13px;
border:1px solid #168bd1;
border-radius:20px;
background:#071a2d;
color:#55c7ff;
font-weight:bold
}

.action-row{
display:flex;
gap:10px;
flex-wrap:wrap;
margin-top:15px
}

.action-row form{margin:0}

.danger-button{
background:linear-gradient(90deg,#9d1d35,#e3485d)
}

.pairing-box{
margin:18px 0;
padding:20px;
border:2px solid #168bff;
border-radius:14px;
background:linear-gradient(145deg,#071a32,#020711);
text-align:center;
box-shadow:0 0 18px #078bff55
}

.pairing-code{
display:block;
margin:15px auto;
padding:17px 10px;
border:1px dashed #43c5ff;
border-radius:10px;
background:#020914;
color:#54d0ff;
font-size:clamp(25px,7vw,38px);
font-weight:1000;
letter-spacing:7px;
overflow-wrap:anywhere
}

.copy-button{
background:linear-gradient(90deg,#087bff,#35c5ff);
margin-top:8px
}

@media(max-width:700px){
main{margin:10px auto;padding:10px}
.top-header{justify-content:center;text-align:center}
.header-nav{justify-content:center}
.hero{padding:35px 12px 25px}
.home-buttons{grid-template-columns:1fr;gap:13px}
.home-button{min-height:75px}
.contact-links{flex-direction:column;align-items:stretch}
.contact-link{width:100%;margin:4px 0}
.card{padding:18px}
}
</style>
</head>

<body>
<div class="watermark">${watermark}</div>
<main>${content}</main>

${showContact ? `
<footer id="contact">
<div class="brand">${PLATFORM_NAME}</div>
<div class="contact-title">CONTACT OWNER</div>

<div class="contact-links">
<a class="contact-link" href="${WHATSAPP_1}" target="_blank" rel="noopener">🟢 WHATSAPP OWNER</a>
<a class="contact-link" href="${WHATSAPP_2}" target="_blank" rel="noopener">🟢 WHATSAPP SUPPORT</a>
<a class="contact-link" href="${SUPPORT_EMAIL}">✉️ EMAIL OWNER</a>
</div>

<small class="powered">Powered by ${BRAND_NAME}</small>
</footer>
` : ""}

</body>
</html>`, {
    headers: {
      "Content-Type": "text/html;charset=UTF-8"
    }
  });
}

function redirect(location, cookie) {
  const headers = { Location: location };

  if (cookie) {
    headers["Set-Cookie"] = cookie;
  }

  return new Response(null, {
    status: 303,
    headers
  });
}

function customerCookie(token) {
  return `customer_session=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${SESSION_DURATION}`;
}

function clearCustomerCookie() {
  return "customer_session=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0";
}

async function getCustomer(request, env) {
  const token = getCookie(request, "customer_session");

  if (!token) return null;

  const tokenHash = await digest(token);
  const now = Math.floor(Date.now() / 1000);

  return await env.DB.prepare(`
    SELECT c.id, c.email, c.plan, c.status
    FROM customer_sessions s
    JOIN customers c ON c.id = s.customer_id
    WHERE s.token_hash = ? AND s.expires_at > ?
    LIMIT 1
  `).bind(tokenHash, now).first();
}

// Worker-to-Render connection.
// API secret remains server-side.
async function botRequest(env, path, method = "GET", body = null) {
  const base = env.BOT_RUNTIME_URL;
  const apiSecret = env.BOT_API_SECRET;

  if (!base || !apiSecret) {
    throw new Error("Bot runtime settings are missing in Cloudflare");
  }

  const headers = {
    Authorization: `Bearer ${apiSecret}`
  };

  const options = {
    method,
    headers
  };

  if (body !== null) {
    headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }

  const response = await fetch(
    `${base.replace(/\/+$/, "")}${path}`,
    options
  );

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.error || `Bot runtime returned ${response.status}`
    );
  }

  return data;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    const secret = env.SESSION_SECRET;
    const ownerPassword = env.OWNER_PASSWORD;

    if (!secret || !ownerPassword) {
      return page(`
        <div class="card">
          <h1>Setup Required</h1>
          <p>Owner secrets are missing.</p>
        </div>
      `);
    }

    const ownerToken = getCookie(request, "owner_session");
    let ownerAuthenticated = false;

    if (ownerToken) {
      const parts = ownerToken.split(".");

      if (parts.length === 3) {
        const [expiry, nonce, signature] = parts;

        if (Number(expiry) > Math.floor(Date.now() / 1000)) {
          ownerAuthenticated = await verifyOwner(
            `${expiry}.${nonce}`,
            signature,
            secret
          );
        }
      }
    }

    // HOME PAGE
    if (url.pathname === "/") {
      return page(`
<header class="top-header">
  <div class="header-brand">
    MR ALVIN🥷🇺🇲. | TECH CLOUD PLATFORM
  </div>

  <nav class="header-nav">
    <a class="nav-link" href="/">⌂ HOME</a>
    <a class="nav-link" href="/about">ABOUT</a>
    <a class="nav-link" href="/support">SUPPORT</a>
  </nav>
</header>

<section class="hero">
  <div class="hero-content">

    <div class="hero-kicker">WELCOME TO</div>

    <div class="hero-title">MR ALVIN</div>

    <h1>TECH CLOUD PLATFORM</h1>

    <p class="hero-subtitle">
      Manage your <span>WhatsApp</span> bot hosting account from one place.
    </p>

    <div class="home-buttons">

      <a class="home-button" href="/customer/login">
        <span>
          <span class="symbol">♟</span>
          CUSTOMER LOGIN
        </span>
      </a>

      <a class="home-button" href="/register">
        <span>
          <span class="symbol">✚</span>
          CREATE ACCOUNT
        </span>
      </a>

      <a class="home-button" href="/owner">
        <span>
          <span class="symbol">♛</span>
          OWNER LOGIN
        </span>
      </a>

    </div>

    <div class="hero-brand">${BRAND_NAME}</div>

  </div>
</section>
`, true);
    }

    // ABOUT PAGE
    if (url.pathname === "/about") {
      return page(`
<div class="card">
  <div class="brand">${PLATFORM_NAME}</div>

  <h1>ABOUT OUR PLATFORM</h1>

  <p>Welcome to MR ALVIN TECH CLOUD PLATFORM.</p>

  <p>Our platform provides customer accounts and access to hosting management.</p>

  <p>We are building tools for WhatsApp bot hosting and management.</p>

  <p>Customer registration and account login are available.</p>

  <a class="home-button" href="/">BACK TO HOME</a>
</div>
`);
    }

    // SUPPORT PAGE
    if (url.pathname === "/support") {
      return page(`
<div class="card">
  <div class="brand">${PLATFORM_NAME}</div>

  <h1>SUPPORT CENTER</h1>

  <div class="item">
    <h3>ACCOUNT SUPPORT</h3>
    <p>Get help with customer registration and login.</p>
  </div>

  <div class="item">
    <h3>HOSTING SUPPORT</h3>
    <p>Get information about our WhatsApp bot hosting platform.</p>
  </div>

  <p>For assistance, return to the Home page and use Contact Owner.</p>

  <a class="home-button" href="/">BACK TO HOME</a>
</div>
`);
    }

    // OWNER LOGIN PAGE
    if (url.pathname === "/owner") {
      return page(`
<div class="card">
  <div class="brand">${PLATFORM_NAME}</div>

  <h2>OWNER LOGIN</h2>

  <form method="POST" action="/login">
    <input
      type="password"
      name="password"
      placeholder="Owner password"
      required
    >

    <button type="submit">LOGIN</button>
  </form>
</div>
`);
    }

    // OWNER LOGIN
    if (url.pathname === "/login" && request.method === "POST") {
      const form = await request.formData();
      const submitted = String(form.get("password") || "");

      if (submitted === ownerPassword && submitted.length > 0) {
        const expiry = String(
          Math.floor(Date.now() / 1000) + SESSION_DURATION
        );

        const nonce = crypto.randomUUID();

        const signature = await sign(
          `${expiry}.${nonce}`,
          secret
        );

        const token = `${expiry}.${nonce}.${signature}`;

        return redirect(
          "/dashboard",
          `owner_session=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${SESSION_DURATION}`
        );
      }

      return page(`
<div class="card">
  <h1>WRONG PASSWORD</h1>
  <a href="/owner">TRY AGAIN</a>
</div>
`);
    }

    // START WHATSAPP BOT - OWNER ONLY
    if (url.pathname === "/bot/start" && request.method === "POST") {
      if (!ownerAuthenticated) {
        return redirect("/owner");
      }

      try {
        await botRequest(env, "/api/start", "POST");
      } catch (error) {
        console.error("Bot start request failed:", error.message);
      }

      return redirect("/dashboard");
    }

    // GENERATE WHATSAPP PAIRING CODE - OWNER ONLY
    if (url.pathname === "/bot/pair" && request.method === "POST") {
      if (!ownerAuthenticated) {
        return redirect("/owner");
      }

      try {
        const form = await request.formData();
        const phoneNumber = String(form.get("phoneNumber") || "").trim();

        if (!/^\+?[0-9\s()-]{8,25}$/.test(phoneNumber)) {
          return page(`
<div class="card">
  <h1>INVALID PHONE NUMBER</h1>
  <p>Enter your WhatsApp number with country code.</p>
  <p>Example: 26377XXXXXXXX</p>
  <a href="/dashboard">BACK TO DASHBOARD</a>
</div>
`);
        }

        await botRequest(
          env,
          "/api/pair",
          "POST",
          { phoneNumber }
        );

      } catch (error) {
        console.error("Pairing code request failed:", error.message);

        return page(`
<div class="card">
  <h1>PAIRING CODE REQUEST FAILED</h1>
  <p>${escapeHTML(error.message)}</p>
  <a href="/dashboard">BACK TO DASHBOARD</a>
</div>
`);
      }

      return redirect("/dashboard");
    }

    // STOP WHATSAPP BOT - OWNER ONLY
    if (url.pathname === "/bot/stop" && request.method === "POST") {
      if (!ownerAuthenticated) {
        return redirect("/owner");
      }

      try {
        await botRequest(env, "/api/stop", "POST");
      } catch (error) {
        console.error("Bot stop request failed:", error.message);
      }

      return redirect("/dashboard");
    }

    // OWNER DASHBOARD
    if (url.pathname === "/dashboard") {
      if (!ownerAuthenticated) {
        return redirect("/owner");
      }

      let total = 0;
      let free = 0;
      let customers = [];

      if (env.DB) {
        const stats = await env.DB.prepare(`
          SELECT
            COUNT(*) AS total,
            SUM(
              CASE WHEN plan='FREE' THEN 1 ELSE 0 END
            ) AS free
          FROM customers
        `).first();

        total = stats?.total || 0;
        free = stats?.free || 0;

        const result = await env.DB.prepare(`
          SELECT id,email,plan,status,created_at
          FROM customers
          ORDER BY id DESC
          LIMIT 50
        `).all();

        customers = result.results || [];
      }

      const customerRows = customers.map(c => `
<div class="item">
  <b>${escapeHTML(c.email)}</b><br>
  Plan: ${escapeHTML(c.plan)}<br>
  Status: ${escapeHTML(c.status)}
</div>
`).join("");

      let botStatus = "UNAVAILABLE";
      let botError = "";
      let qrImage = "";
      let pairingCode = "";

      try {
        const statusData = await botRequest(env, "/api/status");

        botStatus = String(statusData.status || "UNKNOWN");

        if (botStatus === "QR_REQUIRED") {
          const qrData = await botRequest(env, "/api/qr");

          if (
            typeof qrData.qr === "string" &&
            /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(qrData.qr)
          ) {
            qrImage = `
<img
  class="qr-image"
  src="${qrData.qr}"
  alt="Private WhatsApp QR Code"
>
`;
          }
        }

        if (
          typeof statusData.pairingCode === "string" &&
          /^[A-Z0-9-]{4,20}$/i.test(statusData.pairingCode)
        ) {
          pairingCode = statusData.pairingCode;
        }

        if (statusData.lastError) {
          botError = String(statusData.lastError);
        }

      } catch (error) {
        botStatus = "CONNECTION ERROR";
        botError = error.message;
      }

      const pairingPanel = `
<div class="item">

  <h3>WHATSAPP PAIRING CODE</h3>

  <p>
    Enter the WhatsApp number you want to connect.
    Include the country code, without needing to show the number publicly.
  </p>

  <form method="POST" action="/bot/pair">

    <input
      type="tel"
      name="phoneNumber"
      placeholder="Example: 26377XXXXXXXX"
      pattern="[+]?[0-9 ()-]{8,25}"
      required
    >

    <button type="submit">GENERATE PAIRING CODE</button>

  </form>

  ${pairingCode ? `
    <div class="pairing-box">

      <h3>YOUR WHATSAPP PAIRING CODE</h3>

      <p>Enter this code in WhatsApp Linked Devices.</p>

      <code class="pairing-code" id="pairingCode">${escapeHTML(pairingCode)}</code>

      <button
        class="copy-button"
        type="button"
        onclick="copyPairingCode()"
      >COPY CODE</button>

      <p id="copyMessage" aria-live="polite"></p>

    </div>

    <script>
    function copyPairingCode(){
      const code = document.getElementById("pairingCode").innerText;

      if(navigator.clipboard && window.isSecureContext){
        navigator.clipboard.writeText(code).then(()=>{
          document.getElementById("copyMessage").innerText = "CODE COPIED!";
        }).catch(()=>{
          document.getElementById("copyMessage").innerText = "Copy failed. Select and copy the code manually.";
        });
      }else{
        document.getElementById("copyMessage").innerText = "Select and copy the code manually.";
      }
    }
    </script>
  ` : `
    <p><small>Your pairing code will appear here after generation.</small></p>
  `}

</div>
`;

      const botPanel = `
<div class="card">

  <h2>WHATSAPP BOT CONTROL</h2>

  <p>
    Bot Status:
    <span class="status">${escapeHTML(botStatus)}</span>
  </p>

  ${botStatus === "QR_REQUIRED"
    ? `
      <h3>SCAN WHATSAPP QR CODE</h3>

      <p>
        Open WhatsApp on your phone, go to Linked Devices,
        then Link a Device and scan this QR.
      </p>

      ${qrImage || "<p>QR code is not available yet. Refresh this page.</p>"}
    `
    : ""
  }

  ${botStatus === "PAIRING_CODE"
    ? "<p>Pairing code has been generated. Use it in WhatsApp Linked Devices.</p>"
    : ""
  }

  ${botStatus === "CONNECTED"
    ? "<p>WhatsApp is connected successfully.</p>"
    : ""
  }

  ${pairingPanel}

  ${botError
    ? `
      <div class="item">
        <b>Bot message:</b><br>
        ${escapeHTML(botError)}
      </div>
    `
    : ""
  }

  <div class="action-row">

    <form method="POST" action="/bot/start">
      <button type="submit">START BOT</button>
    </form>

    <form method="POST" action="/bot/stop">
      <button class="danger-button" type="submit">STOP BOT</button>
    </form>

    <a class="nav-link" href="/dashboard">REFRESH STATUS</a>

  </div>

  <p>
    <small>QR code and pairing code are private. Do not share them with anyone.</small>
  </p>

</div>
`;

      return page(`
<div class="card">

  <div class="brand">${PLATFORM_NAME}</div>

  <h2>WELCOME, OWNER!</h2>

  <p>Owner account: FREE</p>

  <p>Customers registered: ${total}</p>

  <p>Free customer accounts: ${free}/5</p>

  <p>Other customers: $1/month</p>

  <p>Platform: TECH CLOUD PLATFORM</p>

  <a class="nav-link" href="/logout">LOGOUT</a>

</div>

${botPanel}

<div class="card">

  <h3>CUSTOMER ACCOUNTS</h3>

  ${customerRows || "<p>No customers registered yet.</p>"}

</div>
`);
    }

    // OWNER LOGOUT
    if (url.pathname === "/logout") {
      return redirect(
        "/",
        "owner_session=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0"
      );
    }

    if (!env.DB) {
      return page(`
<div class="card">
  <h1>DATABASE MISSING</h1>
  <p>D1 binding DB is not connected.</p>
</div>
`);
    }

    // CUSTOMER REGISTRATION PAGE
    if (url.pathname === "/register" && request.method === "GET") {
      return page(`
<div class="card">

  <div class="brand">${PLATFORM_NAME}</div>

  <h2>CREATE CUSTOMER ACCOUNT</h2>

  <form method="POST" action="/register">

    <input
      type="email"
      name="email"
      placeholder="Email address"
      required
    >

    <input
      type="password"
      name="password"
      placeholder="Create password (8+ characters)"
      minlength="8"
      required
    >

    <button type="submit">CREATE ACCOUNT</button>

  </form>

  <p>
    <a href="/customer/login">ALREADY HAVE AN ACCOUNT? LOGIN</a>
  </p>

</div>
`);
    }

    // CUSTOMER REGISTRATION
    if (url.pathname === "/register" && request.method === "POST") {
      const form = await request.formData();

      const email = String(form.get("email") || "")
        .trim()
        .toLowerCase();

      const password = String(form.get("password") || "");

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return page(`
<div class="card">
  <h1>INVALID EMAIL</h1>
  <a href="/register">TRY AGAIN</a>
</div>
`);
      }

      if (password.length < 8 || password.length > 128) {
        return page(`
<div class="card">
  <h1>PASSWORD MUST BE 8 TO 128 CHARACTERS</h1>
  <a href="/register">TRY AGAIN</a>
</div>
`);
      }

      const passwordHash = await hashPassword(password);

      try {
        await env.DB.prepare(`
          INSERT INTO customers (
            email,
            password_hash,
            plan,
            status
          )
          VALUES (
            ?,
            ?,
            CASE
              WHEN (
                SELECT COUNT(*)
                FROM customers
                WHERE plan='FREE'
              ) < 5
              THEN 'FREE'
              ELSE 'PAID'
            END,
            CASE
              WHEN (
                SELECT COUNT(*)
                FROM customers
                WHERE plan='FREE'
              ) < 5
              THEN 'ACTIVE'
              ELSE 'PENDING'
            END
          )
        `).bind(email, passwordHash).run();

        const account = await env.DB.prepare(
          "SELECT id,plan,status FROM customers WHERE email = ?"
        ).bind(email).first();

        if (account.status === "PENDING") {
          return page(`
<div class="card">

  <h1>REGISTRATION SUCCESSFUL</h1>

  <p>Your account is waiting for payment activation.</p>

  <p>Plan: PAID ($1/month)</p>

  <p>Contact the owner to activate your account.</p>

  <a href="/customer/login">CUSTOMER LOGIN</a>

</div>
`);
        }

        return page(`
<div class="card">

  <h1>ACCOUNT CREATED!</h1>

  <p>Your account is FREE.</p>

  <p>You can now login.</p>

  <a href="/customer/login">CUSTOMER LOGIN</a>

</div>
`);

      } catch (error) {
        console.error("Customer registration failed:", error);

        return page(`
<div class="card">
  <h1>REGISTRATION FAILED</h1>
  <p>This email may already be registered.</p>
  <a href="/register">TRY AGAIN</a>
</div>
`);
      }
    }

    // CUSTOMER LOGIN PAGE
    if (url.pathname === "/customer/login" && request.method === "GET") {
      return page(`
<div class="card">

  <h1 style="text-align:center;">
    WELCOME TO MR ALVIN🥷🇺🇲. | TECH CLOUD PLATFORM
  </h1>

  <h2 style="text-align:center;">CUSTOMER LOGIN</h2>

  <form method="POST" action="/customer/login">

    <input
      type="email"
      name="email"
      placeholder="Enter your email address"
      required
    >

    <input
      type="password"
      name="password"
      placeholder="Enter your password"
      required
    >

    <button type="submit">LOGIN</button>

  </form>

  <p>
    <a href="/register">CREATE ACCOUNT</a>
  </p>

</div>
`);
    }

    // CUSTOMER LOGIN
    if (url.pathname === "/customer/login" && request.method === "POST") {
      const form = await request.formData();

      const email = String(form.get("email") || "")
        .trim()
        .toLowerCase();

      const password = String(form.get("password") || "");

      const account = await env.DB.prepare(
        "SELECT * FROM customers WHERE email = ? LIMIT 1"
      ).bind(email).first();

      if (
        !account ||
        !(await verifyPassword(password, account.password_hash))
      ) {
        return page(`
<div class="card">
  <h1>LOGIN FAILED</h1>
  <p>Check your email and password.</p>
  <a href="/customer/login">TRY AGAIN</a>
</div>
`);
      }

      if (account.status !== "ACTIVE") {
        return page(`
<div class="card">
  <h1>ACCOUNT PENDING</h1>
  <p>Your account is not active yet. Contact the owner.</p>
</div>
`);
      }

      const token = randomToken();
      const tokenHash = await digest(token);

      const expiry = Math.floor(Date.now() / 1000) + SESSION_DURATION;

      await env.DB.prepare(`
        INSERT INTO customer_sessions (
          customer_id,
          token_hash,
          expires_at
        )
        VALUES (?,?,?)
      `).bind(account.id, tokenHash, expiry).run();

      return redirect(
        "/customer/dashboard",
        customerCookie(token)
      );
    }

    // CUSTOMER DASHBOARD
    if (url.pathname === "/customer/dashboard") {
      const customer = await getCustomer(request, env);

      if (!customer) {
        return redirect("/customer/login");
      }

      return page(`
<div class="card">

  <div class="brand">${PLATFORM_NAME}</div>

  <h2>WELCOME, ${escapeHTML(customer.email)}</h2>

  <p>Account: ACTIVE</p>

  <p>Plan: ${escapeHTML(customer.plan)}</p>

  <p>Platform: TECH CLOUD PLATFORM</p>

  <div class="item">

    <h3>BOT MANAGEMENT</h3>

    <p>
      Contact the owner for bot hosting activation and management.
    </p>

  </div>

  <a href="/customer/logout">
    <button>LOGOUT</button>
  </a>

</div>
`);
    }

    // CUSTOMER LOGOUT
    if (url.pathname === "/customer/logout") {
      const token = getCookie(request, "customer_session");

      if (token) {
        await env.DB.prepare(
          "DELETE FROM customer_sessions WHERE token_hash = ?"
        ).bind(await digest(token)).run();
      }

      return redirect("/", clearCustomerCookie());
    }

    return new Response("Not Found", {
      status: 404
    });
  }
};

