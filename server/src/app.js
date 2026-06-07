import express from "express";
import cors from "cors";
import authRoutes from "./routes/authRoutes.js";
import studyRoutes from "./routes/studyRoutes.js";
import settingsRoutes from "./routes/settingsRoutes.js";
import statsRoutes from "./routes/statsRoutes.js";
import achievementRoutes from "./routes/achievementRoutes.js";
import presenceRoutes from "./routes/presenceRoutes.js";

const app = express();

app.use(
  cors({
    origin: (origin, callback) => {
      const allowedOrigin = process.env.CORS_ORIGIN || "http://localhost:5173";
      // Allow the configured origin plus any localhost on Vite's typical port range
      if (!origin || origin === allowedOrigin || /^http:\/\/localhost:517[0-9]$/.test(origin)) {
        callback(null, true);
      } else {
        callback(null, false);
      }
    },
    credentials: true
  })
);

app.use(express.json({ limit: "1mb" }));

// ── Production: serve built frontend ──
import { existsSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const distPath = join(__dirname, "..", "..", "dist");

if (existsSync(distPath)) {
  app.use(express.static(distPath));
  // SPA fallback — serve index.html for all non-API routes
  app.get(/^\/(?!api\/).*/, (req, res) => {
    res.sendFile(join(distPath, "index.html"));
  });
}

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "Deep Time API is running"
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/study", studyRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api/stats", statsRoutes);
app.use("/api/achievements", achievementRoutes);
app.use("/api/presence", presenceRoutes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "接口不存在"
  });
});

app.use((error, req, res, next) => {
  console.error(error);

  if (error.code === "ER_ACCESS_DENIED_ERROR") {
    return res.status(500).json({
      success: false,
      message: "数据库账号或密码错误，请检查 server/.env 中的 DB_USER 和 DB_PASSWORD"
    });
  }

  if (error.code === "ER_BAD_DB_ERROR") {
    return res.status(500).json({
      success: false,
      message: "数据库不存在，请先执行 server/sql/schema.sql 初始化 cyber_zen_room"
    });
  }

  if (error.code === "ECONNREFUSED") {
    return res.status(500).json({
      success: false,
      message: "无法连接 MySQL，请确认数据库服务已启动且 DB_HOST/DB_PORT 正确"
    });
  }

  res.status(500).json({
    success: false,
    message: "服务器内部错误"
  });
});

export default app;
