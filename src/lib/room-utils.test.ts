import { describe, expect, it } from "bun:test";
import { normalizeRoomSlug, roomFromSearch, estimateWaitingSeconds, displayWait, classifyRoomQueueRow } from "./room-utils";

describe("multi-room isolation and wait estimates", () => {
  it("normalizes room codes and reads invite links", () => {
    expect(normalizeRoomSlug(" @GameNight ")).toBe("gamenight");
    expect(normalizeRoomSlug("../sql")).toBeNull();
    expect(normalizeRoomSlug("")).toBeNull();
    expect(roomFromSearch("?room=filmes-noite")).toBe("filmes-noite");
    expect(roomFromSearch("?room=../no")).toBe("lobby");
  });
  it("estimates waiting with known and unknown durations", () => {
    const tracks = [
      { durationSeconds: 90, priority: false, position: 0 },
      { durationSeconds: null, priority: false, position: 1 },
      { durationSeconds: 40, priority: false, position: 2 },
    ];
    expect(estimateWaitingSeconds(tracks, 2)).toBe(270);
    expect(displayWait(270)).toBe("~5 min");
    expect(displayWait(0)).toBe("Próximo");
  });
  it("excludes other rooms, unapproved and rejected requests from playback", () => {
    const row = { room_slug: "gamenight", status: "queued", approval_status: "pending" };
    expect(classifyRoomQueueRow(row, "gamenight")).toBe("pending");
    expect(classifyRoomQueueRow({ ...row, approval_status: "approved" }, "gamenight")).toBe("queued");
    expect(classifyRoomQueueRow({ ...row, approval_status: "rejected" }, "gamenight")).toBe("ignore");
    expect(classifyRoomQueueRow({ ...row, approval_status: "approved" }, "other")).toBe("ignore");
    expect(classifyRoomQueueRow({ ...row, status: "playing", approval_status: "approved" }, "gamenight")).toBe("playing");
  });
});
