package controller

import (
	"strings"
	"testing"
	"time"

	"catch-me/backend/game"
)

func TestResultJokersShowEveryUseWithWhatWasHiddenDuringPlay(t *testing.T) {
	at := time.Date(2026, 11, 8, 12, 0, 0, 0, time.UTC)
	point, _ := game.ParseCoordinates(52.52, 13.405)
	cell, _ := game.ParseCell("C4")
	pack, _ := game.ParseHunterTeamName("Pack")
	ada, _ := game.ParsePlayerID(strings.Repeat("a", 32))
	bob, _ := game.ParsePlayerID(strings.Repeat("b", 32))
	adaName, _ := game.ParsePlayerName("Ada")
	bobName, _ := game.ParsePlayerName("Bob")
	report, _ := game.NewPosition(point, 5, at)
	triggered := at.Add(30 * time.Minute)
	result := game.Result{
		Players: []game.ResultPlayer{{ID: ada, Name: adaName, Team: game.Runners}, {ID: bob, Name: bobName, Team: game.Hunters, HunterTeam: pack}},
		Jokers: []game.ResultJoker{
			{Use: game.ShowRunnersUse{Team: pack, At: at, Positions: []game.JokerPosition{{PlayerID: ada, Position: report}}}},
			{Use: game.QueryZoneUse{Team: pack, At: at, Cell: cell}},
			{Use: game.CompassUse{Team: pack, At: at, Origin: point, Bearings: []int{0, 90}}, Bearings: []game.ResultBearing{{Degrees: 0, Runner: ada}, {Degrees: 90}}},
			{Use: game.TrapUse{Team: pack, At: at, Point: point, TriggeredAt: triggered}, TriggeredBy: ada},
			{Use: game.TrapUse{Team: pack, At: at, Point: point}},
			{Use: game.ZoneOnlyUse{Runner: ada, At: at}, RevealAt: triggered},
			{Use: game.FakePositionUse{Runner: ada, At: at, Point: point}},
			{Use: game.ShowHuntersUse{Runner: ada, At: at, Positions: []game.JokerPosition{{PlayerID: bob, Position: report}}}},
		},
	}
	response, err := gameResultResponse(result)
	if err != nil {
		t.Fatal(err)
	}
	a, b := strings.Repeat("a", 32), strings.Repeat("b", 32)
	ada0 := `{"playerId":"` + a + `","name":"Ada"}`
	position := `"latitude":52.52,"longitude":13.405,"accuracyMeters":5,"recordedAt":"2026-11-08T12:00:00Z"`
	coordinates := `{"latitude":52.52,"longitude":13.405}`
	hunter := `"usedAt":"2026-11-08T12:00:00Z","hunterTeam":"Pack"`
	runner := `"usedAt":"2026-11-08T12:00:00Z","usedBy":` + ada0
	// Absent optional fields are left out; "no" must be sent as false.
	want := `[` +
		`{"kind":"showRunners",` + hunter + `,"positions":[{"playerId":"` + a + `",` + position + `}]},` +
		`{"kind":"queryZone",` + hunter + `,"cell":"C4","found":false},` +
		`{"kind":"compass",` + hunter + `,"origin":` + coordinates + `,"bearings":[{"degrees":0,"playerId":"` + a + `"},{"degrees":90}]},` +
		`{"kind":"trap",` + hunter + `,"point":` + coordinates + `,"activeAt":"2026-11-08T12:20:00Z","triggeredAt":"2026-11-08T12:30:00Z","triggeredBy":` + ada0 + `},` +
		`{"kind":"trap",` + hunter + `,"point":` + coordinates + `,"activeAt":"2026-11-08T12:20:00Z"},` +
		`{"kind":"zoneOnly",` + runner + `,"revealAt":"2026-11-08T12:30:00Z"},` +
		`{"kind":"fakePosition",` + runner + `,"point":` + coordinates + `},` +
		`{"kind":"showHunters",` + runner + `,"positions":[{"playerId":"` + b + `",` + position + `}]}` +
		`]`
	if got := jsonOf(t, response.Jokers); got != want {
		t.Fatalf("result jokers:\n got %s\nwant %s", got, want)
	}
	empty, err := gameResultResponse(game.Result{})
	if err != nil || jsonOf(t, empty.Jokers) != "[]" {
		t.Fatalf("a game without jokers needs an empty list: %v", err)
	}
	result.Jokers = []game.ResultJoker{{Use: game.ZoneOnlyUse{Runner: game.NewPlayerID(), At: at}}}
	if _, err := gameResultResponse(result); err == nil {
		t.Fatal("a joker of an unknown runner must be a server error")
	}
}
