package game

import (
	"errors"
	"strings"
	"testing"
	"time"
)

var (
	start          = time.Date(2026, 11, 8, 12, 0, 0, 0, time.UTC)
	revealInterval = DefaultRevealInterval().Duration()
)

func newLobby() Lobby {
	center, _ := ParseCoordinates(52.52, 13.405)
	playground, _ := NewPlayground(center, DefaultCellSize(), DefaultGridSize())
	route := Route{Start: Landmark{Coordinates: boundsCenter(playground.CellBounds(Cell{column: 2, row: DefaultGridSize().Cells() - 1}))}, Stop: Landmark{Coordinates: boundsCenter(playground.CellBounds(Cell{column: 3}))}}
	return Lobby{Game: Game{SessionID: NewSessionID(), JoinCodes: NewJoinCodes(), Playground: playground, RevealInterval: DefaultRevealInterval(), JokerSettings: DefaultJokerSettings(), Route: route}}
}

// boundsCenter is the middle of the bounds.
func boundsCenter(b Bounds) Coordinates {
	return Coordinates{latitude: (b.North + b.South) / 2, longitude: (b.East + b.West) / 2}
}

// cellCenter is the center of a grid cell.
func cellCenter(p Playground, c Cell) Coordinates { return boundsCenter(p.CellBounds(c)) }

func joinCodeFor(codes JoinCodes, team Team) JoinCode {
	if team == Hunters {
		return codes.Hunter
	}
	return codes.Runner
}

// moveToStart reports a position at the start of the route.
func moveToStart(t *testing.T, l *Lobby, id PlayerID, now time.Time) {
	t.Helper()
	position, _ := NewPosition(l.Game.Route.Start.Coordinates, 5, now)
	if err := l.UpdatePosition(id, position, now, false); err != nil {
		t.Fatal(err)
	}
}

// join adds a player; runners immediately stand at the start, and
// hunters join the hunter team "Pack".
func join(t *testing.T, l *Lobby, team Team, name string, now time.Time) Player {
	t.Helper()
	parsed, err := ParsePlayerName(name)
	if err != nil {
		t.Fatal(err)
	}
	player, err := l.Join(joinCodeFor(l.Game.JoinCodes, team), parsed, NewPlayerToken(), now)
	if err != nil {
		t.Fatal(err)
	}
	moveToStart(t, l, player.ID, now)
	if team == Hunters {
		setHunterTeam(t, l, player.ID, "Pack", now)
	}
	player, _ = l.Player(player.ID)
	return player
}

func setHunterTeam(t *testing.T, l *Lobby, id PlayerID, name string, now time.Time) {
	t.Helper()
	parsed, err := ParseHunterTeamName(name)
	if err != nil {
		t.Fatal(err)
	}
	if err := l.SetHunterTeam(id, parsed, now); err != nil {
		t.Fatal(err)
	}
}

func TestRequirePlayer(t *testing.T) {
	first, second := Player{ID: NewPlayerID()}, Player{ID: NewPlayerID()}
	l := Lobby{Players: []Player{first, second}}
	player, err := l.requirePlayer(second.ID)
	if err != nil {
		t.Fatal(err)
	}
	if player != &l.Players[1] {
		t.Fatal("must return the stored player, not a copy")
	}
	player.Ready = true
	if !l.Players[1].Ready || l.Players[0] != first {
		t.Fatal("mutating the result must only update the requested player")
	}
	if player, err := l.requirePlayer(NewPlayerID()); player != nil || !errors.Is(err, ErrUnauthorized) {
		t.Fatalf("unknown player: got %v, %v", player, err)
	}
	var empty Lobby
	if player, err := empty.requirePlayer(first.ID); player != nil || !errors.Is(err, ErrUnauthorized) {
		t.Fatalf("empty lobby: got %v, %v", player, err)
	}
}

func TestPlayerActionsRejectUnknownPlayer(t *testing.T) {
	for _, tc := range []struct {
		name string
		act  func(*Lobby, PlayerID) error
	}{
		{"ready", func(l *Lobby, id PlayerID) error { return l.SetReady(id, true, start, true) }},
		{"hunter team", func(l *Lobby, id PlayerID) error {
			name, _ := ParseHunterTeamName("Pack")
			return l.SetHunterTeam(id, name, start)
		}},
		{"position", func(l *Lobby, id PlayerID) error { return l.UpdatePosition(id, Position{}, start, true) }},
		{"joker", func(l *Lobby, id PlayerID) error { return l.UseJoker(id, ShowRunners{}, start) }},
		{"finish", func(l *Lobby, id PlayerID) error { return l.Finish(id, start, true) }},
		{"caught", func(l *Lobby, id PlayerID) error { return l.MarkCaught(id, start) }},
	} {
		t.Run(tc.name, func(t *testing.T) {
			l := newLobby()
			if err := tc.act(&l, NewPlayerID()); !errors.Is(err, ErrUnauthorized) {
				t.Fatalf("unknown player must be unauthorized: %v", err)
			}
		})
	}
}

func TestCountdownStartsWhenAllReadyAndBothTeamsPresent(t *testing.T) {
	l := newLobby()
	runner := join(t, &l, Runners, "Ada", start)
	if err := l.SetReady(runner.ID, true, start, false); err != nil || l.Game.Status(start) != StatusLobby {
		t.Fatal("countdown must not start without hunters")
	}
	hunter := join(t, &l, Hunters, "Bob", start)
	if err := l.SetReady(hunter.ID, true, start.Add(time.Second), false); err != nil {
		t.Fatal(err)
	}
	if want := start.Add(time.Second + CountdownDuration); !l.Game.StartsAt.Equal(want) {
		t.Fatalf("starts at %v, want %v", l.Game.StartsAt, want)
	}
	if l.Game.Status(start.Add(2*time.Second)) != StatusCountdown || l.Game.Status(l.Game.StartsAt) != StatusRunning {
		t.Fatal("status not derived from start time")
	}
	// Repeating ready does not restart a running countdown.
	before := l.Game.StartsAt
	if err := l.SetReady(hunter.ID, true, start.Add(5*time.Second), false); err != nil || !l.Game.StartsAt.Equal(before) {
		t.Fatal("countdown restarted")
	}
}

func TestCountdownCancelledAndRestarted(t *testing.T) {
	for _, tc := range []struct {
		name   string
		cancel func(*Lobby, Player, time.Time) error
	}{
		{"unready", func(l *Lobby, p Player, now time.Time) error { return l.SetReady(p.ID, false, now, false) }},
		{"join", func(l *Lobby, _ Player, now time.Time) error {
			name, _ := ParsePlayerName("Late")
			_, err := l.Join(l.Game.JoinCodes.Runner, name, NewPlayerToken(), now)
			return err
		}},
	} {
		t.Run(tc.name, func(t *testing.T) {
			l := newLobby()
			runner := join(t, &l, Runners, "Ada", start)
			hunter := join(t, &l, Hunters, "Bob", start)
			_ = l.SetReady(runner.ID, true, start, false)
			_ = l.SetReady(hunter.ID, true, start, false)
			if err := tc.cancel(&l, hunter, start.Add(3*time.Second)); err != nil {
				t.Fatal(err)
			}
			if l.Game.Status(start.Add(3*time.Second)) != StatusLobby {
				t.Fatal("countdown not cancelled")
			}
		})
	}
	l := newLobby()
	runner := join(t, &l, Runners, "Ada", start)
	hunter := join(t, &l, Hunters, "Bob", start)
	late := join(t, &l, Hunters, "Cy", start)
	_ = l.SetReady(runner.ID, true, start, false)
	_ = l.SetReady(hunter.ID, true, start, false)
	if err := l.Leave(late.ID, start.Add(4*time.Second)); err != nil {
		t.Fatal(err)
	}
	if want := start.Add(4*time.Second + CountdownDuration); !l.Game.StartsAt.Equal(want) {
		t.Fatal("leaving the only unready player must start a fresh countdown")
	}
}

func TestActionsRejectedOnceRunning(t *testing.T) {
	l := newLobby()
	runner := join(t, &l, Runners, "Ada", start)
	hunter := join(t, &l, Hunters, "Bob", start)
	_ = l.SetReady(runner.ID, true, start, false)
	_ = l.SetReady(hunter.ID, true, start, false)
	running := start.Add(CountdownDuration)
	for _, err := range []error{l.SetReady(runner.ID, false, running, false), l.Leave(runner.ID, running)} {
		var rule *RuleError
		if !errors.As(err, &rule) {
			t.Fatalf("expected rule error, got %v", err)
		}
	}
}

func TestJoiningLate(t *testing.T) {
	l := newLobby()
	runner := join(t, &l, Runners, "Ada", start)
	hunter := join(t, &l, Hunters, "Bob", start)
	_ = l.SetReady(runner.ID, true, start, false)
	_ = l.SetReady(hunter.ID, true, start, false)
	scheduled := l.Game.StartsAt
	running := scheduled.Add(time.Minute)

	// Every code works while running, and the running game keeps its start.
	for _, code := range []JoinCode{l.Game.JoinCodes.Runner, l.Game.JoinCodes.Hunter, l.Game.JoinCodes.Spectator} {
		name, _ := ParsePlayerName("Late " + code.String())
		if _, err := l.Join(code, name, NewPlayerToken(), running); err != nil {
			t.Fatalf("late join refused: %v", err)
		}
		if !l.Game.StartsAt.Equal(scheduled) || l.Game.Status(running) != StatusRunning {
			t.Fatal("a late join must not touch the running game's start")
		}
	}
	lateRunner := l.Players[2]
	if !lateRunner.active() || lateRunner.Runner.Status() != RunnerActive {
		t.Fatalf("a late runner plays from now on: %+v", lateRunner)
	}

	// A late hunter chooses a hunter team once, an existing or a new one; then it stays.
	lateHunter := l.Players[3]
	pack, _ := ParseHunterTeamName("pack")
	if err := l.SetHunterTeam(lateHunter.ID, pack, running); err != nil {
		t.Fatalf("a late hunter must choose a team: %v", err)
	}
	if got, _ := l.Player(lateHunter.ID); got.HunterTeam != l.Players[1].HunterTeam {
		t.Fatalf("a late hunter joins the existing team's spelling: %+v", got)
	}
	wolves, _ := ParseHunterTeamName("Wolves")
	var rule *RuleError
	if err := l.SetHunterTeam(lateHunter.ID, wolves, running); !errors.As(err, &rule) {
		t.Fatalf("a hunter cannot change teams while running: %v", err)
	}
	if err := l.SetHunterTeam(hunter.ID, wolves, running); !errors.As(err, &rule) {
		t.Fatalf("a hunter from the start cannot change teams while running: %v", err)
	}

	// An ended game takes nobody.
	l.Game.EndedAt = running.Add(time.Minute)
	name, _ := ParsePlayerName("Too late")
	if _, err := l.Join(l.Game.JoinCodes.Runner, name, NewPlayerToken(), l.Game.EndedAt); !errors.As(err, &rule) {
		t.Fatalf("joined an ended game: %v", err)
	}
}

func TestJoinRules(t *testing.T) {
	l := newLobby()
	join(t, &l, Runners, "Ada", start)
	var rule *RuleError
	duplicate, _ := ParsePlayerName("ADA")
	if _, err := l.Join(l.Game.JoinCodes.Hunter, duplicate, NewPlayerToken(), start); !errors.As(err, &rule) {
		t.Fatal("duplicate name accepted")
	}
	unknown, _ := ParseJoinCode("000000")
	if _, err := l.Join(unknown, duplicate, NewPlayerToken(), start); !errors.Is(err, ErrNotFound) {
		t.Fatal("unknown code accepted")
	}
	for i := len(l.Players); i < maxPlayers; i++ {
		join(t, &l, Hunters, "P"+strings.Repeat("x", i%10)+string(rune('a'+i)), start)
	}
	extra, _ := ParsePlayerName("Extra")
	if _, err := l.Join(l.Game.JoinCodes.Runner, extra, NewPlayerToken(), start); !errors.As(err, &rule) {
		t.Fatal("full game accepted a player")
	}
}

func TestPlayerParsing(t *testing.T) {
	codes := NewJoinCodes()
	if codes.Runner == codes.Hunter {
		t.Fatal("codes must differ")
	}
	if code, err := ParseJoinCode(" " + codes.Runner.String() + " "); err != nil || code != codes.Runner {
		t.Fatal("join codes must be trimmed")
	}
	if code, err := ParseJoinCode("012345"); err != nil || code.String() != "012345" {
		t.Fatal("leading zeros must be kept")
	}
	if team, ok := codes.TeamFor(codes.Hunter); !ok || team != Hunters {
		t.Fatal("hunter code not recognized")
	}
	var validation *ValidationError
	for _, code := range []string{"", "12345", "1234567", "12345A", "K7M2QX", "123 45", "-12345", "１２３４５６"} {
		if _, err := ParseJoinCode(code); !errors.As(err, &validation) {
			t.Fatalf("invalid code accepted: %q", code)
		}
	}
	if name, err := ParsePlayerName("  Zoë  "); err != nil || name.String() != "Zoë" {
		t.Fatal("name not trimmed")
	}
	for _, name := range []string{"", "   ", strings.Repeat("a", 21), "a\nb", "\xff"} {
		if _, err := ParsePlayerName(name); !errors.As(err, &validation) {
			t.Fatalf("invalid name accepted: %q", name)
		}
	}
	if _, err := ParsePlayerName(strings.Repeat("ü", 20)); err != nil {
		t.Fatal("name length must count characters, not bytes")
	}
	token := NewPlayerToken()
	if parsed, err := ParsePlayerToken(token.String()); err != nil || parsed.Hash() != token.Hash() || token.Hash().String() == token.String() {
		t.Fatal("token round trip or hash failed")
	}
	if _, err := ParsePlayerToken("short"); !errors.Is(err, ErrUnauthorized) {
		t.Fatal("invalid token must be unauthorized")
	}
	if _, err := ParseTeam("gamemaster"); !errors.As(err, &validation) {
		t.Fatal("unknown team accepted")
	}
	for _, name := range []string{"", "  ", strings.Repeat("a", 21)} {
		if _, err := ParseHunterTeamName(name); !errors.As(err, &validation) {
			t.Fatalf("invalid team name accepted: %q", name)
		}
	}
}

func TestHunterTeams(t *testing.T) {
	l := newLobby()
	runner := join(t, &l, Runners, "Ada", start)
	name, _ := ParsePlayerName("Bob")
	bob, _ := l.Join(l.Game.JoinCodes.Hunter, name, NewPlayerToken(), start)
	var rule *RuleError
	if err := l.SetReady(bob.ID, true, start, true); !errors.As(err, &rule) {
		t.Fatal("hunter without a team got ready, even with the test override")
	}
	red, _ := ParseHunterTeamName("Red")
	if err := l.SetHunterTeam(runner.ID, red, start); !errors.As(err, &rule) {
		t.Fatal("runner joined a hunter team")
	}
	setHunterTeam(t, &l, bob.ID, "Red", start)
	cy := join(t, &l, Hunters, "Cy", start)
	setHunterTeam(t, &l, cy.ID, " rED ", start)
	if p, _ := l.Player(cy.ID); p.HunterTeam != red {
		t.Fatalf("existing team spelling not kept: %q", p.HunterTeam)
	}
	dan := join(t, &l, Hunters, "Dan", start)
	_ = l.SetReady(dan.ID, true, start, false)
	if err := l.SetHunterTeam(dan.ID, red, start); !errors.As(err, &rule) {
		t.Fatal("ready hunter changed team")
	}

	// Hunters of one team see each other already in the lobby; nobody else.
	for _, p := range []Player{bob, cy, dan} {
		_ = l.UpdatePosition(p.ID, position(t, l, "C3", start), start, false)
	}
	see := func(viewer, target PlayerID) bool {
		v, _ := l.Player(viewer)
		for _, other := range l.VisibleTo(v, start) {
			if other.ID == target {
				return !other.Position.IsZero()
			}
		}
		return false
	}
	if !see(bob.ID, cy.ID) || !see(cy.ID, bob.ID) || see(bob.ID, dan.ID) || see(dan.ID, cy.ID) || see(runner.ID, bob.ID) || see(bob.ID, runner.ID) {
		t.Fatal("hunter team visibility wrong")
	}

	for _, p := range []Player{runner, bob, cy, dan} {
		_ = l.SetReady(p.ID, true, start, false)
	}
	if err := l.SetHunterTeam(bob.ID, red, l.Game.StartsAt); !errors.As(err, &rule) {
		t.Fatal("team changed after the start")
	}
}
