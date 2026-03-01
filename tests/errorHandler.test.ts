import { describe, it, expect, vi } from "vitest";
import { notFoundHandler, errorHandler } from "../src/middleware/errorHandler";
import type { Request, Response, NextFunction } from "express";

function mockRes() {
  const res = {
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
  } as unknown as Response;
  return res;
}

function mockReq() {
  return {} as Request;
}

// --------------- notFoundHandler ---------------

describe("notFoundHandler", () => {
  it("responds with 404 status", () => {
    const res = mockRes();
    notFoundHandler(mockReq(), res);
    expect(res.status).toHaveBeenCalledWith(404);
  });

  it("responds with JSON error body", () => {
    const res = mockRes();
    notFoundHandler(mockReq(), res);
    expect(res.json).toHaveBeenCalledWith({ error: "Not Found" });
  });
});

// --------------- errorHandler ---------------

describe("errorHandler", () => {
  const next = vi.fn() as unknown as NextFunction;

  it("uses err.status when provided", () => {
    const err = Object.assign(new Error("Bad Request"), { status: 400 });
    const res = mockRes();
    errorHandler(err, mockReq(), res, next);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: "Bad Request" });
  });

  it("uses err.statusCode when err.status is absent", () => {
    const err = Object.assign(new Error("Unauthorized"), { statusCode: 401 });
    const res = mockRes();
    errorHandler(err, mockReq(), res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ error: "Unauthorized" });
  });

  it("prefers err.status over err.statusCode", () => {
    const err = Object.assign(new Error("conflict"), { status: 409, statusCode: 500 });
    const res = mockRes();
    errorHandler(err, mockReq(), res, next);
    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith({ error: "conflict" });
  });

  it("defaults to 500 when neither status nor statusCode is set", () => {
    const err = new Error("something broke");
    const res = mockRes();
    errorHandler(err, mockReq(), res, next);
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ error: "Internal Server Error" });
  });

  it("hides the original error message for 5xx errors", () => {
    const err = Object.assign(new Error("secret db connection string"), {
      status: 502,
    });
    const res = mockRes();
    errorHandler(err, mockReq(), res, next);
    expect(res.json).toHaveBeenCalledWith({ error: "Internal Server Error" });
  });

  it("hides message for exactly status 500", () => {
    const err = Object.assign(new Error("internal detail"), { status: 500 });
    const res = mockRes();
    errorHandler(err, mockReq(), res, next);
    expect(res.json).toHaveBeenCalledWith({ error: "Internal Server Error" });
  });

  it("shows error message for 4xx errors", () => {
    const err = Object.assign(new Error("Validation failed"), { status: 422 });
    const res = mockRes();
    errorHandler(err, mockReq(), res, next);
    expect(res.json).toHaveBeenCalledWith({ error: "Validation failed" });
  });

  it("shows error message for 400", () => {
    const err = Object.assign(new Error("Missing field"), { status: 400 });
    const res = mockRes();
    errorHandler(err, mockReq(), res, next);
    expect(res.json).toHaveBeenCalledWith({ error: "Missing field" });
  });

  it("shows error message for 499 (boundary)", () => {
    const err = Object.assign(new Error("client closed"), { status: 499 });
    const res = mockRes();
    errorHandler(err, mockReq(), res, next);
    expect(res.json).toHaveBeenCalledWith({ error: "client closed" });
  });

  it("logs err.stack to console.error", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const err = new Error("test error");
    const res = mockRes();
    errorHandler(err, mockReq(), res, next);
    expect(spy).toHaveBeenCalledWith(err.stack);
    spy.mockRestore();
  });

  it("logs err.message when stack is undefined", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const err = new Error("no stack");
    err.stack = undefined;
    const res = mockRes();
    errorHandler(err, mockReq(), res, next);
    expect(spy).toHaveBeenCalledWith("no stack");
    spy.mockRestore();
  });
});
