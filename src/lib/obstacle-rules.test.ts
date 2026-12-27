import { describe, expect, it } from "vitest";
import {
  type Answer,
  countConfirmations,
  countRemovedVotes,
  isFaded,
  obstacleState,
  REMOVED_VOTES_NEEDED,
  temporaryExpiresAt,
} from "./obstacle-rules";

const start = new Date("2026-12-27T08:00:00Z");
const hoursLater = (hours: number) => new Date(start.getTime() + hours * 60 * 60 * 1000);
const answer = (userId: string | null, stillThere: boolean, hours: number): Answer => ({
  userId,
  stillThere,
  createdAt: hoursLater(hours),
});

describe("temporary obstacles", () => {
  const temporary = { status: "active" as const, isHidden: false, expiresAt: temporaryExpiresAt(start) };

  it("expire 24 hours after the last activity", () => {
    expect(temporary.expiresAt).toEqual(hoursLater(24));
    expect(obstacleState(temporary, hoursLater(23.9))).toBe("faded");
    expect(obstacleState(temporary, hoursLater(24))).toBe("expired");
  });

  it("fade after 6 hours", () => {
    expect(isFaded(temporary.expiresAt, hoursLater(5.9))).toBe(false);
    expect(isFaded(temporary.expiresAt, hoursLater(6))).toBe(true);
    expect(obstacleState(temporary, hoursLater(1))).toBe("active");
  });

  it("get a new 24 hours from the confirmation, not from the report", () => {
    const confirmed = { ...temporary, expiresAt: temporaryExpiresAt(hoursLater(10)) };
    expect(obstacleState(confirmed, hoursLater(12))).toBe("active");
    expect(obstacleState(confirmed, hoursLater(33))).toBe("faded");
    expect(obstacleState(confirmed, hoursLater(34))).toBe("expired");
  });
});

describe("obstacle state", () => {
  it("keeps permanent obstacles active", () => {
    expect(obstacleState({ status: "active", isHidden: false, expiresAt: null }, hoursLater(10_000))).toBe("active");
  });

  it("shows moderation before everything else", () => {
    expect(obstacleState({ status: "resolved", isHidden: true, expiresAt: null }, start)).toBe("hidden");
    expect(obstacleState({ status: "resolved", isHidden: false, expiresAt: null }, start)).toBe("resolved");
  });
});

describe("removed votes", () => {
  it("need three different users", () => {
    const votes = [answer("a", false, 1), answer("b", false, 2), answer("a", false, 26)];
    expect(countRemovedVotes(votes)).toBe(2);
    expect(countRemovedVotes([...votes, answer("c", false, 27)])).toBe(REMOVED_VOTES_NEEDED);
  });

  it("start again after a still-there answer", () => {
    const votes = [answer("a", false, 1), answer("b", false, 2), answer("c", true, 3), answer("d", false, 4)];
    expect(countRemovedVotes(votes)).toBe(1);
  });

  it("ignore deleted accounts, but keep their still-there answers", () => {
    expect(countRemovedVotes([answer(null, false, 1), answer("a", false, 2)])).toBe(1);
    expect(countRemovedVotes([answer("a", false, 1), answer(null, true, 2)])).toBe(0);
  });

  it("are zero without answers", () => {
    expect(countRemovedVotes([])).toBe(0);
  });
});

describe("confirmations", () => {
  it("count a user once and ignore removed answers", () => {
    const answers = [answer("a", true, 1), answer("a", true, 30), answer("b", true, 2), answer("c", false, 3)];
    expect(countConfirmations(answers)).toBe(2);
  });

  it("still count after the account is deleted", () => {
    expect(countConfirmations([answer(null, true, 1), answer("a", true, 2)])).toBe(2);
  });
});
