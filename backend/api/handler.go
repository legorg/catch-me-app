// Package api registers endpoints and applies HTTP middleware.
package api

import (
	"log/slog"
	"net/http"
	"time"

	"catch-me/backend/controller"
	"catch-me/backend/service"
)

func NewHandler(games *controller.GameController) http.Handler {
	mux := http.NewServeMux()
	mount(mux, operations(games))
	mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		controller.WriteError(w, http.StatusNotFound, "not found")
	})

	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-store")
		w.Header().Set("X-Content-Type-Options", "nosniff")
		recorder := &statusRecorder{ResponseWriter: w, status: http.StatusOK}
		ctx, who := service.WithRequester(r.Context())
		start := time.Now()
		mux.ServeHTTP(recorder, r.WithContext(ctx))
		slog.Info("request", append([]any{"method", r.Method, "path", r.URL.Path, "status", recorder.status, "duration", time.Since(start), "remote", r.RemoteAddr}, *who...)...)
	})
}

// WithTestClock adds POST /api/test/clock in front of handler. It stays out of
// operations, so neither the OpenAPI document nor the app's client know it.
func WithTestClock(handler http.Handler, clock *controller.ClockController) http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("/api/test/clock", clock.Advance)
	mux.Handle("/", handler)
	return mux
}

// statusRecorder remembers the status code written by a handler for request logging.
type statusRecorder struct {
	http.ResponseWriter
	status int
}

func (r *statusRecorder) WriteHeader(status int) {
	r.status = status
	r.ResponseWriter.WriteHeader(status)
}

func (r *statusRecorder) Unwrap() http.ResponseWriter { return r.ResponseWriter }
