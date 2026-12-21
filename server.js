// Production entry point for cPanel "Setup Node.js App" (Phusion Passenger) or any plain Node host.
// Passenger sets PORT (or passes a socket path); `npm run build` must have been run first.
const { createServer } = require("node:http");
const next = require("next");

process.env.NODE_ENV = "production";
const port = process.env.PORT || 3000;
const app = next({ dev: false, dir: __dirname });
const handle = app.getRequestHandler();

app
  .prepare()
  .then(() => {
    createServer((req, res) => handle(req, res)).listen(port, () => {
      console.log(`MH Group site ready on ${port}`);
    });
  })
  .catch((err) => {
    console.error("Failed to start the Next.js server:", err);
    process.exit(1);
  });
