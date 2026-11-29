package game

import (
	"errors"
	"testing"
	"time"
)

func sketchLine(t *testing.T, points int) SketchLine {
	t.Helper()
	coordinates := make([]Coordinates, points)
	for i := range coordinates {
		coordinates[i], _ = ParseCoordinates(52.52+float64(i)/1000, 13.405)
	}
	line, err := NewSketchLine(coordinates)
	if err != nil {
		t.Fatal(err)
	}
	return line
}

func TestNewSketchLine(t *testing.T) {
	var validation *ValidationError
	for _, n := range []int{0, 1, maxSketchPoints + 1} {
		if _, err := NewSketchLine(make([]Coordinates, n)); !errors.As(err, &validation) {
			t.Fatalf("%d points accepted: %v", n, err)
		}
	}
	if got := sketchLine(t, maxSketchPoints).Points(); len(got) != maxSketchPoints {
		t.Fatalf("points lost: %d", len(got))
	}
}

func TestSketchRules(t *testing.T) {
	l, _, bob, _, _, running := jokerLobby(t)
	line := sketchLine(t, 2)
	var rule *RuleError
	if err := l.AddSketch(bob.ID, line, running.Add(-time.Second)); !errors.As(err, &rule) {
		t.Fatalf("sketching before the game runs must be refused: %v", err)
	}
	if err := l.AddSketch(PlayerID{}, line, running); !errors.Is(err, ErrUnauthorized) {
		t.Fatalf("unknown player: %v", err)
	}
	for range maxSketchesPerTeam {
		if err := l.AddSketch(bob.ID, line, running); err != nil {
			t.Fatal(err)
		}
	}
	if err := l.AddSketch(bob.ID, line, running); !errors.As(err, &rule) {
		t.Fatalf("sketch limit not enforced: %v", err)
	}
}

func TestSketchesAreVisibleToTheirTeamOnly(t *testing.T) {
	l, runner, bob, dan, eve, running := jokerLobby(t)
	at := running.Add(time.Minute)
	if err := l.AddSketch(bob.ID, sketchLine(t, 3), at); err != nil {
		t.Fatal(err)
	}
	if err := l.AddSketch(eve.ID, sketchLine(t, 2), at); err != nil {
		t.Fatal(err)
	}
	got := l.SketchesFor(dan, at)
	if len(got) != 1 || len(got[0].Line.Points()) != 3 || !got[0].CreatedAt.Equal(at) || got[0].Team != bob.HunterTeam {
		t.Fatalf("a teammate must see the team's sketch: %+v", got)
	}
	if got := l.SketchesFor(eve, at); len(got) != 1 || len(got[0].Line.Points()) != 2 {
		t.Fatalf("another hunter team sees only its own sketches: %+v", got)
	}
	if got := l.SketchesFor(runner, at); len(got) != 0 {
		t.Fatalf("runners never see hunter sketches: %+v", got)
	}
	if got := l.SketchesFor(dan, running.Add(-time.Second)); len(got) != 0 {
		t.Fatalf("no sketches before the game runs: %+v", got)
	}

	// Any member clears all of the team's sketches, also those others drew.
	if err := l.ClearSketches(dan.ID, at); err != nil {
		t.Fatal(err)
	}
	if got := l.SketchesFor(bob, at); len(got) != 0 {
		t.Fatalf("team sketches not cleared: %+v", got)
	}
	if got := l.SketchesFor(eve, at); len(got) != 1 {
		t.Fatalf("clearing must not touch other hunter teams: %+v", got)
	}
}

func TestSketchTeamComparisonIgnoresCase(t *testing.T) {
	l, _, bob, dan, eve, running := jokerLobby(t)
	if err := l.AddSketch(bob.ID, sketchLine(t, 2), running); err != nil {
		t.Fatal(err)
	}
	if err := l.AddSketch(eve.ID, sketchLine(t, 2), running); err != nil {
		t.Fatal(err)
	}
	i := l.index(dan.ID)
	l.Players[i].HunterTeam, _ = ParseHunterTeamName("pAcK")
	if got := l.SketchesFor(l.Players[i], running); len(got) != 1 || got[0].Team != bob.HunterTeam {
		t.Fatalf("team spelling must not hide sketches: %+v", got)
	}
	if err := l.ClearSketches(dan.ID, running); err != nil {
		t.Fatal(err)
	}
	if len(l.Sketches) != 1 || l.Sketches[0].Team != eve.HunterTeam {
		t.Fatal("clearing must remove only the own team's sketches, ignoring case")
	}
}

func TestRunnersShareOneMap(t *testing.T) {
	l, ada, bob, _, _, running := jokerLobby(t)
	at := running.Add(time.Minute)
	cy := l.Players[1]
	if err := l.AddSketch(ada.ID, sketchLine(t, 3), at); err != nil {
		t.Fatal(err)
	}
	if err := l.AddSketch(bob.ID, sketchLine(t, 2), at); err != nil {
		t.Fatal(err)
	}
	got := l.SketchesFor(cy, at)
	if len(got) != 1 || got[0].Side != Runners || len(got[0].Line.Points()) != 3 {
		t.Fatalf("a fellow runner must see the runners' sketch: %+v", got)
	}
	if got := l.SketchesFor(bob, at); len(got) != 1 || got[0].Side != Hunters {
		t.Fatalf("hunters never see the runners' sketches: %+v", got)
	}

	// A runner who is out can no longer draw, but still sees the runners' map.
	i := l.index(cy.ID)
	if err := l.Players[i].Runner.end(RunnerCaught, at); err != nil {
		t.Fatal(err)
	}
	var rule *RuleError
	if err := l.AddSketch(cy.ID, sketchLine(t, 2), at); !errors.As(err, &rule) {
		t.Fatalf("a caught runner cannot sketch: %v", err)
	}
	if got := l.SketchesFor(l.Players[i], at); len(got) != 1 {
		t.Fatalf("a caught runner still sees the runners' map: %+v", got)
	}

	// Any active runner clears all of the runners' sketches, never a hunter team's.
	if err := l.ClearSketches(ada.ID, at); err != nil {
		t.Fatal(err)
	}
	if len(l.Sketches) != 1 || l.Sketches[0].Side != Hunters {
		t.Fatalf("clearing must remove only the runners' sketches: %+v", l.Sketches)
	}
}
