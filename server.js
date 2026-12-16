const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 4242;
const SECRET_KEY = process.env.STRIPE_SECRET_KEY;
const PUBLISHABLE_KEY = process.env.STRIPE_PUBLISHABLE_KEY;

if (!SECRET_KEY || !PUBLISHABLE_KEY) {
  console.error("Set STRIPE_SECRET_KEY and STRIPE_PUBLISHABLE_KEY first.");
  process.exit(1);
}

const sendJson = (res, status, body) => {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
};

const sendFile = (res, file) => {
  fs.readFile(path.join(__dirname, "public", file), (err, data) => {
    if (err) {
      res.writeHead(404);
      return res.end("Not found");
    }
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(data);
  });
};

const createPaymentIntent = async () => {
  const body = new URLSearchParams({
    amount: "40000",
    currency: "usd",
    "automatic_payment_methods[enabled]": "true",
  });
  const response = await fetch("https://api.stripe.com/v1/payment_intents", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${SECRET_KEY}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
  });
  return response.json();
};

http
  .createServer(async (req, res) => {
    const { pathname } = new URL(req.url, `http://${req.headers.host}`);

    if (req.method === "GET" && pathname === "/") return sendFile(res, "index.html");
    if (req.method === "GET" && pathname === "/complete") return sendFile(res, "complete.html");
    if (req.method === "GET" && pathname === "/config") {
      return sendJson(res, 200, { publishableKey: PUBLISHABLE_KEY });
    }
    if (req.method === "POST" && pathname === "/create-intent") {
      try {
        const intent = await createPaymentIntent();
        if (intent.error) return sendJson(res, 400, { error: intent.error.message });
        return sendJson(res, 200, { clientSecret: intent.client_secret });
      } catch (e) {
        return sendJson(res, 500, { error: e.message });
      }
    }

    res.writeHead(404);
    res.end("Not found");
  })
  .listen(PORT, () => console.log(`http://localhost:${PORT}`));
