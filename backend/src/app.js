const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const mongoose = require("mongoose");
const { errorHandler } = require("./utils/http");
function createApp() {
  const app = express();
  const origins = (
    process.env.CORS_ORIGINS || "http://localhost:5173,http://localhost:3000"
  )
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  app.disable("x-powered-by");
  app.use(helmet());
  app.use(
    cors({
      origin: (origin, cb) => cb(null, !origin || origins.includes(origin)),
      exposedHeaders: ["X-Total-Count", "X-Page", "X-Page-Size"],
    }),
  );
  app.use(express.json({ limit: "512kb" }));
  app.use(
    "/uploads",
    express.static(require("path").join(__dirname, "../uploads"), {
      setHeaders: (r) => {
        r.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
        r.setHeader("X-Content-Type-Options", "nosniff");
      },
    }),
  );
  app.set("query parser", "simple");
  app.use("/api", (req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });
  app.use("/api/upload", require("./routes/uploadRoutes"));
  app.use("/api/cms", require("./routes/cmsRoutes"));
  for (const name of [
    "auth",
    "admin",
    "public",
    "church",
    "preschool",
    "member",
    "pages",
  ]) {
    app.use(
      "/api/" + name,
      require("./routes/" + (name === "pages" ? "page" : name) + "Routes"),
    );
  }
  app.get("/", (_req, res) => res.send("SJLC MERN API Running"));
  app.get("/api/health", (_req, res) => {
    const ready = mongoose.connection.readyState === 1;
    res.status(ready ? 200 : 503).json({ status: ready ? "ok" : "not_ready" });
  });
  app.use((_req, res) => res.status(404).json({ message: "Route not found" }));
  app.use(errorHandler);
  return app;
}
module.exports = { createApp };
