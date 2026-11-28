
const OWNER_PASSWORD = "CHANGE-THIS-STRONG-PASSWORD";

export default {
  async fetch(request) {
    const url = new URL(request.url);

    if (url.pathname === "/login" && request.method === "POST") {
      const data = await request.formData();
      const password = data.get("password");

      if (password === OWNER_PASSWORD) {
        return new Response(
          `<h2>Welcome, Owner!</h2><p>MR ALVIN | TECH VPS</p><a href="/">Dashboard</a>`,
          {
            headers: {
              "Content-Type": "text/html; charset=UTF-8",
              "Set-Cookie": "owner_session=loggedin; HttpOnly; Secure; SameSite=Strict; Path=/"
            }
          }
        );
      }

      return new Response("Wrong password", { status: 401 });
    }

    const page = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>MR ALVIN | TECH VPS</title>
        <style>
          body { background:#07111f; color:white; font-family:Arial; text-align:center; padding:35px 15px; }
          .box { max-width:400px; margin:50px auto; padding:25px; background:#12243a; border-radius:15px; }
          input,button { width:90%; padding:14px; margin:10px; border-radius:8px; border:0; }
          button { background:#00aaff; color:white; font-weight:bold; }
        </style>
      </head>
      <body>
        <h2>MR ALVIN | TECH VPS</h2>
        <div class="box">
          <h3>Owner Login</h3>
          <form action="/login" method="POST">
            <input type="password" name="password" placeholder="Owner Password" required>
            <button type="submit">LOGIN</button>
          </form>
        </div>
      </body>
      </html>
    `;

    return new Response(page, {
      headers: { "Content-Type": "text/html; charset=UTF-8" }
    });
  }
};

