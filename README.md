# Rock Entry Depth Predictor

Local-first engineering web app for estimating rock head RL and expected pile rock entry depth from nearby anchor, bore, pile, or test-point records.

## Run

```bash
npm install
npm run dev
```

Build and tests:

```bash
npm run test
npm run build
```

## V1 Scope

- Manual current-pile and nearby-record entry.
- CSV and Excel import with manual field mapping.
- Surveyed, relative, and estimated input modes with separate quality classes.
- Coordinate normalisation into one working system.
- 3D anchor line generation with toe and rock entry points.
- Local weighted plane fit as the default prediction method.
- IDW and nearest-neighbour fallback methods.
- Multi-model comparison between plane fit, IDW, and nearest-neighbour outputs.
- Monte Carlo uncertainty using configurable input tolerances for position, RL, angles, and rock-entry pick.
- Result summary with confidence, uncertainty band, visible warnings, and CSV export.
- 3D, plan, section, and audit/traceability views.
- Browser local storage persistence only.

## Calculation Flow

1. Records are validated for mandatory RL, viable location data, angles, lengths, and rock-entry depth.
2. Surveyed records use x/y directly. Relative records use `x = d * sin(bearing)` and `y = d * cos(bearing)`. Estimated records use midpoint distance and estimated bearing.
3. Anchor geometry is built from collar x/y/RL, azimuth, inclination convention, and total length.
4. Rock-entry depths are converted to 3D geological control points.
5. Points are filtered by search radius and weighted by data quality, inverse distance decay, and geological consistency.
6. The app runs local outlier detection against the fitted trend. Excluded points remain visible in the audit table with reasons.
7. Plane fit, IDW, and nearest-neighbour predictions are all calculated. Model spread is used as a confidence input and warning trigger.
8. Monte Carlo runs perturb input position, RL, azimuth, inclination, and rock-entry depth, then rerun prediction to estimate P10/P50/P90.
9. Predicted pile entry depth is `collar RL - predicted rock head RL`, with rock head RL taken from Monte Carlo P50 when available.
10. Confidence combines point count, quality, distance, extrapolation, model spread, fit residual, outliers, and estimated-data ratio.

## Assumptions

- Azimuth is clockwise from north by default.
- Inclination convention is configurable: from horizontal with negative downward, or from vertical.
- RL datum is assumed consistent and must be verified against project survey control.
- Rock entry means first significant entry into design-relevant rock or rock-like founding material; the definition is editable in Settings.
- Estimated and relative data can assist trend interpretation but are downgraded in weighting.
- The predicted surface is an interpreted engineering aid, not direct geological proof.

## Engineering Warnings

The UI forces warnings when estimated data dominates, too few valid controls exist, the nearest control is outside search radius, the pile is extrapolated rather than interpolated, or notes mention residual soil, XW, boulders, corestones, or cemented zones.

The tool supports drilling control decisions but does not replace field observation, penetration behaviour, spoil logging, or engineer judgement.

## Future Extension Points

- Multi-surface geology interpretation.
- Kriging, TIN, or other spatial models.
- Real-time drilling update ingestion.
- Uncertainty clouds.
- Chainage-based tunnel or portal alignment references.
- DXF or survey export.
- SharePoint or Excel live sync.

## Code Layout

- `src/types` contains domain types.
- `src/lib/geometry` contains coordinate and anchor geometry functions.
- `src/lib/interpolation` contains plane fit, IDW, and nearest fallback.
- `src/lib/validation` contains record validation rules.
- `src/features/prediction` contains the prediction orchestration and audit rows.
- `src/features/import` contains CSV/Excel parsing and mapping.
- `src/features/visualisation` contains scene data helpers.
- `src/pages` contains the app pages.
- `src/sample-data` contains the demo scenario.
