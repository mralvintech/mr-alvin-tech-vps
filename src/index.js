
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
    if (!Number.isInteger(count) || count < 1 || count > 100000) return false;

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

function page(content) {
  const watermark = Array.from(
    { length: 18 },
    () => `<span>${BRAND_NAME}</span>`
  ).join("");

  return new Response(`<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#050914">
<title>${PLATFORM_NAME}</title>
<style>
*{box-sizing:border-box}
body{
  margin:0;
  min-height:100vh;
  background:radial-gradient(circle at top,#102747 0%,#050914 55%,#02050b 100%);
  color:#f2f7ff;
  font-family:Arial,sans-serif;
  overflow-x:hidden;
}
.watermark{
  position:fixed;
  inset:-15%;
  display:grid;
  grid-template-columns:repeat(3,1fr);
  align-items:center;
  justify-items:center;
  transform:rotate(-18deg);
  opacity:.12;
  pointer-events:none;
  z-index:0;
}
.watermark span{
  color:#39baff;
  font-size:clamp(14px,2.8vw,25px);
  font-weight:900;
  white-space:nowrap;
  text-shadow:0 0 12px #078bff;
  padding:35px 8px;
}
main{
  position:relative;
  z-index:1;
  max-width:680px;
  margin:30px auto;
  padding:18px;
}
.card{
  background:linear-gradient(145deg,#101e33,#081323);
  border:1px solid #168bd1;
  box-shadow:0 0 22px #078bff24;
  padding:25px;
  border-radius:17px;
  margin-bottom:20px;
}
h1{
  color:#39baff;
  text-shadow:0 0 12px #078bff77;
  font-size:clamp(22px,5vw,31px);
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
  font-size:16px;
}
button{
  background:linear-gradient(90deg,#087bff,#35c5ff);
  color:white;
  border:0;
  padding:14px 23px;
  border-radius:9px;
  font-weight:bold;
  cursor:pointer;
  box-shadow:0 0 13px #078bff55;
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
  overflow-wrap:anywhere;
}
.brand{
  color:#42bdff;
  font-weight:bold;
  text-align:center;
  line-height:1.6;
}
hr{border:0;border-top:1px solid #28516f;margin:20px 0}
footer{
  position:relative;
  z-index:1;
  text-align:center;
  padding:25px 15px;
  margin-top:25px;
  border-top:1px solid #17486d;
  color:#c2d5e9;
  line-height:1.9;
}
.contact-link{
  display:inline-block;
  margin:7px;
  padding:12px 18px;
  border:1px solid #168bd1;
  border-radius:9px;
  background:#071a2d;
  color:#42bdff;
  font-weight:bold;
}
.contact-link:hover{
  background:#087bff;
  color:white;
  text-decoration:none;
}
</style>
</head>
<body>
<div class="watermark">${watermark}</div>
<main>${content}</main>
<footer>
  <div class="brand">${PLATFORM_NAME}</div>
  <b>CONTACT OWNER</b>
  <div>
    <a class="contact-link" href="${WHATSAPP_1}" target="_blank" rel="noopener">WHATSAPP OWNER</a>
  </div>
  <div>
    <a class="contact-link" href="${WHATSAPP_2}" target="_blank" rel="noopener">WHATSAPP SUPPORT</a>
  </div>
  <div>
    <a class="contact-link" href="${SUPPORT_EMAIL}">EMAIL OWNER</a>
  </div>
  <small>Powered by ${BRAND_NAME}</small>
</footer>
</body>
</html>`, {
    headers: { "Content-Type": "text/html;charset=UTF-8" }
  });
}

function redirect(location, cookie) {
  const headers = { Location: location };
  if (cookie) headers["Set-Cookie"] = cookie;
  return new Response(null, { status: 303, headers });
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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const secret = env.SESSION_SECRET;
    const ownerPassword = env.OWNER_PASSWORD;

    if (!secret || !ownerPassword) {
      return page("<div class='card'><h1>Setup Required</h1><p>Owner secrets are missing.</p></div>");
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

    // HOME
    if (url.pathname === "/") {
      return page(`<div class="card">
<div class="brand">${PLATFORM_NAME}</div>
<h1>WELCOME TO MR ALVIN🥷🇺🇲 | TECH CLOUD PLATFORM</h1>
<p>Manage your WhatsApp bot hosting account from one place.</p>
<div class="item"><a href="/customer/login">Customer Login</a></div>
<div class="item"><a href="/register">Create Customer Account</a></div>
<hr>
<div class="item"><a href="/owner">Owner Login</a></div>
<p><small>${BRAND_NAME}</small></p>
</div>`);
    }

    // OWNER LOGIN PAGE
    if (url.pathname === "/owner") {
      return page(`<div class="card">
<div class="brand">${PLATFORM_NAME}</div>
<h2>Owner Login</h2>
<form method="POST" action="/login">
<input type="password" name="password" placeholder="Owner password" required>
<button type="submit">Login</button>
</form>
</div>`);
    }

    // OWNER LOGIN
    if (url.pathname === "/login" && request.method === "POST") {
      const form = await request.formData();
      const submitted = String(form.get("password") || "");

      if (submitted === ownerPassword && submitted.length > 0) {
        const expiry = String(Math.floor(Date.now() / 1000) + SESSION_DURATION);
        const nonce = crypto.randomUUID();
        const signature = await sign(`${expiry}.${nonce}`, secret);
        const token = `${expiry}.${nonce}.${signature}`;

        return redirect(
          "/dashboard",
          `owner_session=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${SESSION_DURATION}`
        );
      }

      return page("<div class='card'><h1>Wrong Password</h1><a href='/owner'>Try again</a></div>");
    }

    // OWNER DASHBOARD
    if (url.pathname === "/dashboard") {
      if (!ownerAuthenticated) return redirect("/owner");

      let total = 0;
      let free = 0;
      let customers = [];

      if (env.DB) {
        const stats = await env.DB.prepare(`
          SELECT COUNT(*) AS total,
          SUM(CASE WHEN plan='FREE' THEN 1 ELSE 0 END) AS free
          FROM customers
        `).first();

        total = stats?.total || 0;
        free = stats?.free || 0;

        const result = await env.DB.prepare(`
          SELECT id,email,plan,status,created_at
          FROM customers ORDER BY id DESC LIMIT 50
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

      return page(`<div class="card">
<div class="brand">${PLATFORM_NAME}</div>
<h2>Welcome, Owner!</h2>
<p>Owner account: FREE</p>
<p>Customers registered: ${total}</p>
<p>Free customer accounts: ${free}/5</p>
<p>Other customers: $1/month</p>
<p>Platform: TECH CLOUD PLATFORM</p>
<h3>Customer Accounts</h3>
${customerRows || "<p>No customers registered yet.</p>"}
<p><small>Bot runtime and payment processing are not connected yet.</small></p>
<a href="/logout"><button>Logout</button></a>
</div>`);
    }

    // OWNER LOGOUT
    if (url.pathname === "/logout") {
      return redirect(
        "/",
        "owner_session=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0"
      );
    }

    if (!env.DB) {
      return page("<div class='card'><h1>Database Missing</h1><p>D1 binding DB is not connected.</p></div>");
    }

    // CUSTOMER REGISTRATION PAGE
    if (url.pathname === "/register" && request.method === "GET") {
      return page(`<div class="card">
<div class="brand">${PLATFORM_NAME}</div>
<h2>Create Customer Account</h2>
<form method="POST" action="/register">
<input type="email" name="email" placeholder="Email address" required>
<input type="password" name="password" placeholder="Create password (8+ characters)" minlength="8" required>
<button type="submit">Register</button>
</form>
<p><a href="/customer/login">Already have an account? Login</a></p>
</div>`);
    }

    // CUSTOMER REGISTRATION
    if (url.pathname === "/register" && request.method === "POST") {
      const form = await request.formData();
      const email = String(form.get("email") || "").trim().toLowerCase();
      const password = String(form.get("password") || "");

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return page("<div class='card'><h1>Invalid Email</h1><a href='/register'>Try again</a></div>");
      }

      if (password.length < 8 || password.length > 128) {
        return page("<div class='card'><h1>Password must be 8 to 128 characters</h1><a href='/register'>Try again</a></div>");
      }

      const passwordHash = await hashPassword(password);

      try {
        await env.DB.prepare(`
          INSERT INTO customers (email,password_hash,plan,status)
          VALUES (
            ?, ?,
            CASE WHEN (SELECT COUNT(*) FROM customers WHERE plan='FREE') < 5
              THEN 'FREE' ELSE 'PAID' END,
            CASE WHEN (SELECT COUNT(*) FROM customers WHERE plan='FREE') < 5
              THEN 'ACTIVE' ELSE 'PENDING' END
          )
        `).bind(email, passwordHash).run();

        const account = await env.DB.prepare(
          "SELECT id,plan,status FROM customers WHERE email = ?"
        ).bind(email).first();

        if (account.status === "PENDING") {
          return page(`<div class="card">
<h1>Registration Successful</h1>
<p>Your account is waiting for payment activation.</p>
<p>Plan: PAID ($1/month)</p>
<p>Contact the owner to activate your account.</p>
<a href="/customer/login">Customer Login</a>
</div>`);
        }

        return page(`<div class="card">
<h1>Account Created!</h1>
<p>Your account is FREE.</p>
<p>You can now login.</p>
<a href="/customer/login">Customer Login</a>
</div>`);
      } catch (error) {
        return page("<div class='card'><h1>Registration Failed</h1><p>This email may already be registered.</p><a href='/register'>Try again</a></div>");
      }
    }

    // CUSTOMER LOGIN PAGE
    if (url.pathname === "/customer/login" && request.method === "GET") {
      return page(`<div class="card">
<div class="brand">${PLATFORM_NAME}</div>
<h2>Customer Login</h2>
<form method="POST" action="/customer/login">
<input type="email" name="email" placeholder="Email address" required>
<input type="password" name="password" placeholder="Password" required>
<button type="submit">Login</button>
</form>
<p><a href="/register">Create account</a></p>
</div>`);
    }

    // CUSTOMER LOGIN
    if (url.pathname === "/customer/login" && request.method === "POST") {
      const form = await request.formData();
      const email = String(form.get("email") || "").trim().toLowerCase();
      const password = String(form.get("password") || "");

      const account = await env.DB.prepare(
        "SELECT * FROM customers WHERE email = ? LIMIT 1"
      ).bind(email).first();

      if (!account || !(await verifyPassword(password, account.password_hash))) {
        return page("<div class='card'><h1>Login Failed</h1><p>Check your email and password.</p><a href='/customer/login'>Try again</a></div>");
      }

      if (account.status !== "ACTIVE") {
        return page("<div class='card'><h1>Account Pending</h1><p>Your account is not active yet. Contact the owner.</p></div>");
      }

      const token = randomToken();
      const tokenHash = await digest(token);
      const expiry = Math.floor(Date.now() / 1000) + SESSION_DURATION;

      await env.DB.prepare(`
        INSERT INTO customer_sessions (customer_id,token_hash,expires_at)
        VALUES (?,?,?)
      `).bind(account.id, tokenHash, expiry).run();

      return redirect("/customer/dashboard", customerCookie(token));
    }

    // CUSTOMER DASHBOARD
    if (url.pathname === "/customer/dashboard") {
      const customer = await getCustomer(request, env);

      if (!customer) return redirect("/customer/login");

      return page(`<div class="card">
<div class="brand">${PLATFORM_NAME}</div>
<h2>Welcome, ${escapeHTML(customer.email)}</h2>
<p>Account: ACTIVE</p>
<p>Plan: ${escapeHTML(customer.plan)}</p>
<p>Platform: TECH CLOUD PLATFORM</p>
<div class="item">
  <h3>Bot Management</h3>
  <p>Bot deployment and WhatsApp runtime are not connected yet.</p>
</div>
<a href="/customer/logout"><button>Logout</button></a>
</div>`);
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

    return new Response("Not Found", { status: 404 });
  }
};

