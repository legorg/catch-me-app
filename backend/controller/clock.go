package controller

import (
	"net/http"
	"time"

	"catch-me/backend/game"
	"catch-me/backend/service"
)

const maxClockAdvance = 24 * time.Hour

// ClockController moves a game's time for end-to-end tests. Development only:
// it is mounted with the server's -test-clock flag.
type ClockController struct{ service *service.GameService }

func NewClockController(service *service.GameService) *ClockController {
	return &ClockController{service: service}
}

type AdvanceClockRequest struct {
	Seconds int `json:"seconds"`
}

type ClockResponse struct {
	Now time.Time `json:"now"`
}

// Advance moves the game of the authenticated player forward.
func (c *ClockController) Advance(w http.ResponseWriter, r *http.Request) {
	if !allowMethods(w, r, http.MethodPost) {
		return
	}
	token, ok := requirePlayerToken(w, r)
	if !ok {
		return
	}
	var body AdvanceClockRequest
	if !decodeJSON(w, r, &body, "expected a JSON object with seconds") {
		return
	}
	advance := time.Duration(body.Seconds) * time.Second
	if advance <= 0 || advance > maxClockAdvance {
		writeGameError(w, &game.ValidationError{Message: "seconds must be between 1 and 86400"}, "invalid clock advance")
		return
	}
	view, err := c.service.AdvanceClock(r.Context(), token, advance)
	if err != nil {
		writeGameError(w, err, "could not advance clock")
		return
	}
	WriteJSON(w, http.StatusOK, ClockResponse{Now: view.Now})
}
