package api

import (
	"net/http"
	"testing"
	"time"

	"catch-me/backend/controller"
	"catch-me/backend/service"
)

func TestTestClockMovesOnlyItsGame(t *testing.T) {
	games := service.NewGameService(testStore(t), centerLandmarks{}, true)
	handler := WithTestClock(NewHandler(controller.NewGameController(games)), controller.NewClockController(games))
	// A game in its countdown, as seen by its runner.
	countdown := func() string {
		created := decode[controller.CreateGameResponse](t, send(t, handler, "POST", "/api/games", "", `{"latitude":52.52,"longitude":13.405,"cellSizeMeters":2000,"gridSize":6,"rotationDegrees":0,"revealIntervalMinutes":30,"jokers":`+defaultJokersJSON+`}`), 201)
		runner := decode[controller.JoinGameResponse](t, send(t, handler, "POST", "/api/players", "", `{"code":"`+created.JoinCodes.Runner+`","name":"Ada"}`), 201)
		hunter := decode[controller.JoinGameResponse](t, send(t, handler, "POST", "/api/players", "", `{"code":"`+created.JoinCodes.Hunter+`","name":"Bob"}`), 201)
		decode[controller.GameStateResponse](t, send(t, handler, "PUT", "/api/me/ready", runner.PlayerToken, `{"ready":true}`), 200)
		decode[controller.GameStateResponse](t, send(t, handler, "PUT", "/api/me/hunter-team", hunter.PlayerToken, `{"name":"Wolves"}`), 200)
		decode[controller.GameStateResponse](t, send(t, handler, "PUT", "/api/me/ready", hunter.PlayerToken, `{"ready":true}`), 200)
		return runner.PlayerToken
	}
	advanced, other := countdown(), countdown()

	clock := decode[controller.ClockResponse](t, send(t, handler, "POST", "/api/test/clock", advanced, `{"seconds":15}`), 200)
	moved := decode[controller.GameStateResponse](t, send(t, handler, "GET", "/api/me/game", advanced, ""), 200).Base()
	still := decode[controller.GameStateResponse](t, send(t, handler, "GET", "/api/me/game", other, ""), 200).Base()
	if moved.Status != "running" || still.Status != "countdown" {
		t.Fatalf("statuses = %s and %s, want running and countdown", moved.Status, still.Status)
	}
	if ahead := moved.ServerTime.Sub(still.ServerTime); ahead < 14*time.Second || ahead > 16*time.Second {
		t.Fatalf("advanced game is %v ahead, want 15s", ahead)
	}
	if clock.Now.Sub(still.ServerTime) < 14*time.Second {
		t.Fatalf("clock response %v is not the advanced game's time", clock.Now)
	}

	for _, tc := range []struct {
		token, body string
		status      int
	}{
		{"", `{"seconds":15}`, http.StatusUnauthorized},
		{advanced, `{"seconds":0}`, http.StatusBadRequest},
		{advanced, `{"seconds":86401}`, http.StatusBadRequest},
	} {
		if got := send(t, handler, "POST", "/api/test/clock", tc.token, tc.body).Code; got != tc.status {
			t.Errorf("POST %s with token %t: status %d, want %d", tc.body, tc.token != "", got, tc.status)
		}
	}
	if got := send(t, NewHandler(controller.NewGameController(games)), "POST", "/api/test/clock", advanced, `{"seconds":15}`).Code; got != http.StatusNotFound {
		t.Fatalf("without the test clock: status %d, want 404", got)
	}
}
