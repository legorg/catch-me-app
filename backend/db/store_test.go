package db

import (
	"context"
	"errors"
	"path/filepath"
	"reflect"
	"slices"
	"strings"
	"testing"
	"time"

	"catch-me/backend/game"
)

var (
	now            = time.Date(2026, 11, 8, 12, 0, 0, 123456789, time.UTC)
	revealInterval = game.DefaultRevealInterval().Duration()
)

func fixture(t *testing.T, latitude float64, meters int, id string) game.Game {
	t.Helper()
	sessionID, err := game.ParseSessionID(id)
	if err != nil {
		t.Fatal(err)
	}
	center, err := game.ParseCoordinates(latitude, 13.405)
	if err != nil {
		t.Fatal(err)
	}
	size, err := game.ParseCellSize(meters)
	if err != nil {
		t.Fatal(err)
	}
	p, err := game.NewPlayground(center, size, game.DefaultGridSize())
	if err != nil {
		t.Fatal(err)
	}
	route := game.Route{
		Start: game.Landmark{Title: "Start", Coordinates: boundsCenter(p.CellBounds(p.SouthEdgeCells()[0]))},
		Stop:  game.Landmark{Title: "Stop", Coordinates: boundsCenter(p.CellBounds(p.NorthEdgeCells()[0]))},
	}
	return game.Game{SessionID: sessionID, CreatedAt: now, Playground: p, RevealInterval: game.DefaultRevealInterval(), JokerSettings: game.DefaultJokerSettings(), JoinCodes: game.NewJoinCodes(), Route: route}
}

// withSettings is g with another grid size and reveal interval.
func withSettings(t *testing.T, g game.Game, cells, minutes int) game.Game {
	t.Helper()
	gridSize, err1 := game.ParseGridSize(cells)
	interval, err2 := game.ParseRevealInterval(minutes)
	p, err3 := game.NewPlayground(g.Playground.Center(), g.Playground.CellSize(), gridSize)
	if err := errors.Join(err1, err2, err3); err != nil {
		t.Fatal(err)
	}
	g.Playground, g.RevealInterval = p, interval
	return g
}

// withRotation is g with its grid turned by degrees.
func withRotation(t *testing.T, g game.Game, degrees int) game.Game {
	t.Helper()
	rotation, err1 := game.ParseRotation(degrees)
	p, err2 := game.NewRotatedPlayground(g.Playground.Center(), g.Playground.CellSize(), g.Playground.GridSize(), rotation)
	if err := errors.Join(err1, err2); err != nil {
		t.Fatal(err)
	}
	g.Playground = p
	return g
}

func open(t *testing.T, path string) *Store {
	t.Helper()
	store, err := Open(context.Background(), path)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = store.Close() })
	return store
}

func create(t *testing.T, store *Store) game.Game {
	t.Helper()
	saved := fixture(t, 52.52, 2000, strings.Repeat("a", 32))
	if err := store.Create(context.Background(), saved); err != nil {
		t.Fatal(err)
	}
	return saved
}

func load(t *testing.T, store *Store, code game.JoinCode, at time.Time) game.Lobby {
	t.Helper()
	lobby, err := store.UpdateLobbyByJoinCode(context.Background(), code, at, nil)
	if err != nil {
		t.Fatal(err)
	}
	return lobby
}

// join adds a player; runners report a position at the start, and
// hunters join the hunter team "Pack".
func join(t *testing.T, store *Store, code game.JoinCode, name string, at time.Time) (game.Player, game.PlayerToken) {
	t.Helper()
	parsed, _ := game.ParsePlayerName(name)
	token := game.NewPlayerToken()
	var player game.Player
	_, err := store.UpdateLobbyByJoinCode(context.Background(), code, at, func(l *game.Lobby) error {
		var err error
		if player, err = l.Join(code, parsed, token, at); err != nil {
			return err
		}
		if player.Team == game.Hunters {
			player.HunterTeam, _ = game.ParseHunterTeamName("Pack")
			return l.SetHunterTeam(player.ID, player.HunterTeam, at)
		}
		player.Position, _ = game.NewPosition(l.Game.Route.Start.Coordinates, 5, at)
		return l.UpdatePosition(player.ID, player.Position, at, false)
	})
	if err != nil {
		t.Fatal(err)
	}
	return player, token
}

func move(t *testing.T, store *Store, token game.PlayerToken, position game.Position) {
	t.Helper()
	if _, err := store.UpdateLobbyByToken(context.Background(), token.Hash(), position.RecordedAt, func(l *game.Lobby) error {
		me, _ := l.PlayerByToken(token.Hash())
		return l.UpdatePosition(me.ID, position, position.RecordedAt, false)
	}); err != nil {
		t.Fatal(err)
	}
}

func count(t *testing.T, store *Store) int64 {
	t.Helper()
	var n int64
	if err := store.db.Model(&positionRow{}).Count(&n).Error; err != nil {
		t.Fatal(err)
	}
	return n
}

func TestStorePersistsAfterReopening(t *testing.T) {
	ctx := context.Background()
	path := filepath.Join(t.TempDir(), "games.sqlite")
	store, err := Open(ctx, path)
	if err != nil {
		t.Fatal(err)
	}
	fixtures := []game.Game{
		fixture(t, 52.52, 100, strings.Repeat("a", 32)),
		withSettings(t, fixture(t, 0, 5000, strings.Repeat("b", 32)), 12, 1),
		withSettings(t, fixture(t, 10, 2000, strings.Repeat("d", 32)), 3, 60),
		withRotation(t, fixture(t, 52.52, 2000, strings.Repeat("e", 32)), 37),
	}
	for _, saved := range fixtures {
		if err := store.Create(ctx, saved); err != nil {
			t.Fatal(err)
		}
	}
	_ = store.Close()
	reopened := open(t, path)
	for _, want := range fixtures {
		if got := load(t, reopened, want.JoinCodes.Hunter, now); !reflect.DeepEqual(got.Game, want) || len(got.Players) != 0 {
			t.Fatalf("game did not persist: %+v", got)
		}
	}
	duplicate := fixtures[0]
	duplicate.JoinCodes = game.NewJoinCodes()
	if err := reopened.Create(ctx, duplicate); err == nil {
		t.Fatal("duplicate ID accepted")
	}
	clash := fixture(t, 52.52, 2000, strings.Repeat("c", 32))
	clash.JoinCodes.Runner = fixtures[0].JoinCodes.Hunter
	if err := reopened.Create(ctx, clash); !errors.Is(err, game.ErrJoinCodeTaken) {
		t.Fatalf("code collision across columns not detected: %v", err)
	}
	if _, err := reopened.UpdateLobbyByJoinCode(ctx, game.NewJoinCode(), now, nil); !errors.Is(err, game.ErrNotFound) {
		t.Fatalf("not-found not translated: %v", err)
	}
}

func TestOpenRejectsMissingParent(t *testing.T) {
	if _, err := Open(context.Background(), filepath.Join(t.TempDir(), "missing", "games.sqlite")); err == nil {
		t.Fatal("database opened in missing directory")
	}
}

// Invalid stored data must be a server error, never a client validation error.
func TestInvalidStoredDataIsNotAValidationError(t *testing.T) {
	store := open(t, ":memory:")
	saved := create(t, store)
	_, token := join(t, store, saved.JoinCodes.Runner, "Ada", now)
	for _, corrupt := range []string{"UPDATE players SET position_latitude = 95", "UPDATE games SET cell_size_meters = 1550"} {
		if err := store.db.Exec(corrupt).Error; err != nil {
			t.Fatal(err)
		}
		_, err := store.UpdateLobbyByToken(context.Background(), token.Hash(), now, nil)
		var validation *game.ValidationError
		if err == nil || errors.As(err, &validation) {
			t.Fatalf("invalid stored data after %q: %v", corrupt, err)
		}
	}
}

func TestLobbyPersists(t *testing.T) {
	ctx := context.Background()
	path := filepath.Join(t.TempDir(), "lobby.sqlite")
	store := open(t, path)
	saved := create(t, store)
	runner, runnerToken := join(t, store, saved.JoinCodes.Runner, "Ada", now)
	hunter, hunterToken := join(t, store, saved.JoinCodes.Hunter, "Bob", now.Add(time.Second))
	for _, token := range []game.PlayerToken{runnerToken, hunterToken} {
		if _, err := store.UpdateLobbyByToken(ctx, token.Hash(), now, func(l *game.Lobby) error {
			me, _ := l.PlayerByToken(token.Hash())
			return l.SetReady(me.ID, true, now.Add(time.Second), false)
		}); err != nil {
			t.Fatal(err)
		}
	}
	_ = store.Close()

	store = open(t, path)
	lobby := load(t, store, saved.JoinCodes.Runner, now)
	runner.Ready, hunter.Ready = true, true
	if !lobby.Game.StartsAt.Equal(now.Add(time.Second+game.CountdownDuration)) || !reflect.DeepEqual(lobby.Players, []game.Player{runner, hunter}) {
		t.Fatalf("lobby not persisted: %+v", lobby)
	}
	if _, err := store.UpdateLobbyByToken(ctx, hunterToken.Hash(), now, func(l *game.Lobby) error { return l.Leave(hunter.ID, now) }); err != nil {
		t.Fatal(err)
	}
	if lobby := load(t, store, saved.JoinCodes.Runner, now); len(lobby.Players) != 1 || !lobby.Game.StartsAt.IsZero() {
		t.Fatalf("leave not persisted: %+v", lobby)
	}
	if _, err := store.UpdateLobbyByToken(ctx, hunterToken.Hash(), now, nil); !errors.Is(err, game.ErrNotFound) {
		t.Fatal("removed player's token still works")
	}
	next := saved.Route
	next.Start.Title = "Elsewhere"
	if _, err := store.UpdateLobbyByToken(ctx, runnerToken.Hash(), now, func(l *game.Lobby) error {
		_ = l.SetReady(runner.ID, false, now, false)
		return l.RegenerateRoute(runner.ID, next, now)
	}); err != nil {
		t.Fatal(err)
	}
	if got := load(t, store, saved.JoinCodes.Runner, now).Game; got.Route != next || got.RouteRegenerations != 1 {
		t.Fatalf("regenerated route not persisted: %+v", got)
	}
	failed := errors.New("rule failed")
	if _, err := store.UpdateLobbyByJoinCode(ctx, saved.JoinCodes.Runner, now, func(l *game.Lobby) error {
		l.Players = nil
		return failed
	}); !errors.Is(err, failed) {
		t.Fatal("change error lost")
	}
	if lobby := load(t, store, saved.JoinCodes.Runner, now); len(lobby.Players) != 1 {
		t.Fatal("failed change was saved")
	}
}

func TestCustomRoutePersisted(t *testing.T) {
	store := open(t, ":memory:")
	generated := create(t, store)
	custom := fixture(t, 52.52, 2000, strings.Repeat("b", 32))
	custom.Route.Start.Title, custom.Route.Stop.Title, custom.CustomRoute = "", "", true
	if err := store.Create(context.Background(), custom); err != nil {
		t.Fatal(err)
	}
	if got := load(t, store, custom.JoinCodes.Runner, now).Game; !got.CustomRoute || got.Route != custom.Route || got.RouteRegenerationsLeft() != 0 {
		t.Fatalf("custom route not persisted: %+v", got)
	}
	if got := load(t, store, generated.JoinCodes.Runner, now).Game; got.CustomRoute {
		t.Fatal("generated route loaded as custom")
	}
}

func TestPositionsAndReveals(t *testing.T) {
	store := open(t, ":memory:")
	saved := create(t, store)
	runner, token := join(t, store, saved.JoinCodes.Runner, "Ada", now)
	join(t, store, saved.JoinCodes.Hunter, "Bob", now.Add(time.Second))
	start := now.Add(time.Minute)
	if err := store.db.Model(&gameRow{ID: saved.SessionID.String()}).Update("starts_at", start).Error; err != nil {
		t.Fatal(err)
	}
	reveal := start.Add(revealInterval)
	first, _ := game.NewPosition(boundsCenter(saved.Playground.CellBounds(saved.Playground.SouthEdgeCells()[0])), 12.5, reveal.Add(-time.Second))
	second, _ := game.NewPosition(saved.Playground.Center(), 3, reveal)
	move(t, store, token, first)
	if before := load(t, store, saved.JoinCodes.Runner, reveal.Add(-time.Second)); before.Players[0].Position != first || len(before.Reveals) != 0 {
		t.Fatalf("no reveal before the first reveal time: %+v %+v", before.Players[0], before.Reveals)
	}
	move(t, store, token, second)
	// A reveal shows the last position strictly before the reveal time.
	lobby := load(t, store, saved.JoinCodes.Runner, reveal.Add(revealInterval/2))
	if got := lobby.Players[0]; got.Position != second {
		t.Fatalf("latest position wrong: %+v", got.Position)
	}
	if got := lobby.Reveals[runner.ID]; len(got) != 1 || got[0] != (game.Reveal{Position: first, At: reveal}) {
		t.Fatalf("reveal wrong: %+v", got)
	}
	if got := lobby.Players[1]; !got.Position.IsZero() || len(lobby.Reveals) != 1 {
		t.Fatalf("hunter without positions got one: %+v %+v", got, lobby.Reveals)
	}
	if got := load(t, store, saved.JoinCodes.Runner, reveal.Add(revealInterval)).Reveals[runner.ID]; len(got) != 2 || got[1].Position != second {
		t.Fatalf("second reveal missing: %+v", got)
	}

	if count(t, store) != 3 {
		t.Fatal("every reported position must be kept")
	}
}

func TestRevealsKeepEveryReveal(t *testing.T) {
	store := open(t, ":memory:")
	saved := create(t, store)
	// Joining reports a first position at `now`.
	runner, token := join(t, store, saved.JoinCodes.Runner, "Ada", now)
	join(t, store, saved.JoinCodes.Hunter, "Bob", now.Add(time.Second))
	start := now.Add(time.Minute)
	if err := store.db.Model(&gameRow{ID: saved.SessionID.String()}).Update("starts_at", start).Error; err != nil {
		t.Fatal(err)
	}
	reveal := func(n time.Duration) time.Time { return start.Add(n * revealInterval) }
	first, _ := game.NewPosition(boundsCenter(saved.Playground.CellBounds(saved.Playground.SouthEdgeCells()[0])), 4, reveal(1).Add(time.Second))
	second, _ := game.NewPosition(saved.Playground.Center(), 3, reveal(3).Add(-time.Second))
	move(t, store, token, first)
	move(t, store, token, second)

	lobby := load(t, store, saved.JoinCodes.Runner, reveal(3).Add(time.Second))
	// Reveal 1 shows the position from joining, reveal 2 the first report (nothing new before reveal 2), reveal 3 the second.
	all := lobby.Reveals[runner.ID]
	if len(all) != 3 || all[0].At != reveal(1) || all[0].Position.RecordedAt != now ||
		all[1].At != reveal(2) || all[1].Position != first || all[2].At != reveal(3) || all[2].Position != second {
		t.Fatalf("reveals wrong: %+v", all)
	}
	if len(lobby.Reveals) != 1 {
		t.Fatalf("only the runner has reveals: %+v", lobby.Reveals)
	}
	if again := load(t, store, saved.JoinCodes.Runner, reveal(3).Add(time.Minute)); len(again.Reveals[runner.ID]) != 3 {
		t.Fatalf("stored reveals are loaded once, not added again: %+v", again.Reveals[runner.ID])
	}
}

func TestUsedJokerIsStoredAndShowsPositionsAtTheTimeOfUse(t *testing.T) {
	ctx := context.Background()
	store := open(t, ":memory:")
	saved := create(t, store)
	runner, runnerToken := join(t, store, saved.JoinCodes.Runner, "Ada", now)
	hunter, hunterToken := join(t, store, saved.JoinCodes.Hunter, "Bob", now.Add(time.Second))
	start := now.Add(time.Minute)
	if err := store.db.Model(&gameRow{ID: saved.SessionID.String()}).Update("starts_at", start).Error; err != nil {
		t.Fatal(err)
	}
	before, _ := game.NewPosition(boundsCenter(saved.Playground.CellBounds(saved.Playground.SouthEdgeCells()[0])), 4, start.Add(10*time.Second))
	after, _ := game.NewPosition(saved.Playground.Center(), 3, start.Add(70*time.Second))
	move(t, store, runnerToken, before)
	usedAt := start.Add(60 * time.Second)
	use := func(at time.Time) error {
		_, err := store.UpdateLobbyByToken(ctx, hunterToken.Hash(), at, func(l *game.Lobby) error {
			return l.UseJoker(hunter.ID, game.ShowRunners{}, at)
		})
		return err
	}
	if err := use(usedAt); err != nil {
		t.Fatal(err)
	}
	move(t, store, runnerToken, after)

	lobby := load(t, store, saved.JoinCodes.Hunter, start.Add(100*time.Second))
	stored, ok := lobby.Jokers[0].(game.ShowRunnersUse)
	if len(lobby.Jokers) != 1 || !ok || !stored.At.Equal(usedAt) || stored.Team != hunter.HunterTeam {
		t.Fatalf("used joker not stored: %+v", lobby.Jokers)
	}
	got := stored.Positions
	if len(got) != 1 || got[0].PlayerID != runner.ID || got[0].Position != before {
		t.Fatalf("the joker must show where the runner was when it was used, not later: %+v", got)
	}
	var rule *game.RuleError
	if err := use(start.Add(90 * time.Second)); !errors.As(err, &rule) {
		t.Fatalf("a second use must be refused: %v", err)
	}
	if count := load(t, store, saved.JoinCodes.Hunter, start.Add(100*time.Second)); len(count.Jokers) != 1 {
		t.Fatal("a refused use was saved")
	}
}

func TestQueriedZoneIsStoredAndAnsweredAtTheTimeOfUse(t *testing.T) {
	ctx := context.Background()
	store := open(t, ":memory:")
	saved := create(t, store)
	_, runnerToken := join(t, store, saved.JoinCodes.Runner, "Ada", now)
	hunter, hunterToken := join(t, store, saved.JoinCodes.Hunter, "Bob", now.Add(time.Second))
	start := now.Add(time.Minute)
	if err := store.db.Model(&gameRow{ID: saved.SessionID.String()}).Update("starts_at", start).Error; err != nil {
		t.Fatal(err)
	}
	before, _ := game.NewPosition(boundsCenter(saved.Playground.CellBounds(saved.Playground.SouthEdgeCells()[0])), 4, start.Add(10*time.Second))
	after, _ := game.NewPosition(saved.Playground.Center(), 3, start.Add(70*time.Second))
	move(t, store, runnerToken, before)
	usedAt := start.Add(60 * time.Second)
	choice := game.QueryZone{Cell: saved.Playground.SouthEdgeCells()[0]}
	if _, err := store.UpdateLobbyByToken(ctx, hunterToken.Hash(), usedAt, func(l *game.Lobby) error {
		return l.UseJoker(hunter.ID, choice, usedAt)
	}); err != nil {
		t.Fatal(err)
	}
	move(t, store, runnerToken, after)

	lobby := load(t, store, saved.JoinCodes.Hunter, start.Add(100*time.Second))
	if len(lobby.Jokers) != 1 {
		t.Fatalf("used joker not stored: %+v", lobby.Jokers)
	}
	got := lobby.Jokers[0]
	if got != (game.QueryZoneUse{Team: hunter.HunterTeam, At: usedAt, Cell: saved.Playground.SouthEdgeCells()[0], Found: true}) {
		t.Fatalf("the query must answer yes for where the runner was when it was used, without positions: %+v", got)
	}
}

func TestZoneOnlyJokerIsStoredAndHidesTheNextReveal(t *testing.T) {
	ctx := context.Background()
	store := open(t, ":memory:")
	saved := create(t, store)
	runner, runnerToken := join(t, store, saved.JoinCodes.Runner, "Ada", now)
	hunter, _ := join(t, store, saved.JoinCodes.Hunter, "Bob", now.Add(time.Second))
	start := now.Add(time.Minute)
	if err := store.db.Model(&gameRow{ID: saved.SessionID.String()}).Update("starts_at", start).Error; err != nil {
		t.Fatal(err)
	}
	usedAt := start.Add(10 * time.Second)
	use := func(at time.Time) error {
		_, err := store.UpdateLobbyByToken(ctx, runnerToken.Hash(), at, func(l *game.Lobby) error {
			return l.UseJoker(runner.ID, game.ZoneOnly{}, at)
		})
		return err
	}
	if err := use(usedAt); err != nil {
		t.Fatal(err)
	}
	// The runner moves on after using it; the reveal shows the cell they are in then.
	c4, _ := game.ParseCell("C4")
	moved, _ := game.NewPosition(boundsCenter(saved.Playground.CellBounds(c4)), 4, start.Add(20*time.Second))
	move(t, store, runnerToken, moved)

	lobby := load(t, store, saved.JoinCodes.Hunter, start.Add(revealInterval+time.Second))
	if len(lobby.Jokers) != 1 || lobby.Jokers[0] != (game.ZoneOnlyUse{Runner: runner.ID, At: usedAt}) {
		t.Fatalf("used runner joker not stored: %+v", lobby.Jokers)
	}
	for _, v := range lobby.VisibleTo(hunter, start.Add(revealInterval+time.Second)) {
		if v.ID != runner.ID {
			continue
		}
		if len(v.Reveals) != 1 || v.Reveals[0] != (game.ZoneReveal{At: start.Add(revealInterval), Cell: c4}) {
			t.Fatalf("hunters must see only the cell at the reveal time: %+v", v.Reveals)
		}
	}
	var rule *game.RuleError
	if err := use(start.Add(40 * time.Second)); !errors.As(err, &rule) {
		t.Fatalf("a second use must be refused: %v", err)
	}
}

func TestFakePositionJokerIsStoredAndReplacesTheNextReveal(t *testing.T) {
	ctx := context.Background()
	store := open(t, ":memory:")
	saved := create(t, store)
	runner, runnerToken := join(t, store, saved.JoinCodes.Runner, "Ada", now)
	hunter, _ := join(t, store, saved.JoinCodes.Hunter, "Bob", now.Add(time.Second))
	start := now.Add(time.Minute)
	if err := store.db.Model(&gameRow{ID: saved.SessionID.String()}).Update("starts_at", start).Error; err != nil {
		t.Fatal(err)
	}
	c4, _ := game.ParseCell("C4")
	point := boundsCenter(saved.Playground.CellBounds(c4))
	usedAt := start.Add(10 * time.Second)
	if _, err := store.UpdateLobbyByToken(ctx, runnerToken.Hash(), usedAt, func(l *game.Lobby) error {
		return l.UseJoker(runner.ID, game.FakePosition{Point: point}, usedAt)
	}); err != nil {
		t.Fatal(err)
	}
	actual, _ := game.NewPosition(saved.Playground.Center(), 4, start.Add(20*time.Second))
	move(t, store, runnerToken, actual)

	at := start.Add(revealInterval + time.Second)
	lobby := load(t, store, saved.JoinCodes.Hunter, at)
	if len(lobby.Jokers) != 1 || lobby.Jokers[0] != (game.FakePositionUse{Runner: runner.ID, At: usedAt, Point: point}) {
		t.Fatalf("used fake position joker not stored: %+v", lobby.Jokers)
	}
	for _, v := range lobby.VisibleTo(hunter, at) {
		if v.ID != runner.ID {
			continue
		}
		shown, ok := v.Reveals[0].(game.PositionReveal)
		if len(v.Reveals) != 1 || !ok || shown.Position.Coordinates != point || shown.Position.RecordedAt != actual.RecordedAt {
			t.Fatalf("hunters must see the chosen point instead of the real position: %+v", v.Reveals)
		}
	}
}

func TestPersonalFakePositionsSurviveReopening(t *testing.T) {
	ctx := context.Background()
	path := filepath.Join(t.TempDir(), "personal-jokers.sqlite")
	store := open(t, path)
	saved := create(t, store)
	ada, adaToken := join(t, store, saved.JoinCodes.Runner, "Ada", now)
	cy, cyToken := join(t, store, saved.JoinCodes.Runner, "Cy", now.Add(time.Second))
	hunter, _ := join(t, store, saved.JoinCodes.Hunter, "Bob", now.Add(2*time.Second))
	start := now.Add(time.Minute)
	if err := store.db.Model(&gameRow{ID: saved.SessionID.String()}).Update("starts_at", start).Error; err != nil {
		t.Fatal(err)
	}
	adaPoint, cyPoint := saved.Route.Start.Coordinates, saved.Route.Stop.Coordinates
	usedAt := start.Add(time.Second)
	var rule *game.RuleError
	use := func(player game.Player, token game.PlayerToken, point game.Coordinates, at time.Time) error {
		_, err := store.UpdateLobbyByToken(ctx, token.Hash(), at, func(l *game.Lobby) error {
			return l.UseJoker(player.ID, game.FakePosition{Point: point}, at)
		})
		return err
	}
	if err := use(ada, adaToken, adaPoint, usedAt); err != nil {
		t.Fatal(err)
	}
	if err := store.Close(); err != nil {
		t.Fatal(err)
	}
	store = open(t, path)
	if err := use(ada, adaToken, adaPoint, start.Add(revealInterval)); !errors.As(err, &rule) {
		t.Fatalf("the personal use must stay spent for its runner after reopening: %v", err)
	}
	if err := use(cy, cyToken, cyPoint, usedAt); err != nil {
		t.Fatalf("another runner can use their joker while Ada's is pending: %v", err)
	}
	if err := store.Close(); err != nil {
		t.Fatal(err)
	}
	store = open(t, path)
	at := start.Add(revealInterval + time.Second)
	if err := use(cy, cyToken, cyPoint, at); !errors.As(err, &rule) {
		t.Fatalf("the personal use must stay spent after reopening: %v", err)
	}
	lobby := load(t, store, saved.JoinCodes.Hunter, at)
	if len(lobby.Jokers) != 2 {
		t.Fatalf("both uses must be preserved: %+v", lobby.Jokers)
	}
	for _, tc := range []struct {
		player game.Player
		point  game.Coordinates
	}{{ada, adaPoint}, {cy, cyPoint}} {
		use := lobby.JokersFor(tc.player, at)[1]
		if use.Available || len(use.Uses) != 1 || use.Uses[0] != (game.FakePositionUse{Runner: tc.player.ID, At: usedAt, Point: tc.point}) {
			t.Fatalf("each runner must get their own stored use: %+v", use)
		}
		for _, visible := range lobby.VisibleTo(hunter, at) {
			if visible.ID != tc.player.ID {
				continue
			}
			if len(visible.Reveals) != 1 {
				t.Fatalf("expected one reveal: %+v", visible.Reveals)
			}
			if reveal, ok := visible.Reveals[0].(game.PositionReveal); !ok || reveal.Position.Coordinates != tc.point {
				t.Fatalf("each runner's reveal must use their own fake point: %+v", visible.Reveals)
			}
		}
	}
}

func TestCompassIsStoredAndPointsToWhereTheRunnersWereAtTheUse(t *testing.T) {
	ctx := context.Background()
	store := open(t, ":memory:")
	saved := create(t, store)
	_, runnerToken := join(t, store, saved.JoinCodes.Runner, "Ada", now)
	hunter, hunterToken := join(t, store, saved.JoinCodes.Hunter, "Bob", now.Add(time.Second))
	start := now.Add(time.Minute)
	if err := store.db.Model(&gameRow{ID: saved.SessionID.String()}).Update("starts_at", start).Error; err != nil {
		t.Fatal(err)
	}
	center := saved.Playground.Center()
	at := func(latitude, longitude float64, recorded time.Time) game.Position {
		c, _ := game.ParseCoordinates(center.Latitude()+latitude, center.Longitude()+longitude)
		p, _ := game.NewPosition(c, 4, recorded)
		return p
	}
	move(t, store, hunterToken, at(0, 0, start.Add(5*time.Second)))
	move(t, store, runnerToken, at(0, 0.01, start.Add(10*time.Second))) // east of the hunter
	usedAt := start.Add(60 * time.Second)
	if _, err := store.UpdateLobbyByToken(ctx, hunterToken.Hash(), usedAt, func(l *game.Lobby) error {
		return l.UseJoker(hunter.ID, game.Compass{}, usedAt)
	}); err != nil {
		t.Fatal(err)
	}
	move(t, store, runnerToken, at(0.01, 0, start.Add(70*time.Second)))
	move(t, store, hunterToken, at(-0.01, 0, start.Add(70*time.Second)))

	lobby := load(t, store, saved.JoinCodes.Hunter, start.Add(100*time.Second))
	stored, ok := lobby.Jokers[0].(game.CompassUse)
	if len(lobby.Jokers) != 1 || !ok || stored.Team != hunter.HunterTeam || !stored.At.Equal(usedAt) || stored.Origin != at(0, 0, usedAt).Coordinates {
		t.Fatalf("used compass not stored with its origin: %+v", lobby.Jokers)
	}
	if len(stored.Bearings) != 1 || stored.Bearings[0] != 90 {
		t.Fatalf("the compass must point to where the runner was at the use, from where the hunter was: %+v", stored.Bearings)
	}
}

func TestTrapIsStoredAndTriggeredByTheFirstRunnerReportNearbyAfterActivation(t *testing.T) {
	ctx := context.Background()
	store := open(t, ":memory:")
	saved := create(t, store)
	_, runnerToken := join(t, store, saved.JoinCodes.Runner, "Ada", now)
	hunter, hunterToken := join(t, store, saved.JoinCodes.Hunter, "Bob", now.Add(time.Second))
	start := now.Add(time.Minute)
	if err := store.db.Model(&gameRow{ID: saved.SessionID.String()}).Update("starts_at", start).Error; err != nil {
		t.Fatal(err)
	}
	center := saved.Playground.Center()
	// One degree of latitude is about 111,195 m.
	near := func(northMeters float64, recorded time.Time) game.Position {
		c, _ := game.ParseCoordinates(center.Latitude()+northMeters/111195, center.Longitude())
		p, _ := game.NewPosition(c, 4, recorded)
		return p
	}
	usedAt := start.Add(time.Minute)
	activeAt := usedAt.Add(game.TrapActivationDelay)
	if _, err := store.UpdateLobbyByToken(ctx, hunterToken.Hash(), usedAt, func(l *game.Lobby) error {
		return l.UseJoker(hunter.ID, game.Trap{Point: center}, usedAt)
	}); err != nil {
		t.Fatal(err)
	}
	trap := func(at time.Time) game.TrapUse {
		t.Helper()
		lobby := load(t, store, saved.JoinCodes.Hunter, at)
		stored, ok := lobby.Jokers[0].(game.TrapUse)
		if len(lobby.Jokers) != 1 || !ok || stored.Team != hunter.HunterTeam || !stored.At.Equal(usedAt) || stored.Point != center {
			t.Fatalf("placed trap not stored with its point: %+v", lobby.Jokers)
		}
		return stored
	}
	move(t, store, runnerToken, near(0, activeAt.Add(-time.Second)))
	move(t, store, hunterToken, near(0, activeAt.Add(time.Second)))
	move(t, store, runnerToken, near(500, activeAt.Add(2*time.Second)))
	if got := trap(activeAt.Add(3 * time.Second)); !got.TriggeredAt.IsZero() {
		t.Fatalf("reports before activation, of hunters, or far away must not trigger: %+v", got)
	}
	move(t, store, runnerToken, near(80, activeAt.Add(4*time.Second)))
	move(t, store, runnerToken, near(0, activeAt.Add(5*time.Second)))
	if got := trap(activeAt.Add(6 * time.Second)); !got.TriggeredAt.Equal(activeAt.Add(4 * time.Second)) {
		t.Fatalf("the first runner report within 100 m after activation triggers: %+v", got)
	}
}

func TestShowHuntersJokerIsStoredAndShowsWhereTheHuntersWereAtTheUse(t *testing.T) {
	ctx := context.Background()
	store := open(t, ":memory:")
	saved := create(t, store)
	runner, runnerToken := join(t, store, saved.JoinCodes.Runner, "Ada", now)
	_, cyToken := join(t, store, saved.JoinCodes.Runner, "Cy", now)
	hunter, hunterToken := join(t, store, saved.JoinCodes.Hunter, "Bob", now.Add(time.Second))
	join(t, store, saved.JoinCodes.Hunter, "Dan", now.Add(time.Second))
	start := now.Add(time.Minute)
	if err := store.db.Model(&gameRow{ID: saved.SessionID.String()}).Update("starts_at", start).Error; err != nil {
		t.Fatal(err)
	}
	before, _ := game.NewPosition(saved.Playground.Center(), 4, start.Add(10*time.Second))
	after, _ := game.NewPosition(boundsCenter(saved.Playground.CellBounds(saved.Playground.SouthEdgeCells()[0])), 3, start.Add(70*time.Second))
	move(t, store, hunterToken, before)
	usedAt := start.Add(60 * time.Second)
	if _, err := store.UpdateLobbyByToken(ctx, runnerToken.Hash(), usedAt, func(l *game.Lobby) error {
		return l.UseJoker(runner.ID, game.ShowHunters{}, usedAt)
	}); err != nil {
		t.Fatal(err)
	}
	move(t, store, hunterToken, after)

	lobby := load(t, store, saved.JoinCodes.Runner, start.Add(100*time.Second))
	stored, ok := lobby.Jokers[0].(game.ShowHuntersUse)
	if len(lobby.Jokers) != 1 || !ok || stored.Runner != runner.ID || !stored.At.Equal(usedAt) {
		t.Fatalf("used joker not stored: %+v", lobby.Jokers)
	}
	// Dan never reported a position and is left out.
	if got := stored.Positions; len(got) != 1 || got[0].PlayerID != hunter.ID || got[0].Position != before {
		t.Fatalf("the joker must show where the hunters were when it was used, not later: %+v", got)
	}
	var rule *game.RuleError
	if _, err := store.UpdateLobbyByToken(ctx, cyToken.Hash(), start.Add(90*time.Second), func(l *game.Lobby) error {
		me, _ := l.PlayerByToken(cyToken.Hash())
		return l.UseJoker(me.ID, game.ShowHunters{}, start.Add(90*time.Second))
	}); !errors.As(err, &rule) {
		t.Fatalf("the runners share one use: %v", err)
	}
}

func TestSketchesPersistUntilCleared(t *testing.T) {
	ctx := context.Background()
	store := open(t, ":memory:")
	saved := create(t, store)
	ada, adaToken := join(t, store, saved.JoinCodes.Runner, "Ada", now)
	hunter, hunterToken := join(t, store, saved.JoinCodes.Hunter, "Bob", now.Add(time.Second))
	start := now.Add(time.Minute)
	if err := store.db.Model(&gameRow{ID: saved.SessionID.String()}).Update("starts_at", start).Error; err != nil {
		t.Fatal(err)
	}
	at := start.Add(time.Minute)
	first, _ := game.ParseCoordinates(52.52, 13.405)
	second, _ := game.ParseCoordinates(52.53, 13.415)
	line, _ := game.NewSketchLine([]game.Coordinates{first, second})
	update := func(change func(l *game.Lobby) error) error {
		_, err := store.UpdateLobbyByToken(ctx, hunterToken.Hash(), at, change)
		return err
	}
	for range 2 {
		if err := update(func(l *game.Lobby) error { return l.AddSketch(hunter.ID, line, at) }); err != nil {
			t.Fatal(err)
		}
	}
	sketches := load(t, store, saved.JoinCodes.Hunter, at).Sketches
	if len(sketches) != 2 || sketches[0].ID == sketches[1].ID || sketches[0].Side != game.Hunters || sketches[0].Team != hunter.HunterTeam ||
		!sketches[0].CreatedAt.Equal(at) || !reflect.DeepEqual(sketches[0].Line, line) {
		t.Fatalf("sketches not stored: %+v", sketches)
	}

	// The runners' sketches have no hunter team.
	if _, err := store.UpdateLobbyByToken(ctx, adaToken.Hash(), at, func(l *game.Lobby) error { return l.AddSketch(ada.ID, line, at) }); err != nil {
		t.Fatal(err)
	}
	sketches = load(t, store, saved.JoinCodes.Hunter, at).Sketches
	runners := slices.DeleteFunc(slices.Clone(sketches), func(s game.Sketch) bool { return s.Side != game.Runners })
	if len(sketches) != 3 || len(runners) != 1 || !runners[0].Team.IsZero() {
		t.Fatalf("runner sketch not stored: %+v", sketches)
	}

	if err := update(func(l *game.Lobby) error { return l.ClearSketches(hunter.ID, at) }); err != nil {
		t.Fatal(err)
	}
	if got := load(t, store, saved.JoinCodes.Hunter, at).Sketches; len(got) != 1 || got[0].Side != game.Runners {
		t.Fatalf("clearing the hunter team's sketches must keep only the runners': %+v", got)
	}
}

func TestLeavingDeletesPositions(t *testing.T) {
	ctx := context.Background()
	store := open(t, ":memory:")
	saved := create(t, store)
	ada, adaToken := join(t, store, saved.JoinCodes.Runner, "Ada", now)
	join(t, store, saved.JoinCodes.Runner, "Cy", now)
	if _, err := store.UpdateLobbyByToken(ctx, adaToken.Hash(), now, func(l *game.Lobby) error { return l.Leave(ada.ID, now) }); err != nil {
		t.Fatal(err)
	}
	if count(t, store) != 1 {
		t.Fatal("leaving must delete the player's positions")
	}
}

func TestDeleteGamesBefore(t *testing.T) {
	ctx := context.Background()
	store := open(t, ":memory:")
	rows := func(model any) int64 {
		t.Helper()
		var n int64
		if err := store.db.Model(model).Count(&n).Error; err != nil {
			t.Fatal(err)
		}
		return n
	}
	// Ended: retention counts from the end.
	ended := create(t, store)
	_, runnerToken := join(t, store, ended.JoinCodes.Runner, "Ada", now)
	hunter, hunterToken := join(t, store, ended.JoinCodes.Hunter, "Bob", now)
	start, end := now.Add(time.Minute), now.Add(time.Hour)
	if _, err := store.UpdateLobbyByToken(ctx, runnerToken.Hash(), start, func(l *game.Lobby) error {
		l.Game.StartsAt = start
		return nil
	}); err != nil {
		t.Fatal(err)
	}
	line, _ := game.NewSketchLine([]game.Coordinates{ended.Playground.Center(), ended.Route.Start.Coordinates})
	if _, err := store.UpdateLobbyByToken(ctx, hunterToken.Hash(), start, func(l *game.Lobby) error {
		if err := l.UseJoker(hunter.ID, game.ShowRunners{}, start); err != nil {
			return err
		}
		return l.AddSketch(hunter.ID, line, start)
	}); err != nil {
		t.Fatal(err)
	}
	if _, err := store.UpdateLobbyByToken(ctx, runnerToken.Hash(), end, func(l *game.Lobby) error {
		me, _ := l.PlayerByToken(runnerToken.Hash())
		return l.MarkCaught(me.ID, end)
	}); err != nil {
		t.Fatal(err)
	}
	// Never started: retention counts from the creation. Never ended: from the start.
	unstarted := fixture(t, 52.52, 2000, strings.Repeat("b", 32))
	unstarted.CreatedAt = end
	running := fixture(t, 52.52, 2000, strings.Repeat("c", 32))
	running.CreatedAt, running.StartsAt = now, end
	for _, g := range []game.Game{unstarted, running} {
		if err := store.Create(ctx, g); err != nil {
			t.Fatal(err)
		}
	}
	// An orphan left over from a schema without enforced foreign keys.
	if err := store.db.Exec("PRAGMA foreign_keys = OFF").Error; err != nil {
		t.Fatal(err)
	}
	orphan := positionRow{PlayerID: strings.Repeat("d", 32), Latitude: 52.52, Longitude: 13.405, RecordedAt: now}
	if err := store.db.Create(&orphan).Error; err != nil {
		t.Fatal(err)
	}
	if err := store.db.Exec("PRAGMA foreign_keys = ON").Error; err != nil {
		t.Fatal(err)
	}
	if err := store.DeleteGamesBefore(ctx, end); err != nil {
		t.Fatal(err)
	}
	// The orphan goes on the first pass; Ada's lobby report stays with her game.
	if rows(&gameRow{}) != 3 || rows(&playerRow{}) != 2 || rows(&runnerRow{}) != 1 || rows(&jokerRow{}) != 1 || rows(&sketchRow{}) != 1 || count(t, store) != 1 {
		t.Fatal("games deleted before their retention ended, or orphan kept")
	}
	if err := store.DeleteGamesBefore(ctx, end.Add(time.Nanosecond)); err != nil {
		t.Fatal(err)
	}
	if rows(&gameRow{}) != 0 || rows(&playerRow{}) != 0 || rows(&runnerRow{}) != 0 || rows(&jokerRow{}) != 0 || rows(&sketchRow{}) != 0 || count(t, store) != 0 {
		t.Fatal("expired games or their data kept")
	}
}

// boundsCenter is the middle of the bounds.
func boundsCenter(b game.Bounds) game.Coordinates {
	c, _ := game.ParseCoordinates((b.North+b.South)/2, (b.East+b.West)/2)
	return c
}

func TestSessionIDLookups(t *testing.T) {
	store := open(t, ":memory:")
	saved := create(t, store)
	_, token := join(t, store, saved.JoinCodes.Hunter, "Ada", saved.CreatedAt)
	ctx := context.Background()
	for name, lookup := range map[string]func() (game.SessionID, error){
		"spectator code": func() (game.SessionID, error) { return store.SessionIDByJoinCode(ctx, saved.JoinCodes.Spectator) },
		"token":          func() (game.SessionID, error) { return store.SessionIDByToken(ctx, token.Hash()) },
	} {
		if id, err := lookup(); err != nil || id != saved.SessionID {
			t.Errorf("by %s: %v, %v; want %v", name, id, err, saved.SessionID)
		}
	}
	unknownCode, _ := game.ParseJoinCode("000000")
	if _, err := store.SessionIDByJoinCode(ctx, unknownCode); !errors.Is(err, game.ErrNotFound) {
		t.Errorf("unknown code: %v, want ErrNotFound", err)
	}
	if _, err := store.SessionIDByToken(ctx, game.NewPlayerToken().Hash()); !errors.Is(err, game.ErrNotFound) {
		t.Errorf("unknown token: %v, want ErrNotFound", err)
	}
}
