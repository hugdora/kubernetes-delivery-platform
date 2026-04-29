const express = require("express");
const app = express();
const PORT = process.env.PORT || 3000;
const VERSION = process.env.APP_VERSION || "1.0.0";
const ENV = process.env.NODE_ENV || "development";

// Readiness probe — checks app is ready to serve traffic
app.get("/ready", (req, res) => {
  res.status(200).json({ status: "ready", version: VERSION, env: ENV });
});

// Liveness probe — checks app is alive and not deadlocked
app.get("/live", (req, res) => {
  res.status(200).json({ status: "alive" });
});

// Main route
app.get("/", (req, res) => {
  res.json({
    message: "Kubernetes Delivery Platform — Node.js/Express",
    version: VERSION,
    environment: ENV,
    platform: {
      runtime: `Node.js ${process.version}`,
      uptime: `${Math.floor(process.uptime())}s`,
      hostname: require("os").hostname(),
    },
    pipeline: "GitHub → Docker → Registry → Kubernetes → Ingress",
  });
});

// Health summary
app.get("/health", (req, res) => {
  res.json({
    status: "healthy",
    checks: {
      server: "ok",
      uptime: process.uptime(),
      memory: process.memoryUsage(),
    },
  });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT} | version ${VERSION} | env ${ENV}`);
});
