import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/session", () => ({
  getSessionUser: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  db: {
    card: {
      findUnique: vi.fn(),
    },
    userCard: {
      findUnique: vi.fn(),
      upsert: vi.fn(),
    },
    cardAttempt: {
      create: vi.fn(),
    },
    dailyActivity: {
      upsert: vi.fn(),
    },
  },
}));

import { POST } from "@/app/api/complete/route";
import { getSessionUser } from "@/lib/session";
import { db } from "@/lib/db";

describe("POST /api/complete", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 when unauthorized", async () => {
    vi.mocked(getSessionUser).mockResolvedValue(null);

    const body = JSON.stringify({
      cardId: "card-1",
      difficulty: 3,
      wasCorrect: true,
    });

    const request = new Request("http://localhost/api/complete", {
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

  it("accepts a completion payload", async () => {
    vi.mocked(getSessionUser).mockResolvedValue({
      id: "user-1",
      email: "user@example.com",
      name: null,
    });

    vi.mocked(db.userCard.findUnique).mockResolvedValue({
      intervalDays: 3,
      correctStreak: 1,
      wrongStreak: 0,
    });

    const body = JSON.stringify({
      cardId: "card-1",
      difficulty: 3,
      wasCorrect: true,
    });

    const request = new Request("http://localhost/api/complete", {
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
    expect(payload.ok).toBe(true);
  });

  it("records a skip", async () => {
    vi.mocked(getSessionUser).mockResolvedValue({
      id: "user-2",
      email: "user@example.com",
      name: null,
    });

    vi.mocked(db.card.findUnique).mockResolvedValue({
      answer: "Hallo",
    });

    const body = JSON.stringify({
      cardId: "card-1",
      skipped: true,
    });

    const request = new Request("http://localhost/api/complete", {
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
    expect(payload.correctAnswer).toBe("Hallo");
  });
});
