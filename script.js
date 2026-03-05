import { getUserIDs, getListenEvents, getSong } from "./data.js";

/**
 * Groups items by a key and sums their weights, returning the key with the highest total.
 * Used for Q1-Q4: most listened song/artist by count or by listening time.
 * @param {Array} items - Array of items to process (e.g. listen events).
 * @param {Function} keyFn - Extracts the grouping key from each item (e.g. song_id, artist name).
 * @param {Function} weightFn - Returns the weight for each item (1 for count, duration_seconds for time).
 * @returns {*} The key with the highest accumulated weight, or null if items is empty.
 */
export function getMostFrequent(items, keyFn, weightFn) {
  const totals = new Map();
  for (const item of items) {
    const key = keyFn(item);
    totals.set(key, (totals.get(key) || 0) + weightFn(item));
  }
  let bestKey = null;
  let bestTotal = 0;
  for (const [key, total] of totals) {
    if (total > bestTotal) {
      bestKey = key;
      bestTotal = total;
    }
  }
  return bestKey;
}

/**
 * Filters listen events to only those on Friday nights (Friday 17:00 to Saturday 04:00).
 * Friday = day 5 with seconds_since_midnight >= 61200 (17h).
 * Saturday = day 6 with seconds_since_midnight < 14400 (4h).
 * @param {Array} events - Array of listen events with timestamp and seconds_since_midnight.
 * @returns {Array} Filtered events that fall within Friday night hours.
 */
export function filterFridayNight(events) {
  return events.filter((event) => {
    const day = new Date(event.timestamp).getDay();
    const seconds = event.seconds_since_midnight;
    return (day === 5 && seconds >= 61200) || (day === 6 && seconds < 14400);
  });
}

/**
 * Finds the longest consecutive streak of the same song in the events array.
 * Events must be sorted chronologically (as provided by getListenEvents).
 * @param {Array} events - Sorted array of listen events.
 * @returns {{ song_id: string, count: number } | null} The song with the longest streak, or null if empty.
 */
export function getLongestStreak(events) {
  if (events.length === 0) return null;
  let bestSong = events[0].song_id;
  let bestCount = 1;
  let currentSong = events[0].song_id;
  let currentCount = 1;
  for (let i = 1; i < events.length; i++) {
    if (events[i].song_id === currentSong) {
      currentCount++;
    } else {
      currentSong = events[i].song_id;
      currentCount = 1;
    }
    if (currentCount > bestCount) {
      bestSong = currentSong;
      bestCount = currentCount;
    }
  }
  return { song_id: bestSong, count: bestCount };
}

/**
 * Finds songs that were listened to on every single day the user had activity.
 * Groups events by date, collects each day's song set, then intersects all sets.
 * @param {Array} events - Array of listen events with timestamp and song_id.
 * @returns {string[]} Array of song_ids present on every day (may be empty).
 */
export function getEverydaySongs(events) {
  if (events.length === 0) return [];
  const songsByDate = new Map();
  for (const event of events) {
    const date = event.timestamp.slice(0, 10);
    if (!songsByDate.has(date)) songsByDate.set(date, new Set());
    songsByDate.get(date).add(event.song_id);
  }
  const dates = [...songsByDate.values()];
  const firstDay = dates[0];
  return [...firstDay].filter((songId) =>
    dates.every((daySongs) => daySongs.has(songId))
  );
}

/**
 * Returns the top N genres by number of listens.
 * If fewer than N genres exist, returns all of them.
 * @param {Array} events - Array of listen events.
 * @param {Function} getSongFn - Function to resolve a song_id into a song object.
 * @param {number} [n=3] - Maximum number of genres to return.
 * @returns {{ genre: string, count: number }[]} Top genres sorted by listen count descending.
 */
export function getTopGenres(events, getSongFn, n = 3) {
  const counts = new Map();
  for (const event of events) {
    const genre = getSongFn(event.song_id).genre;
    counts.set(genre, (counts.get(genre) || 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, Math.min(n, counts.size))
    .map(([genre, count]) => ({ genre, count }));
}

/** Formats a song_id as "Artist - Title" for display. */
function songLabel(songId) {
  const s = getSong(songId);
  return `${s.artist} - ${s.title}`;
}

/**
 * Renders all applicable questions and answers for a given user into the #results section.
 * Hides questions that don't apply (no Friday listens, no everyday songs).
 * Shows a "no data" message for users with 0 events.
 */
function renderUser(userId) {
  const results = document.getElementById("results");
  const events = getListenEvents(userId);

  if (events.length === 0) {
    results.innerHTML = "<p>This user didn't listen to any songs.</p>";
    return;
  }

  const sections = [];

  const topSongCount = getMostFrequent(events, (e) => e.song_id, () => 1);
  sections.push(`<h2>Most listened song (by plays)</h2><p>${songLabel(topSongCount)}</p>`);

  const topSongTime = getMostFrequent(events, (e) => e.song_id, (e) => getSong(e.song_id).duration_seconds);
  sections.push(`<h2>Most listened song (by time)</h2><p>${songLabel(topSongTime)}</p>`);

  const topArtistCount = getMostFrequent(events, (e) => getSong(e.song_id).artist, () => 1);
  sections.push(`<h2>Most listened artist (by plays)</h2><p>${topArtistCount}</p>`);

  const topArtistTime = getMostFrequent(events, (e) => getSong(e.song_id).artist, (e) => getSong(e.song_id).duration_seconds);
  sections.push(`<h2>Most listened artist (by time)</h2><p>${topArtistTime}</p>`);

  const fridayEvents = filterFridayNight(events);
  if (fridayEvents.length > 0) {
    const fridaySongCount = getMostFrequent(fridayEvents, (e) => e.song_id, () => 1);
    sections.push(`<h2>Friday night favourite (by plays)</h2><p>${songLabel(fridaySongCount)}</p>`);

    const fridaySongTime = getMostFrequent(fridayEvents, (e) => e.song_id, (e) => getSong(e.song_id).duration_seconds);
    sections.push(`<h2>Friday night favourite (by time)</h2><p>${songLabel(fridaySongTime)}</p>`);
  }

  const streak = getLongestStreak(events);
  sections.push(`<h2>Longest streak</h2><p>${songLabel(streak.song_id)} (${streak.count} times in a row)</p>`);

  const everyday = getEverydaySongs(events);
  if (everyday.length > 0) {
    const names = everyday.map(songLabel);
    sections.push(`<h2>Listened to every day</h2><ul>${names.map((n) => `<li>${n}</li>`).join("")}</ul>`);
  }

  const genres = getTopGenres(events, getSong);
  const genreLabel = genres.length === 1 ? "Top genre" : `Top ${genres.length} genres`;
  sections.push(`<h2>${genreLabel}</h2><ol>${genres.map((g) => `<li>${g.genre}</li>`).join("")}</ol>`);

  results.innerHTML = sections.join("");
}

if (typeof document === "undefined") {
  // Skip DOM setup when running in test environment
} else {

const select = document.getElementById("user-select");
for (const id of getUserIDs()) {
  const option = document.createElement("option");
  option.value = id;
  option.textContent = `User ${id}`;
  select.appendChild(option);
}

select.addEventListener("change", () => {
  const results = document.getElementById("results");
  if (!select.value) {
    results.innerHTML = "";
    return;
  }
  renderUser(select.value);
});

}
