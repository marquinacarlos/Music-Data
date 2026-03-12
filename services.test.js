import { describe, test, expect } from "@jest/globals";
import { getListenEvents, getSong } from "./data.js";
import {
  getMostFrequent,
  filterFridayNight,
  getLongestStreak,
  getEverydaySongs,
  getTopGenres,
} from "./services.js";

function songLabel(songId) {
  const song = getSong(songId);
  return `${song.artist} - ${song.title}`;
}

describe("getMostFrequent", () => {
  test("returns null for empty array", () => {
    expect(getMostFrequent([], (x) => x, () => 1)).toBeNull();
  });

  test("finds most frequent by count", () => {
    const items = ["a", "b", "a", "c", "a", "b"];
    expect(getMostFrequent(items, (x) => x, () => 1)).toBe("a");
  });

  test("finds most frequent by weight", () => {
    const items = [
      { key: "a", w: 1 },
      { key: "b", w: 10 },
    ];
    expect(getMostFrequent(items, (x) => x.key, (x) => x.w)).toBe("b");
  });
});

describe("Q1 - Most listened song by count", () => {
  test("User 1: The Swell Season - When Your Mind's Made Up", () => {
    const events = getListenEvents("1");
    const result = getMostFrequent(events, (e) => e.song_id, () => 1);
    expect(songLabel(result)).toBe("The Swell Season - When Your Mind's Made Up");
  });

  test("User 2: Frank Turner - I Still Believe", () => {
    const events = getListenEvents("2");
    const result = getMostFrequent(events, (e) => e.song_id, () => 1);
    expect(songLabel(result)).toBe("Frank Turner - I Still Believe");
  });

  test("User 3: Frank Turner - Be More Kind", () => {
    const events = getListenEvents("3");
    const result = getMostFrequent(events, (e) => e.song_id, () => 1);
    expect(songLabel(result)).toBe("Frank Turner - Be More Kind");
  });
});

describe("Q1 - Most listened song by time", () => {
  test("User 1: Faithless - Insomnia", () => {
    const events = getListenEvents("1");
    const result = getMostFrequent(events, (e) => e.song_id, (e) => getSong(e.song_id).duration_seconds);
    expect(songLabel(result)).toBe("Faithless - Insomnia");
  });

  test("User 3: Faithless - Insomnia", () => {
    const events = getListenEvents("3");
    const result = getMostFrequent(events, (e) => e.song_id, (e) => getSong(e.song_id).duration_seconds);
    expect(songLabel(result)).toBe("Faithless - Insomnia");
  });
});

describe("Q2 - Most listened artist", () => {
  test.each(["1", "2", "3"])("User %s: Frank Turner (by count)", (uid) => {
    const events = getListenEvents(uid);
    const result = getMostFrequent(events, (e) => getSong(e.song_id).artist, () => 1);
    expect(result).toBe("Frank Turner");
  });

  test.each(["1", "2", "3"])("User %s: Frank Turner (by time)", (uid) => {
    const events = getListenEvents(uid);
    const result = getMostFrequent(events, (e) => getSong(e.song_id).artist, (e) => getSong(e.song_id).duration_seconds);
    expect(result).toBe("Frank Turner");
  });
});

describe("Q3 - Friday night song", () => {
  test("User 1 count: The Swell Season - When Your Mind's Made Up", () => {
    const friday = filterFridayNight(getListenEvents("1"));
    const result = getMostFrequent(friday, (e) => e.song_id, () => 1);
    expect(songLabel(result)).toBe("The Swell Season - When Your Mind's Made Up");
  });

  test("User 2 count: Frank Turner - I Still Believe", () => {
    const friday = filterFridayNight(getListenEvents("2"));
    const result = getMostFrequent(friday, (e) => e.song_id, () => 1);
    expect(songLabel(result)).toBe("Frank Turner - I Still Believe");
  });

  test("User 2 time: Frank Turner - Photosynthesis", () => {
    const friday = filterFridayNight(getListenEvents("2"));
    const result = getMostFrequent(friday, (e) => e.song_id, (e) => getSong(e.song_id).duration_seconds);
    expect(songLabel(result)).toBe("Frank Turner - Photosynthesis");
  });

  test("User 3: no Friday night listens", () => {
    const friday = filterFridayNight(getListenEvents("3"));
    expect(friday).toHaveLength(0);
  });
});

describe("Q5 - Longest streak", () => {
  test("User 1: The King Blues - I Got Love (34)", () => {
    const result = getLongestStreak(getListenEvents("1"));
    expect(songLabel(result.song_id)).toBe("The King Blues - I Got Love");
    expect(result.count).toBe(34);
  });

  test("User 2: Frank Turner - I Still Believe (44)", () => {
    const result = getLongestStreak(getListenEvents("2"));
    expect(songLabel(result.song_id)).toBe("Frank Turner - I Still Believe");
    expect(result.count).toBe(44);
  });

  test("User 3: streak of 42", () => {
    const result = getLongestStreak(getListenEvents("3"));
    expect(result.count).toBe(42);
  });

  test("User 4: returns null (no events)", () => {
    expect(getLongestStreak(getListenEvents("4"))).toBeNull();
  });
});

describe("Q6 - Everyday songs", () => {
  test("User 1: When Your Mind's Made Up", () => {
    const result = getEverydaySongs(getListenEvents("1"));
    expect(result.map(songLabel)).toContain("The Swell Season - When Your Mind's Made Up");
  });

  test("User 2: Photosynthesis and Tonight We Fly", () => {
    const result = getEverydaySongs(getListenEvents("2")).map(songLabel);
    expect(result).toContain("Frank Turner - Photosynthesis");
    expect(result).toContain("The Divine Comedy - Tonight We Fly");
  });

  test("User 3: no everyday songs", () => {
    expect(getEverydaySongs(getListenEvents("3"))).toHaveLength(0);
  });

  test("User 4: no events, returns empty", () => {
    expect(getEverydaySongs(getListenEvents("4"))).toHaveLength(0);
  });
});

describe("Q7 - Top genres", () => {
  test("User 1: Pop, Folk, Punk", () => {
    const result = getTopGenres(getListenEvents("1"), getSong);
    expect(result.map((g) => g.genre)).toEqual(["Pop", "Folk", "Punk"]);
  });

  test("User 2: only Pop (1 genre)", () => {
    const result = getTopGenres(getListenEvents("2"), getSong);
    expect(result).toHaveLength(1);
    expect(result[0].genre).toBe("Pop");
  });

  test("User 3: Pop, Folk, House", () => {
    const result = getTopGenres(getListenEvents("3"), getSong);
    expect(result.map((g) => g.genre)).toEqual(["Pop", "Folk", "House"]);
  });
});
