// Puts the API player NAME into the hunter team TEAM (PUT /api/me/hunter-team), creating it if needed.
const api = typeof API_URL !== 'undefined' ? API_URL : 'http://127.0.0.1:8080';

const response = http.put(api + '/api/me/hunter-team', {
  headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + output.players[NAME] },
  body: JSON.stringify({ name: TEAM }),
});
if (!response.ok) {
  throw new Error('hunter team for ' + NAME + ' failed: ' + response.status + ' ' + response.body);
}
