import { describe, it, expect } from "vitest";
import request from "supertest";
import { app } from "../src/index";

describe("GET /health", () => {
  it("returns 200 with status ok", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
    expect(res.body.uptime).toBeTypeOf("number");
  });
});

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
});

describe("GET /time", () => {
  it("returns 200 with an ISO timestamp", async () => {
    const res = await request(app).get("/time");
    expect(res.status).toBe(200);
    expect(res.body.time).toBeDefined();
    expect(() => new Date(res.body.time)).not.toThrow();
    expect(new Date(res.body.time).toISOString()).toBe(res.body.time);
  });
});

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
});

describe("error handler", () => {
  it("returns 400 for malformed JSON body", async () => {
    const res = await request(app)
      .post("/echo")
      .set("Content-Type", "application/json")
      .send("{bad json");
    expect(res.status).toBe(400);
  });
});
