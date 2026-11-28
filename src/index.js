
const SESSION_DURATION = 86400;

async function hash(value) {
  const data = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return btoa(String.fromCharCode(...new Uint8Array(digest)));
}

async function sign(value, secret) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );

  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(value)
  );

  return btoa(String.fromCharCode(...new Uint8Array(signature)));
}

async function verify(value, signature, secret) {
  const expected = await sign(value, secret);
  return expected === signature;
}

function page(content) {
  return new Response(`<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>MR ALVIN | TECH VPS</title>
<style>
body{margin:0;background:#07111f;color:white;font-family:Arial,sans-serif}
main{max-width:650px;margin:65px auto;padding:25px}
.card{background:#10243a;padding:25px;border-radius:15px}
h1{color:#25bfff}
input{box-sizing:border-box;width:100%;padding:14px;margin:12px 0;border-radius:8px;border:0}
button{background:#078bff;color:white;border:0;padding:13px 22px;border-radius:8px;font-weight:bold}
small{color:#a9c5df}
</style>
</head>
<body><main>${content}</main></body></html>`, {
    headers: { "Content-Type": "text/html;charset=UTF-8" }
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const secret = env.SESSION_SECRET;
    const password = env.OWNER_PASSWORD;

    if (!secret || !password) {
      return page("<div class='card'><h1>Setup required</h1><p>Owner secrets have not been configured.</p></div>");
    }

    const cookie = request.headers.get("Cookie") || "";
    const match = cookie.match(/owner_session=([^;]+)/);
    let authenticated = false;

    if (match) {
      const parts = match[1].split(".");
      if (parts.length === 3) {
        const [expiry, nonce, signature] = parts;
        if (Number(expiry) > Math.floor(Date.now() / 1000)) {
          authenticated = await verify(
            `${expiry}.${nonce}`,
            signature,
            secret
          );
        }
      }
    }

    if (url.pathname === "/login" && request.method === "POST") {
      const form = await request.formData();
      const submitted = String(form.get("password") || "");

      if (submitted.length > 0 && submitted === password) {
        const expiry = String(Math.floor(Date.now() / 1000) + SESSION_DURATION);
        const nonce = crypto.randomUUID();
        const signature = await sign(`${expiry}.${nonce}`, secret);
        const token = `${expiry}.${nonce}.${signature}`;

        return new Response(null, {
          status: 303,
          headers: {
            Location: "/dashboard",
            "Set-Cookie": `owner_session=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${SESSION_DURATION}`
          }
        });
      }

      return page("<div class='card'><h1>Wrong password</h1><p>Try again.</p><a href='/'>Back to login</a></div>");
    }

    if (url.pathname === "/logout") {
      return new Response(null, {
        status: 303,
        headers: {
          Location: "/",
          "Set-Cookie": "owner_session=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0"
        }
      });
    }

    if (url.pathname === "/dashboard") {
      if (!authenticated) {
        return new Response(null, {
          status: 303,
          headers: { Location: "/" }
        });
      }

      return page(`<div class="card">
<h1>MR ALVIN | TECH VPS</h1>
<h2>Welcome, Owner!</h2>
<p>Owner account: FREE</p>
<p>Free customer slots: 5</p>
<p>Other customers: $1/month</p>
<p>Platform: WhatsApp Bot Hosting</p>
<p><small>Dashboard prototype. Bot runtime, customer accounts and payments are not yet connected.</small></p>
<a href="/logout"><button>Logout</button></a>
</div>`);
    }

    return page(`<div class="card">
<h1>MR ALVIN | TECH VPS</h1>
<p>Owner Login</p>
<form method="POST" action="/login">
<input type="password" name="password" placeholder="Enter owner password" required>
<button type="submit">Login</button>
</form>
<small>Secure owner access</small>
</div>`);
  }
};

