import { getUserIDs, getListenEvents, getSong } from "./data.js";
import {
  getMostFrequent,
  filterFridayNight,
  getLongestStreak,
  getEverydaySongs,
  getTopGenres,
} from "./services.js";

function songLabel(songId) {
  const s = getSong(songId);
  return `${s.artist} - ${s.title}`;
}

function renderUser(userId) {
  const results = document.getElementById("results");
  const events = getListenEvents(userId);

  if (events.length === 0) {
    results.innerHTML = `<p class="no-data">This user didn't listen to any songs.</p>`;
    return;
  }

  const cards = [];

  const topSongCount = getMostFrequent(events, (e) => e.song_id, () => 1);
  cards.push(`<div class="card"><h2>Most listened song (by plays)</h2><p>${songLabel(topSongCount)}</p></div>`);

  const topSongTime = getMostFrequent(events, (e) => e.song_id, (e) => getSong(e.song_id).duration_seconds);
  cards.push(`<div class="card"><h2>Most listened song (by time)</h2><p>${songLabel(topSongTime)}</p></div>`);

  const topArtistCount = getMostFrequent(events, (e) => getSong(e.song_id).artist, () => 1);
  cards.push(`<div class="card"><h2>Most listened artist (by plays)</h2><p>${topArtistCount}</p></div>`);

  const topArtistTime = getMostFrequent(events, (e) => getSong(e.song_id).artist, (e) => getSong(e.song_id).duration_seconds);
  cards.push(`<div class="card"><h2>Most listened artist (by time)</h2><p>${topArtistTime}</p></div>`);

  const fridayEvents = filterFridayNight(events);
  if (fridayEvents.length > 0) {
    const fridaySongCount = getMostFrequent(fridayEvents, (e) => e.song_id, () => 1);
    cards.push(`<div class="card"><h2>Friday night favourite (by plays)</h2><p>${songLabel(fridaySongCount)}</p></div>`);

    const fridaySongTime = getMostFrequent(fridayEvents, (e) => e.song_id, (e) => getSong(e.song_id).duration_seconds);
    cards.push(`<div class="card"><h2>Friday night favourite (by time)</h2><p>${songLabel(fridaySongTime)}</p></div>`);
  }

  const streak = getLongestStreak(events);
  cards.push(`<div class="card"><h2>Longest streak</h2><p>${songLabel(streak.song_id)} (${streak.count} times in a row)</p></div>`);

  const everyday = getEverydaySongs(events);
  if (everyday.length > 0) {
    const names = everyday.map(songLabel);
    cards.push(`<div class="card"><h2>Listened to every day</h2><ul>${names.map((n) => `<li>${n}</li>`).join("")}</ul></div>`);
  }

  const genres = getTopGenres(events, getSong);
  const genreLabel = genres.length === 1 ? "Top genre" : `Top ${genres.length} genres`;
  cards.push(`<div class="card"><h2>${genreLabel}</h2><ol>${genres.map((g) => `<li>${g.genre}</li>`).join("")}</ol></div>`);

  results.innerHTML = cards.join("");
}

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
