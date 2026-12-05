package service

import (
	"context"
	"sync"
	"time"

	"catch-me/backend/game"
)

// testClocks are per-game offsets that run a game's time ahead of the server's,
// for end-to-end tests of reveals and other timed rules. Kept in memory: they
// are lost on restart, and real games, which never get one, are unaffected.
type testClocks struct {
	mu      sync.Mutex
	offsets map[game.SessionID]time.Duration
}

func (c *testClocks) offset(id game.SessionID) time.Duration {
	c.mu.Lock()
	defer c.mu.Unlock()
	return c.offsets[id]
}

func (c *testClocks) empty() bool {
	c.mu.Lock()
	defer c.mu.Unlock()
	return len(c.offsets) == 0
}

func (c *testClocks) advance(id game.SessionID, d time.Duration) {
	c.mu.Lock()
	defer c.mu.Unlock()
	if c.offsets == nil {
		c.offsets = make(map[game.SessionID]time.Duration)
	}
	c.offsets[id] += d
}

// AdvanceClock moves the time of the game of the player with this token
// forward by d. Development only: the server exposes it with -test-clock.
func (s *GameService) AdvanceClock(ctx context.Context, token game.PlayerToken, d time.Duration) (PlayerView, error) {
	view, err := s.State(ctx, token)
	if err != nil {
		return PlayerView{}, err
	}
	s.clocks.advance(view.Lobby.Game.SessionID, d)
	return s.State(ctx, token)
}

// nowFor returns the time of the game that find looks up. Without any test
// clock, as on every real server, it skips the lookup. A failed lookup falls
// back to the server's time; the update that follows reports the error.
func (s *GameService) nowFor(find func() (game.SessionID, error)) time.Time {
	now := s.now()
	if s.clocks.empty() {
		return now
	}
	id, err := find()
	if err != nil {
		return now
	}
	return now.Add(s.clocks.offset(id))
}

func (s *GameService) nowForToken(ctx context.Context, hash game.TokenHash) time.Time {
	return s.nowFor(func() (game.SessionID, error) { return s.repository.SessionIDByToken(ctx, hash) })
}

func (s *GameService) nowForJoinCode(ctx context.Context, code game.JoinCode) time.Time {
	return s.nowFor(func() (game.SessionID, error) { return s.repository.SessionIDByJoinCode(ctx, code) })
}
