package controller

import (
	"fmt"
	"net/http"
	"time"

	"catch-me/backend/game"
)

type GameResultRequest struct {
	SessionID SessionID `path:"sessionId" minLength:"32" maxLength:"32" pattern:"^[a-f0-9]{32}$" example:"00112233445566778899aabbccddeeff"`
}

type GameResultResponse struct {
	SessionID SessionID `json:"sessionId" minLength:"32" maxLength:"32" example:"00112233445566778899aabbccddeeff"`
	StartsAt  time.Time `json:"startsAt" example:"2026-11-18T12:00:00Z"`
	EndedAt   time.Time `json:"endedAt" example:"2026-11-18T13:00:00Z"`
	// Whole seconds between start and end, rounded down.
	DurationSeconds int64      `json:"durationSeconds" minimum:"0" example:"3600"`
	Playground      Playground `json:"playground"`
	// The shared runner route, public once the game has ended.
	Route   GameRoute              `json:"route"`
	Players []ResultPlayerResponse `json:"players" maxItems:"30"`
	// The whole timeline, oldest first, with no coordinates, cells or joker results.
	Events []TimelineEventResponse `json:"events" maxItems:"407"`
	// Every joker use with what it showed, in order of use. At most 20 uses per
	// hunter team (4 kinds × 5) plus 5 shared showHunters and 10 personal uses
	// per runner; with 30 players, 29 hunter teams and one runner: 580 + 5 + 10.
	Jokers []ResultJokerResponse `json:"jokers" maxItems:"595"`
}

type ResultPlayerResponse struct {
	PlayerID   PlayerID              `json:"playerId" minLength:"32" maxLength:"32" example:"8899aabbccddeeff0011223344556677"`
	Name       string                `json:"name" minLength:"1" maxLength:"20" example:"Ada"`
	Team       Team                  `json:"team"`
	HunterTeam string                `json:"hunterTeam,omitempty" maxLength:"20" example:"Pack"`
	Runner     *RunnerResultResponse `json:"runner,omitempty"`
	// Real reports from start to end, oldest first, at least 5 seconds apart
	// (the last report is always included). Present, possibly empty, for
	// runners and hunters; absent for spectators. At most 120962 points;
	// longer tracks are sampled more coarsely, preserving first and last reports.
	Track *[]PositionResponse `json:"track,omitempty" maxItems:"120962"`
}

// RunnerOutcome is the terminal subset of RunnerStatus used in public results.
type RunnerOutcome game.RunnerStatus

func (RunnerOutcome) Enum() []any { return []any{game.RunnerCaught, game.RunnerFinished} }

type RunnerResultResponse struct {
	Status  RunnerOutcome `json:"status"`
	EndedAt time.Time     `json:"endedAt" example:"2026-11-18T12:30:00Z"`
}

// ResultJokerResponse is one joker use in the result: exactly one of
// ResultShowRunnersJokerResponse, ResultQueryZoneJokerResponse,
// ResultCompassJokerResponse, ResultTrapJokerResponse,
// ResultZoneOnlyJokerResponse, ResultFakePositionJokerResponse and
// ResultShowHuntersJokerResponse, told apart by kind. Unlike during play, it
// also tells what was hidden then: who triggered a trap, which runner each
// compass bearing points at, and which reveal a reveal joker acted on.
type ResultJokerResponse struct{ variant any }

// JSONSchemaOneOf documents the union in the OpenAPI spec.
func (ResultJokerResponse) JSONSchemaOneOf() []any {
	return []any{ResultShowRunnersJokerResponse{}, ResultQueryZoneJokerResponse{}, ResultCompassJokerResponse{}, ResultTrapJokerResponse{},
		ResultZoneOnlyJokerResponse{}, ResultFakePositionJokerResponse{}, ResultShowHuntersJokerResponse{}}
}

func (j ResultJokerResponse) MarshalJSON() ([]byte, error) { return marshalVariant(j.variant) }

// ResultHunterJokerBase is what every hunter team's joker use has.
type ResultHunterJokerBase struct {
	UsedAt     time.Time `json:"usedAt" example:"2026-11-08T12:07:00Z"`
	HunterTeam string    `json:"hunterTeam" minLength:"1" maxLength:"20" example:"Wolves"`
}

// ResultRunnerJokerBase is what every runner joker use has.
type ResultRunnerJokerBase struct {
	UsedAt time.Time      `json:"usedAt" example:"2026-11-08T12:07:00Z"`
	UsedBy TimelinePlayer `json:"usedBy"`
}

type ResultShowRunnersJokerResponse struct {
	Kind JokerKind `json:"kind" enum:"showRunners"`
	ResultHunterJokerBase
	// Each runner's position at usedAt.
	Positions []JokerPositionResponse `json:"positions" maxItems:"30"`
}

type ResultQueryZoneJokerResponse struct {
	Kind JokerKind `json:"kind" enum:"queryZone"`
	ResultHunterJokerBase
	// The queried cell and whether any runner was inside it at usedAt.
	Cell  Cell `json:"cell" pattern:"^[A-L]([1-9]|1[0-2])$" minLength:"2" maxLength:"3" example:"C4"`
	Found bool `json:"found" example:"true"`
}

type ResultCompassJokerResponse struct {
	Kind JokerKind `json:"kind" enum:"compass"`
	ResultHunterJokerBase
	// Where the hunter who used it stood.
	Origin Coordinates `json:"origin"`
	// The bearings the team saw, sorted, each with the runner it points at.
	Bearings []ResultBearingResponse `json:"bearings" maxItems:"30"`
}

type ResultBearingResponse struct {
	// Whole degrees clockwise from true north.
	Degrees int `json:"degrees" minimum:"0" maximum:"359" example:"42"`
	// The runner it points at; absent if their report at usedAt is no longer known.
	PlayerID *PlayerID `json:"playerId,omitempty" minLength:"32" maxLength:"32" example:"8899aabbccddeeff0011223344556677"`
}

type ResultTrapJokerResponse struct {
	Kind JokerKind `json:"kind" enum:"trap"`
	ResultHunterJokerBase
	// The trap's point; it triggers within 100 m.
	Point Coordinates `json:"point"`
	// When it became active, 20 minutes after usedAt.
	ActiveAt time.Time `json:"activeAt" example:"2026-11-08T12:27:00Z"`
	// The time of the runner's report that triggered it; absent if it never triggered.
	TriggeredAt *time.Time `json:"triggeredAt,omitempty" example:"2026-11-08T12:41:30Z"`
	// The runner who triggered it; absent if it never triggered or the report is gone.
	TriggeredBy *TimelinePlayer `json:"triggeredBy,omitempty"`
}

type ResultZoneOnlyJokerResponse struct {
	Kind JokerKind `json:"kind" enum:"zoneOnly"`
	ResultRunnerJokerBase
	// The reveal it acted on; absent if there was no reveal of this runner before the end.
	RevealAt *time.Time `json:"revealAt,omitempty" example:"2026-11-08T12:30:00Z"`
}

type ResultFakePositionJokerResponse struct {
	Kind JokerKind `json:"kind" enum:"fakePosition"`
	ResultRunnerJokerBase
	// The point hunters saw instead of the real position at revealAt.
	Point Coordinates `json:"point"`
	// The reveal it acted on; absent if there was no reveal of this runner before the end.
	RevealAt *time.Time `json:"revealAt,omitempty" example:"2026-11-08T12:30:00Z"`
}

type ResultShowHuntersJokerResponse struct {
	Kind JokerKind `json:"kind" enum:"showHunters"`
	ResultRunnerJokerBase
	// Each hunter's position at usedAt.
	Positions []JokerPositionResponse `json:"positions" maxItems:"30"`
}

func (c *GameController) Result(w http.ResponseWriter, r *http.Request) {
	if !allowMethods(w, r, http.MethodGet) {
		return
	}
	id, err := game.ParseSessionID(r.PathValue("sessionId"))
	if err != nil {
		writeGameError(w, err, "invalid game ID")
		return
	}
	result, err := c.service.Result(r.Context(), id)
	if err != nil {
		writeGameError(w, err, "could not load game result")
		return
	}
	response, err := gameResultResponse(result)
	if err != nil {
		writeGameError(w, err, "could not load game result")
		return
	}
	WriteJSON(w, http.StatusOK, response)
}

func gameResultResponse(result game.Result) (GameResultResponse, error) {
	name := func(id game.PlayerID) (game.PlayerName, bool) {
		p, ok := result.Player(id)
		return p.Name, ok
	}
	events, err := timelineEventResponses(result.Events, name)
	if err != nil {
		return GameResultResponse{}, err
	}
	jokers, err := resultJokerResponses(result.Jokers, name)
	if err != nil {
		return GameResultResponse{}, err
	}
	response := GameResultResponse{
		SessionID: SessionID(result.SessionID.String()), StartsAt: result.StartsAt, EndedAt: result.EndedAt,
		DurationSeconds: int64(result.EndedAt.Sub(result.StartsAt) / time.Second),
		Playground:      playgroundResponse(result.Playground),
		Route:           gameRouteResponse(result.Route),
		Players:         make([]ResultPlayerResponse, 0, len(result.Players)),
		Events:          events,
		Jokers:          jokers,
	}
	for _, p := range result.Players {
		player := ResultPlayerResponse{PlayerID: PlayerID(p.ID.String()), Name: p.Name.String(), Team: Team(p.Team), Track: trackResponse(p.Track)}
		if p.Team == game.Runners {
			player.Runner = &RunnerResultResponse{Status: RunnerOutcome(p.Runner.Status()), EndedAt: p.Runner.EndedAt()}
		} else if p.Team == game.Hunters {
			player.HunterTeam = p.HunterTeam.String()
		}
		response.Players = append(response.Players, player)
	}
	return response, nil
}

// trackResponse keeps an empty track as [] and a missing one (spectators) absent.
func trackResponse(track []game.Position) *[]PositionResponse {
	if track == nil {
		return nil
	}
	positions := make([]PositionResponse, 0, len(track))
	for _, p := range track {
		positions = append(positions, positionResponse(p))
	}
	return &positions
}

// resultJokerResponses maps every use; an unknown variant is a server error.
func resultJokerResponses(jokers []game.ResultJoker, name playerName) ([]ResultJokerResponse, error) {
	responses := make([]ResultJokerResponse, 0, len(jokers))
	for _, j := range jokers {
		joker, err := resultJokerResponse(j, name)
		if err != nil {
			return nil, err
		}
		responses = append(responses, ResultJokerResponse{joker})
	}
	return responses, nil
}

func resultJokerResponse(j game.ResultJoker, name playerName) (any, error) {
	hunterBase := func(team game.HunterTeamName) ResultHunterJokerBase {
		return ResultHunterJokerBase{UsedAt: j.Use.UsedAt(), HunterTeam: team.String()}
	}
	runnerBase := func(runner game.PlayerID) (ResultRunnerJokerBase, error) {
		usedBy, err := timelinePlayer(runner, name)
		return ResultRunnerJokerBase{UsedAt: j.Use.UsedAt(), UsedBy: usedBy}, err
	}
	revealAt := optionalTime(j.RevealAt)
	switch u := j.Use.(type) {
	case game.ShowRunnersUse:
		return ResultShowRunnersJokerResponse{Kind: JokerKind(u.Kind()), ResultHunterJokerBase: hunterBase(u.Team), Positions: jokerPositionResponses(u.Positions)}, nil
	case game.QueryZoneUse:
		return ResultQueryZoneJokerResponse{Kind: JokerKind(u.Kind()), ResultHunterJokerBase: hunterBase(u.Team), Cell: Cell(u.Cell.String()), Found: u.Found}, nil
	case game.CompassUse:
		bearings := make([]ResultBearingResponse, 0, len(j.Bearings))
		for _, b := range j.Bearings {
			bearing := ResultBearingResponse{Degrees: b.Degrees}
			if !b.Runner.IsZero() {
				id := PlayerID(b.Runner.String())
				bearing.PlayerID = &id
			}
			bearings = append(bearings, bearing)
		}
		return ResultCompassJokerResponse{Kind: JokerKind(u.Kind()), ResultHunterJokerBase: hunterBase(u.Team), Origin: coordinatesResponse(u.Origin), Bearings: bearings}, nil
	case game.TrapUse:
		trap := ResultTrapJokerResponse{Kind: JokerKind(u.Kind()), ResultHunterJokerBase: hunterBase(u.Team), Point: coordinatesResponse(u.Point),
			ActiveAt: u.ActiveAt(), TriggeredAt: optionalTime(u.TriggeredAt)}
		if !j.TriggeredBy.IsZero() {
			runner, err := timelinePlayer(j.TriggeredBy, name)
			if err != nil {
				return nil, err
			}
			trap.TriggeredBy = &runner
		}
		return trap, nil
	case game.ZoneOnlyUse:
		base, err := runnerBase(u.Runner)
		return ResultZoneOnlyJokerResponse{Kind: JokerKind(u.Kind()), ResultRunnerJokerBase: base, RevealAt: revealAt}, err
	case game.FakePositionUse:
		base, err := runnerBase(u.Runner)
		return ResultFakePositionJokerResponse{Kind: JokerKind(u.Kind()), ResultRunnerJokerBase: base, Point: coordinatesResponse(u.Point), RevealAt: revealAt}, err
	case game.ShowHuntersUse:
		base, err := runnerBase(u.Runner)
		return ResultShowHuntersJokerResponse{Kind: JokerKind(u.Kind()), ResultRunnerJokerBase: base, Positions: jokerPositionResponses(u.Positions)}, err
	}
	return nil, fmt.Errorf("unknown joker use %T", j.Use)
}

// optionalTime leaves a zero time absent.
func optionalTime(t time.Time) *time.Time {
	if t.IsZero() {
		return nil
	}
	return &t
}
