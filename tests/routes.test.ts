import { describe, it, expect } from "vitest";
import request from "supertest";
import { app } from "../src/index";

// --------------- GET /health ---------------

describe("GET /health", () => {
  it("returns 200 with status ok", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
    expect(res.body.uptime).toBeTypeOf("number");
  });

  it("does not include checks key when no checks are registered", async () => {
    const res = await request(app).get("/health");
    expect(res.body.checks).toBeUndefined();
  });

  it("returns uptime as a positive number", async () => {
    const res = await request(app).get("/health");
    expect(res.body.uptime).toBeGreaterThan(0);
  });

  it("returns JSON content-type", async () => {
    const res = await request(app).get("/health");
    expect(res.headers["content-type"]).toMatch(/application\/json/);
  });
});

// --------------- POST /echo ---------------

describe("POST /echo", () => {
  it("echoes back the request body", async () => {
    const body = { message: "hello", nested: { a: 1 } };
    const res = await request(app).post("/echo").send(body);
    expect(res.status).toBe(200);
    expect(res.body).toEqual(body);
  });

  it("returns {} when no body is sent", async () => {
    const res = await request(app)
      .post("/echo")
      .set("Content-Type", "application/json")
      .send("");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({});
  });

  it("rejects payloads exceeding 10kb", async () => {
    const largeBody = { data: "x".repeat(20_000) };
    const res = await request(app).post("/echo").send(largeBody);
    expect(res.status).toBe(413);
  });

  it("echoes an array body", async () => {
    const body = [1, "two", { three: 3 }];
    const res = await request(app).post("/echo").send(body);
    expect(res.status).toBe(200);
    expect(res.body).toEqual(body);
  });

  it("echoes unicode content correctly", async () => {
    const body = { emoji: "🚀", chinese: "你好", arabic: "مرحبا" };
    const res = await request(app).post("/echo").send(body);
    expect(res.status).toBe(200);
    expect(res.body).toEqual(body);
  });

  it("echoes deeply nested objects", async () => {
    const body = { a: { b: { c: { d: { e: "deep" } } } } };
    const res = await request(app).post("/echo").send(body);
    expect(res.status).toBe(200);
    expect(res.body).toEqual(body);
  });

  it("echoes an empty object", async () => {
    const res = await request(app).post("/echo").send({});
    expect(res.status).toBe(200);
    expect(res.body).toEqual({});
  });

  it("echoes keys with special characters", async () => {
    const body = { "key with spaces": 1, "key.with.dots": 2, "key-with-dashes": 3 };
    const res = await request(app).post("/echo").send(body);
    expect(res.status).toBe(200);
    expect(res.body).toEqual(body);
  });

  it("echoes an empty array", async () => {
    const res = await request(app).post("/echo").send([]);
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it("echoes body with null field values", async () => {
    const body = { a: null, b: "ok" };
    const res = await request(app).post("/echo").send(body);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ a: null, b: "ok" });
  });

  it("returns JSON content-type", async () => {
    const res = await request(app).post("/echo").send({ a: 1 });
    expect(res.headers["content-type"]).toMatch(/application\/json/);
  });

  it("ignores query parameters", async () => {
    const body = { data: "test" };
    const res = await request(app).post("/echo?foo=bar").send(body);
    expect(res.status).toBe(200);
    expect(res.body).toEqual(body);
  });

  it("rejects a payload just over the 10kb limit", async () => {
    // 10kb = 10240 bytes; {"data":"..."} adds ~11 bytes of JSON framing
    // so 10_240 content chars + 11 framing = 10251 bytes > 10240 limit
    const largeBody = { data: "x".repeat(10_240) };
    const res = await request(app).post("/echo").send(largeBody);
    expect(res.status).toBe(413);
  });
});

// --------------- GET /time ---------------

describe("GET /time", () => {
  it("returns 200 with an ISO timestamp", async () => {
    const res = await request(app).get("/time");
    expect(res.status).toBe(200);
    expect(res.body.time).toBeDefined();
    expect(() => new Date(res.body.time)).not.toThrow();
    expect(new Date(res.body.time).toISOString()).toBe(res.body.time);
  });

  it("returns a timestamp close to now", async () => {
    const before = Date.now();
    const res = await request(app).get("/time");
    const after = Date.now();
    const time = new Date(res.body.time).getTime();
    expect(time).toBeGreaterThanOrEqual(before);
    expect(time).toBeLessThanOrEqual(after);
  });

  it("returns JSON content-type", async () => {
    const res = await request(app).get("/time");
    expect(res.headers["content-type"]).toMatch(/application\/json/);
  });

  it("ignores query parameters", async () => {
    const res = await request(app).get("/time?tz=UTC");
    expect(res.status).toBe(200);
    expect(res.body.time).toBeDefined();
  });

  it("response body has only the time key", async () => {
    const res = await request(app).get("/time");
    expect(Object.keys(res.body)).toEqual(["time"]);
  });
});

// --------------- 404 handling ---------------

describe("404 handling", () => {
  it("returns 404 JSON for unknown routes", async () => {
    const res = await request(app).get("/nonexistent");
    expect(res.status).toBe(404);
    expect(res.body.error).toBe("Not Found");
  });

  it("returns 404 for wrong method on existing route", async () => {
    const res = await request(app).get("/echo");
    expect(res.status).toBe(404);
  });

  it("returns 404 for PUT /echo", async () => {
    const res = await request(app).put("/echo").send({ a: 1 });
    expect(res.status).toBe(404);
  });

  it("returns 404 for DELETE /echo", async () => {
    const res = await request(app).delete("/echo");
    expect(res.status).toBe(404);
  });

  it("returns 404 for PATCH /echo", async () => {
    const res = await request(app).patch("/echo").send({ a: 1 });
    expect(res.status).toBe(404);
  });

  it("returns 404 for POST /health", async () => {
    const res = await request(app).post("/health").send({});
    expect(res.status).toBe(404);
  });

  it("returns 404 for POST /time", async () => {
    const res = await request(app).post("/time").send({});
    expect(res.status).toBe(404);
  });

  it("returns JSON content-type for 404 responses", async () => {
    const res = await request(app).get("/nonexistent");
    expect(res.headers["content-type"]).toMatch(/application\/json/);
  });

  it("returns 404 for nested unknown paths", async () => {
    const res = await request(app).get("/api/v1/missing");
    expect(res.status).toBe(404);
    expect(res.body.error).toBe("Not Found");
  });
});

// --------------- error handler (integration) ---------------

describe("error handler", () => {
  it("returns 400 for malformed JSON body", async () => {
    const res = await request(app)
      .post("/echo")
      .set("Content-Type", "application/json")
      .send("{bad json");
    expect(res.status).toBe(400);
  });

  it("returns a JSON error body for malformed JSON", async () => {
    const res = await request(app)
      .post("/echo")
      .set("Content-Type", "application/json")
      .send("{bad json");
    expect(res.body.error).toBeDefined();
    expect(typeof res.body.error).toBe("string");
  });

  it("returns 413 with JSON error for oversized payloads", async () => {
    const largeBody = { data: "x".repeat(20_000) };
    const res = await request(app).post("/echo").send(largeBody);
    expect(res.status).toBe(413);
    expect(res.headers["content-type"]).toMatch(/application\/json/);
  });
});

// --------------- security headers ---------------

describe("security headers", () => {
  it("sets x-content-type-options to nosniff", async () => {
    const res = await request(app).get("/health");
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
  });

  it("does not expose x-powered-by header", async () => {
    const res = await request(app).get("/health");
    expect(res.headers["x-powered-by"]).toBeUndefined();
  });

  it("sets content-security-policy header", async () => {
    const res = await request(app).get("/health");
    expect(res.headers["content-security-policy"]).toBeDefined();
  });

  it("sets x-dns-prefetch-control header", async () => {
    const res = await request(app).get("/health");
    expect(res.headers["x-dns-prefetch-control"]).toBeDefined();
  });
});
