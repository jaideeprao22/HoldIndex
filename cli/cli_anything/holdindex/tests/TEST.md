# Tests

- `test_core.py` — offline: bundled engine equals the repo's engine.js, every command runs on the built-in sample prices, CLI numbers equal direct engine calls, errors come back as JSON.
- `test_full_e2e.py` — live: real AMFI NAVs via mfapi.in and SEBI category data from the HoldIndex site. Run with `HOLDINDEX_E2E=1 pytest`.
