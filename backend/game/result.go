package game

import (
	"sort"
	"time"
)

// TrackMinInterval is the minimum time between two kept points of a result
// track; the reports in between are dropped to keep the result small.
const TrackMinInterval = 5 * time.Second

// MaxTrackPoints allows a week at the normal cadence, plus the first and last
// reports. Longer tracks are sampled more coarsely, without limiting game time.
const MaxTrackPoints = int(7*24*time.Hour/TrackMinInterval) + 2

// Result is the public summary of an ended game: playground, route,
// participants, outcomes, the coordinate-free timeline, every joker use with
// what it showed, and every runner's and hunter's real track. Once the game
// has ended, joker results are public, including what was hidden during play.
// It carries no credentials, reveals or sketches.
type Result struct {
	SessionID         SessionID
	StartsAt, EndedAt time.Time
	Playground        Playground
	// Route is public once the game has ended, including the stop hunters never saw.
	Route   Route
	Players []ResultPlayer
	// Events is the whole timeline, oldest first.
	Events []Event
	// Jokers are every team's and runner's joker uses, in stored order.
	Jokers []ResultJoker
}

// ResultJoker is a joker use with what only the result tells.
type ResultJoker struct {
	Use JokerUse
	// TriggeredBy is the runner whose report triggered a trap; zero for other
	// jokers, untriggered traps, or when the report is no longer stored.
	TriggeredBy PlayerID
	// RevealAt is the reveal a zoneOnly or fakePosition use acted on; zero for
	// other jokers or when there was no reveal of that runner before the end.
	RevealAt time.Time
	// Bearings are a compass use's stored bearings, each with the runner it
	// points at; nil for other jokers.
	Bearings []ResultBearing
}

// ResultBearing is one compass bearing. Runner is zero if no runner's report
// at the use matches it (e.g. their last report before the use was in the lobby).
type ResultBearing struct {
	Degrees int
	Runner  PlayerID
}

type ResultPlayer struct {
	ID         PlayerID
	Name       PlayerName
	Team       Team
	HunterTeam HunterTeamName
	Runner     RunnerState
	// Track holds the real reports from start to end, oldest first, thinned to
	// TrackMinInterval and capped at MaxTrackPoints. Runners and hunters always
	// have one (possibly empty); direct spectators have none (nil).
	Track []Position
}

// Result hides unfinished games just like unknown IDs. histories are each
// player's stored reports, oldest first; only those from start to end reach
// the result. Reveal jokers are matched against l.Reveals, which must hold
// every runner's stored reveals. Original team and runner outcome stay
// separate; no viewing role or winner is inferred.
func (l Lobby) Result(histories map[PlayerID][]Position) (Result, error) {
	if l.Game.EndedAt.IsZero() {
		return Result{}, ErrNotFound
	}
	result := Result{
		SessionID: l.Game.SessionID, StartsAt: l.Game.StartsAt, EndedAt: l.Game.EndedAt,
		Playground: l.Game.Playground, Route: l.Game.Route,
		Players: make([]ResultPlayer, 0, len(l.Players)),
		Events:  l.timeline(l.Game.EndedAt),
		Jokers:  l.resultJokers(histories),
	}
	for _, p := range l.Players {
		player := ResultPlayer{ID: p.ID, Name: p.Name, Team: p.Team, HunterTeam: p.HunterTeam, Runner: p.Runner}
		if p.Team == Runners || p.Team == Hunters {
			player.Track = track(histories[p.ID], l.Game.StartsAt, l.Game.EndedAt)
		}
		result.Players = append(result.Players, player)
	}
	return result, nil
}

// resultJokers adds to each stored use what the result may tell now that the
// game has ended, derived from the stored reports and reveals.
func (l Lobby) resultJokers(histories map[PlayerID][]Position) []ResultJoker {
	jokers := make([]ResultJoker, 0, len(l.Jokers))
	for _, use := range l.Jokers {
		joker := ResultJoker{Use: use}
		switch u := use.(type) {
		case TrapUse:
			joker.TriggeredBy = l.trapTrigger(u, histories)
		case CompassUse:
			joker.Bearings = l.compassRunners(u, histories)
		case revealJokerUse:
			joker.RevealAt = l.actedReveal(u)
		}
		jokers = append(jokers, joker)
	}
	return jokers
}

// trapTrigger is the runner (in join order) with a report at the trap's
// trigger time that triggers it.
func (l Lobby) trapTrigger(trap TrapUse, histories map[PlayerID][]Position) PlayerID {
	if trap.TriggeredAt.IsZero() {
		return PlayerID{}
	}
	for _, p := range l.Players {
		if p.Team != Runners {
			continue
		}
		history := histories[p.ID]
		for i := firstReportFrom(history, trap.TriggeredAt); i < len(history) && history[i].RecordedAt.Equal(trap.TriggeredAt); i++ {
			if trap.triggeredBy(history[i]) {
				return p.ID
			}
		}
	}
	return PlayerID{}
}

// compassRunners pairs each stored bearing with the runner it points at: a
// runner active at the use whose last report at or before it has that bearing
// from the origin. Equal bearings are paired in join order.
func (l Lobby) compassRunners(compass CompassUse, histories map[PlayerID][]Position) []ResultBearing {
	bearings := make([]ResultBearing, len(compass.Bearings))
	for i, degrees := range compass.Bearings {
		bearings[i].Degrees = degrees
	}
	for _, p := range l.Players {
		if p.Team != Runners || !p.Runner.ActiveAt(compass.At) {
			continue
		}
		history := histories[p.ID]
		last := firstReportFrom(history, compass.At.Add(time.Nanosecond)) - 1
		if last < 0 {
			continue
		}
		degrees := CompassBearings(compass.Origin, []JokerPosition{{PlayerID: p.ID, Position: history[last]}})[0]
		for i := range bearings {
			if bearings[i].Runner.IsZero() && bearings[i].Degrees == degrees {
				bearings[i].Runner = p.ID
				break
			}
		}
	}
	return bearings
}

// actedReveal is the runner's stored reveal at the first reveal time after
// the use, if there was one. The game has ended, so NextReveal no longer applies.
func (l Lobby) actedReveal(use revealJokerUse) time.Time {
	at := l.Game.revealAfter(use.UsedAt())
	for _, r := range l.Reveals[use.runner()] {
		if r.At.Equal(at) {
			return at
		}
	}
	return time.Time{}
}

// firstReportFrom is the index of the first report at or after at; history is oldest first.
func firstReportFrom(history []Position, at time.Time) int {
	return sort.Search(len(history), func(i int) bool { return !history[i].RecordedAt.Before(at) })
}

// track keeps the reports from start to end (inclusive) that are at least
// TrackMinInterval after the previously kept one, plus the last report, so a
// track always ends where the player was last seen. If the track exceeds
// MaxTrackPoints, sample evenly across its indices, preserving both endpoints.
func track(history []Position, start, end time.Time) []Position {
	kept := []Position{}
	var last Position
	for _, p := range history {
		if p.RecordedAt.Before(start) || p.RecordedAt.After(end) {
			continue
		}
		if len(kept) == 0 || p.RecordedAt.Sub(kept[len(kept)-1].RecordedAt) >= TrackMinInterval {
			kept = append(kept, p)
		}
		last = p
	}
	if !last.IsZero() && kept[len(kept)-1] != last {
		kept = append(kept, last)
	}
	if len(kept) > MaxTrackPoints {
		lastIndex := len(kept) - 1
		for i := range MaxTrackPoints {
			kept[i] = kept[int(int64(i)*int64(lastIndex)/int64(MaxTrackPoints-1))]
		}
		kept = kept[:MaxTrackPoints]
	}
	return kept
}

// Player finds a participant of the result, e.g. the runner of an event.
func (r Result) Player(id PlayerID) (ResultPlayer, bool) {
	for _, p := range r.Players {
		if p.ID == id {
			return p, true
		}
	}
	return ResultPlayer{}, false
}
