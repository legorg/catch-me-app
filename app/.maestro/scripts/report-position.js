// Reports a position for the API player NAME (PUT /api/me/position) at LATITUDE/LONGITUDE.
const api = typeof API_URL !== 'undefined' ? API_URL : 'http://127.0.0.1:8080';

const response = http.put(api + '/api/me/position', {
  headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + output.players[NAME] },
  body: JSON.stringify({ latitude: Number(LATITUDE), longitude: Number(LONGITUDE), accuracyMeters: 5 }),
});
if (!response.ok) {
  throw new Error('position for ' + NAME + ' failed: ' + response.status + ' ' + response.body);
}
