# PREDYKTOR WWW

Public static dashboard for the PREDYKTOR tennis prediction system.

The dashboard contains only presentation assets and exported public JSON data. Prediction models, source archives, credentials and pipeline code remain in the private `nocturneONS/predyktor` repository.

The Hades, Zeus and Hera dashboard is powered by the backend-owned `data/strategies.json` export. The browser does not calculate strategy stakes or bankroll. The shared active exposure ceiling is fixed at 1,000 J.

GitHub Pages is deployed automatically by the private repository's GitHub Actions workflow.
