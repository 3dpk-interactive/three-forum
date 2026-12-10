import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import path from "node:path";
import { fileURLToPath } from "node:url";
import communityRoutes from "./routes/community.js";

const app = express();
const port = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === "production";

const allowedOrigins = (
    process.env.CLIENT_ORIGIN ||
    "http://localhost:5173"
)
    .split(",")
    .map(origin => origin.trim().replace(/\/$/, ""))
    .filter(Boolean);

  const corsOptions = {
    origin(origin, callback) {
        // Allow requests without an Origin header, such as curl
        // and server-to-server requests.
        if (!origin) {
            return callback(null, true);
        }

        if (allowedOrigins.includes(origin)) {
            return callback(null, true);
        }

        console.error("Blocked CORS origin:", origin);
        console.error("Allowed origins:", allowedOrigins);

        return callback(new Error("Origin not allowed by CORS"));
    },

    methods: ["GET", "HEAD", "OPTIONS"],

    allowedHeaders: [
        "Content-Type",
        "Accept"
    ],

    optionsSuccessStatus: 204
};

app.disable("x-powered-by");
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "https:", "http:"],
      connectSrc: ["'self'", "https://discourse.threejs.org"],
      fontSrc: ["'self'", "data:", "https:"],
      objectSrc: ["'none'"],
      frameAncestors: ["'none'"]
    }
  }
}));
app.use(cors(corsOptions));
app.options(/.*/, cors(corsOptions));
app.use(morgan(isProduction ? "combined" : "dev"));

app.get("/health", (_req, res) => res.json({ ok: true }));
app.use("/api/community", communityRoutes);

if (isProduction) {
  const dirname = path.dirname(fileURLToPath(import.meta.url));
  const dist = path.resolve(dirname, "../dist");
  app.use(express.static(dist, { index: false, maxAge: "1h" }));
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api/")) return next();
    res.sendFile(path.join(dist, "index.html"));
  });
}

app.use((error, _req, res, _next) => {
  const status = Number(error.status) || 500;
  if (status >= 500) console.error(error);
  if (error.retryAfter) res.set("Retry-After", error.retryAfter);
  res.status(status).json({
    error: status === 500 ? "Internal server error" : error.message,
    source: "threejs-discourse"
  });
});

app.listen(port, () => {
  console.log(`Community mirror API listening on http://localhost:${port}`);
});
