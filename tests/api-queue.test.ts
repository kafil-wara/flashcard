import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/session", () => ({
  getSessionUser: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  db: {
    deck: {
      findFirst: vi.fn(),
    },
    userCard: {
      findFirst: vi.fn(),
    },
    card: {
      findFirst: vi.fn(),
    },
  },
}));

import { GET } from "@/app/api/queue/route";
import { getSessionUser } from "@/lib/session";
import { db } from "@/lib/db";

describe("GET /api/queue", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 when unauthorized", async () => {
    vi.mocked(getSessionUser).mockResolvedValue(null);
    const request = new Request("http://localhost/api/queue");
    const response = await GET(request);
    const payload = await response.json();

    expect(response.status).toBe(401);
    expect(payload.error.code).toBe("unauthorized");
  });

  it("returns a due card when available", async () => {
    vi.mocked(getSessionUser).mockResolvedValue({
      id: "user-1",
      email: "user@example.com",
      name: null,
    });

    vi.mocked(db.deck.findFirst).mockResolvedValue({
      id: "deck-1",
      name: "Learn",
      slug: "learn",
      sourceLanguage: "English",
      targetLanguage: "German",
    });

    vi.mocked(db.userCard.findFirst).mockResolvedValue({
      card: {
        id: "card-1",
        prompt: "Hello",
        deck: {
          id: "deck-1",
          name: "Learn",
          slug: "learn",
          sourceLanguage: "English",
          targetLanguage: "German",
        },
        type: {
          id: "type-1",
          name: "Translation",
          slug: "translation",
          color: "#2563eb",
        },
        category: {
          id: "cat-1",
          name: "Greetings",
          slug: "greetings",
        },
      },
    });

    const request = new Request(
      "http://localhost/api/queue?deck=learn&mode=all",
    );
    const response = await GET(request);
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload.isNew).toBe(false);
    expect(payload.card.id).toBe("card-1");
  });
});
