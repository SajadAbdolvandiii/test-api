import { Router } from "express";

const router = Router();

interface HealthCheck {
  name: string;
  check: () => Promise<boolean>;
}

const checks: HealthCheck[] = [];

export function registerHealthCheck(name: string, check: () => Promise<boolean>) {
  checks.push({ name, check });
}

router.get("/health", async (_req, res) => {
  const results: Record<string, string> = {};
  let healthy = true;

  for (const { name, check } of checks) {
    try {
      const ok = await check();
      results[name] = ok ? "ok" : "fail";
      if (!ok) healthy = false;
    } catch {
      results[name] = "fail";
      healthy = false;
    }
  }

  const status = healthy ? 200 : 503;
  res.status(status).json({
    status: healthy ? "ok" : "degraded",
    uptime: process.uptime(),
    ...(checks.length > 0 && { checks: results }),
  });
});

export default router;
