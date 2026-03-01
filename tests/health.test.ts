import { describe, it, expect } from "vitest";
import request from "supertest";
import { app } from "../src/index";
import { registerHealthCheck } from "../src/routes/health";

// NOTE: registerHealthCheck mutates a module-level singleton.
// Tests within this file are cumulative — each registration persists.
// This file runs in its own vitest worker, so it does not affect routes.test.ts.

describe("GET /health — with registered checks", () => {
  it("includes a passing check in the response", async () => {
    registerHealthCheck("db", async () => true);

    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
    expect(res.body.checks).toBeDefined();
    expect(res.body.checks.db).toBe("ok");
  });

  it("reports 200 when all checks pass", async () => {
    registerHealthCheck("cache", async () => true);

    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
    // cumulative: db + cache
    expect(res.body.checks).toEqual({ db: "ok", cache: "ok" });
  });

  it("returns 503 and degraded when a check returns false", async () => {
    registerHealthCheck("queue", async () => false);

    const res = await request(app).get("/health");
    expect(res.status).toBe(503);
    expect(res.body.status).toBe("degraded");
    // cumulative: db ok, cache ok, queue fail
    expect(res.body.checks.db).toBe("ok");
    expect(res.body.checks.cache).toBe("ok");
    expect(res.body.checks.queue).toBe("fail");
  });

  it("marks a throwing check as fail and returns 503", async () => {
    registerHealthCheck("external", async () => {
      throw new Error("connection refused");
    });

    const res = await request(app).get("/health");
    expect(res.status).toBe(503);
    expect(res.body.status).toBe("degraded");
    expect(res.body.checks.external).toBe("fail");
  });

  it("still reports passing checks alongside failing ones", async () => {
    const res = await request(app).get("/health");
    // cumulative: db ok, cache ok, queue fail, external fail
    expect(res.body.checks.db).toBe("ok");
    expect(res.body.checks.cache).toBe("ok");
    expect(res.body.checks.queue).toBe("fail");
    expect(res.body.checks.external).toBe("fail");
  });

  it("always includes uptime even when degraded", async () => {
    const res = await request(app).get("/health");
    expect(res.body.uptime).toBeTypeOf("number");
    expect(res.body.uptime).toBeGreaterThan(0);
  });
});
