
export default {
  async fetch(request) {
    const html = `
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>MR ALVIN | TECH VPS</title>
<style>
* { box-sizing:border-box; }
body {
  margin:0;
  background:#07111f;
  color:white;
  font-family:Arial,sans-serif;
}
header {
  padding:25px 18px;
  background:#101e32;
  border-bottom:1px solid #24415f;
}
h1 { color:#32baff; font-size:24px; }
main { padding:22px; max-width:900px; margin:auto; }
.card {
  background:#11243a;
  border:1px solid #244866;
  border-radius:14px;
  padding:20px;
  margin:16px 0;
}
button {
  background:#078bea;
  color:white;
  border:0;
  padding:13px 20px;
  border-radius:8px;
  font-weight:bold;
}
.green { color:#42e69b; }
.small { color:#a9bed3; }
</style>
</head>
<body>
<header>
<h1>MR ALVIN | TECH VPS</h1>
<p>WhatsApp Bot Hosting Platform</p>
</header>
<main>
<h2>Welcome to MR ALVIN TECH VPS</h2>
<p class="small">Your bots. Your control. Your cloud.</p>

<div class="card">
<h3>Server Status</h3>
<p class="green">● Website Online</p>
<p class="small">Bot hosting server connection: Not configured</p>
</div>

<div class="card">
<h3>Hosting Plans</h3>
<p>Owner: FREE - Unlimited access</p>
<p>Free users: 5 accounts total</p>
<p>Paid users: $1 / month</p>
</div>

<div class="card">
<h3>WhatsApp Bot Hosting</h3>
<p class="small">Deploy and manage your WhatsApp bots here.</p>
<button onclick="alert('Bot server will be connected in a later step.')">
Deploy a Bot
</button>
</div>

<footer class="small">
<p>© 2026 MR ALVIN | TECH VPS</p>
</footer>
</main>
</body>
</html>`;
    return new Response(html, {
      headers: {
        "content-type": "text/html;charset=UTF-8"
      }
    });
  }
};
