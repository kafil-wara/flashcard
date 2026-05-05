import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/session", () => ({
  getSessionUser: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  db: {
    card: {
      findUnique: vi.fn(),
    },
    cardAttempt: {
      create: vi.fn(),
    },
  },
}));

import { POST } from "@/app/api/answer/route";
import { getSessionUser } from "@/lib/session";
import { db } from "@/lib/db";

describe("POST /api/answer", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 when unauthorized", async () => {
    vi.mocked(getSessionUser).mockResolvedValue(null);
    const body = JSON.stringify({ cardId: "card-1", answer: "Hallo" });
    const request = new Request("http://localhost/api/answer", {
      method: "POST",
      body,
      headers: {
        "content-type": "application/json",
        "content-length": String(body.length),
      },
    });

    const response = await POST(request);
    const payload = await response.json();

    expect(response.status).toBe(401);
    expect(payload.error.code).toBe("unauthorized");
  });

  it("rejects invalid payloads", async () => {
    vi.mocked(getSessionUser).mockResolvedValue({
      id: "user-1",
      email: "user@example.com",
      name: null,
    });

    const body = JSON.stringify({});
    const request = new Request("http://localhost/api/answer", {
      method: "POST",
      body,
      headers: {
        "content-type": "application/json",
        "content-length": String(body.length),
      },
    });

    const response = await POST(request);
    const payload = await response.json();

    expect(response.status).toBe(400);
    expect(payload.error.code).toBe("invalid_request");
  });

  it("returns correct results", async () => {
    vi.mocked(getSessionUser).mockResolvedValue({
      id: "user-2",
      email: "user@example.com",
      name: null,
    });

    vi.mocked(db.card.findUnique).mockResolvedValue({
      id: "card-1",
      answer: "Hallo",
      answers: [],
    });

    const body = JSON.stringify({
      cardId: "card-1",
      answer: "Hallo",
      attemptNumber: 1,
      allowedTries: 2,
    });

    const request = new Request("http://localhost/api/answer", {
      method: "POST",
      body,
      headers: {
        "content-type": "application/json",
        "content-length": String(body.length),
      },
    });

    const response = await POST(request);
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload.result).toBe("correct");
  });
});
