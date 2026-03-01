import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import healthRouter from "./routes/health";
import echoRouter from "./routes/echo";
import timeRouter from "./routes/time";
import { notFoundHandler, errorHandler } from "./middleware/errorHandler";

const app = express();

const port = Number(process.env.PORT ?? 3000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error(`Invalid PORT: ${process.env.PORT}`);
}

const corsOrigin = process.env.CORS_ORIGIN;
app.use(
  cors({
    origin: corsOrigin ? corsOrigin.split(",") : true,
  }),
);
app.use(helmet());
app.use(express.json({ limit: "10kb" }));
app.use(morgan("combined"));
app.use(
  rateLimit({
    windowMs: 60_000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
  }),
);

app.use(healthRouter);
app.use(echoRouter);
app.use(timeRouter);

app.use(notFoundHandler);
app.use(errorHandler);

let server: ReturnType<typeof app.listen> | undefined;

function startServer() {
  server = app.listen(port, () => {
    console.log(`Server running on port ${port}`);
  });
  return server;
}

function shutdown(signal: string) {
  console.log(`${signal} received — shutting down`);
  if (server) {
    server.close(() => {
      console.log("Server closed");
      process.exit(0);
    });
  } else {
    process.exit(0);
  }
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

if (require.main === module) {
  startServer();
}

export { app, startServer };
