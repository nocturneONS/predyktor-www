# PREDYKTOR WWW

Public static dashboard for the PREDYKTOR tennis prediction system.

The dashboard contains only presentation assets and exported public JSON data. Prediction models, source archives, credentials and pipeline code remain in the private `nocturneONS/predyktor` repository.

The Hades, Zeus and Hera dashboard is powered by the backend-owned `data/strategies.json` export. Strategy prices come from the same bookmaker selected for the event in NeonDB. The browser does not calculate model probabilities, strategy odds, stakes or bankroll.

GitHub Pages is deployed automatically by the private repository's GitHub Actions workflow.


### Fixtures and bookmaker odds

The tennis fixture catalogue and bookmaker odds are read from the read-only PREDYKTOR public API backed by NeonDB. The prediction model uses the immutable first two-way match-winner price pair selected in the backend (STS → eFortuna → Betclic). Current prices are displayed separately and do not trigger a new model prediction. BETFAN is not synchronized or used as a fixture/odds source.

### LVBet odds

Upcoming LVBet match-winner prices are published as `data/lvbet-upcoming.json`. The expanded tennis match panel displays LVBet alongside eFortuna, matching provider fixtures by player pair and scheduled time. Current prices and the movement from the first recorded price are shown per player (opening price → current price, including percentage change).

### Superbet odds

Upcoming Superbet prematch tennis match-winner odds are read from the read-only PREDYKTOR public odds API. The expanded match panel displays Superbet below eFortuna and LVBet, matching fixtures by player pair and scheduled time. Current prices and the recorded odds movement history are shown per player. The existing `assets/superbet.webp` logo is used.


### Betclic odds

Upcoming Betclic Poland prematch tennis match-winner odds are read from the read-only PREDYKTOR public odds API. The expanded match panel displays Betclic alongside the other bookmakers, matching provider data to canonical NeonDB events. Current prices and recorded odds history are shown for both players. The existing `assets/betclic.webp` logo is used. No bookmaker-specific catalogue is used as the canonical fixture source.
