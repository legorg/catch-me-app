// Sets the API player NAME ready (PUT /api/me/ready). Runners would also need a recent
// position at the route's start; hunters only need a hunter team.
const api = typeof API_URL !== 'undefined' ? API_URL : 'http://127.0.0.1:8080';

const response = http.put(api + '/api/me/ready', {
  headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + output.players[NAME] },
  body: JSON.stringify({ ready: true }),
});
if (!response.ok) {
  throw new Error('ready for ' + NAME + ' failed: ' + response.status + ' ' + response.body);
}
