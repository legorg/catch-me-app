package game

import (
	"slices"
	"time"
)

const (
	minSketchPoints = 2
	maxSketchPoints = 500
	// maxSketchesPerTeam limits how many sketches one hunter team, or the runners, keep.
	maxSketchesPerTeam = 200
)

type SketchID struct{ value string }

func newSketchID() SketchID { return SketchID{value: randomHex(16)} }

func ParseSketchID(id string) (SketchID, error) {
	if !idPattern.MatchString(id) {
		return SketchID{}, &ValidationError{Message: "sketch ID must contain 32 lowercase hexadecimal characters"}
	}
	return SketchID{value: id}, nil
}

func (id SketchID) String() string { return id.value }

// SketchLine is a freehand line of minSketchPoints to maxSketchPoints points.
type SketchLine struct{ points []Coordinates }

func NewSketchLine(points []Coordinates) (SketchLine, error) {
	if len(points) < minSketchPoints || len(points) > maxSketchPoints {
		return SketchLine{}, &ValidationError{Message: "a sketch must have 2 to 500 points"}
	}
	return SketchLine{points: slices.Clone(points)}, nil
}

func (s SketchLine) Points() []Coordinates { return slices.Clone(s.points) }

// Sketch is a line drawn on the map by a hunter team, or by the runners, who
// share one map as they share their jokers. It belongs to the team, not to the
// player who drew it.
type Sketch struct {
	ID SketchID
	// Side is Hunters for a hunter team's sketch, Runners for the runners'.
	Side Team
	// Team is the hunter team; zero for the runners' sketches.
	Team      HunterTeamName
	Line      SketchLine
	CreatedAt time.Time
}

// sketchGroup is whose map a sketch is on: a hunter team's, or the runners'.
type sketchGroup struct {
	side Team
	team HunterTeamName
}

func (g sketchGroup) owns(s Sketch) bool {
	return s.Side == g.side && (g.side == Runners || s.Team.sameAs(g.team))
}

// AddSketch adds a line to the player's hunter team, or to the runners' map,
// while the game is running.
func (l *Lobby) AddSketch(id PlayerID, line SketchLine, now time.Time) error {
	group, err := l.sketcher(id, now)
	if err != nil {
		return err
	}
	if len(l.groupSketches(group)) >= maxSketchesPerTeam {
		return &RuleError{Message: "your team has reached the sketch limit, clear the map first"}
	}
	l.Sketches = append(l.Sketches, Sketch{ID: newSketchID(), Side: group.side, Team: group.team, Line: line, CreatedAt: now})
	return nil
}

// ClearSketches removes all sketches of the player's hunter team, or all of
// the runners'. Any member may clear them, whoever drew them.
func (l *Lobby) ClearSketches(id PlayerID, now time.Time) error {
	group, err := l.sketcher(id, now)
	if err != nil {
		return err
	}
	l.Sketches = slices.DeleteFunc(slices.Clone(l.Sketches), group.owns)
	return nil
}

// SketchesFor lists the sketches of the viewer's hunter team, or for any
// runner (also one who is out) the runners', oldest first, while the game is
// running. Nobody sees another team's sketches.
func (l Lobby) SketchesFor(viewer Player, now time.Time) []Sketch {
	if l.Game.Status(now) != StatusRunning {
		return nil
	}
	switch {
	case viewer.Team == Runners:
		return l.groupSketches(sketchGroup{side: Runners})
	case viewer.Team == Hunters && !viewer.HunterTeam.IsZero():
		return l.groupSketches(sketchGroup{side: Hunters, team: viewer.HunterTeam})
	}
	return nil
}

// sketcher returns whose map the player draws on, if they may draw: a hunter
// in a hunter team, or an active runner, while running.
func (l Lobby) sketcher(id PlayerID, now time.Time) (sketchGroup, error) {
	me, ok := l.Player(id)
	switch {
	case !ok:
		return sketchGroup{}, ErrUnauthorized
	case l.Game.Status(now) != StatusRunning:
		return sketchGroup{}, &RuleError{Message: "sketches are only possible while the game is running"}
	case me.Team == Hunters && !me.HunterTeam.IsZero():
		return sketchGroup{side: Hunters, team: me.HunterTeam}, nil
	case me.Team == Runners && me.Runner.Status() == RunnerActive:
		return sketchGroup{side: Runners}, nil
	}
	return sketchGroup{}, &RuleError{Message: "only active runners and hunters in a hunter team can sketch"}
}

func (l Lobby) groupSketches(group sketchGroup) []Sketch {
	var sketches []Sketch
	for _, s := range l.Sketches {
		if group.owns(s) {
			sketches = append(sketches, s)
		}
	}
	return sketches
}
