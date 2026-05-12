# Task: ML API Routes

## Summary
Created 4 Next.js API routes that proxy ML prediction requests to the Python script and serve viz JSON data files.

## Files Created

1. **`/src/app/api/data/[name]/route.ts`** - GET endpoint serving viz JSON data files
   - Validates `name` param against: home, supervised, unsupervised, business
   - Reads from `src/data/viz/{name}.json`
   - Returns 400 for invalid names, 500 for read failures
   - Includes CORS header and cache-control

2. **`/src/app/api/predict/supervised/route.ts`** - POST endpoint for supervised predictions
   - Accepts JSON body with feature values
   - Executes `python3 predict.py supervised '<json>'` via execSync
   - Returns prediction result with all model comparisons
   - Handles errors with message and stderr details

3. **`/src/app/api/predict/unsupervised/route.ts`** - POST endpoint for unsupervised predictions
   - Accepts JSON body with feature values
   - Executes `python3 predict.py unsupervised '<json>'` via execSync
   - Returns cluster assignment, persona, and PCA coordinates
   - Handles errors with message and stderr details

4. **`/src/app/api/feature-importance/route.ts`** - GET endpoint for feature importance
   - Executes `python3 predict.py feature_importance` via execSync
   - Returns sorted feature importance list
   - Includes 5-minute cache-control header

## Verification Results
All endpoints tested and working:
- `GET /api/data/home` → Returns home viz JSON ✅
- `GET /api/data/supervised` → Returns supervised viz JSON ✅
- `GET /api/data/unsupervised` → Returns unsupervised viz JSON ✅
- `GET /api/data/business` → Returns business viz JSON ✅
- `GET /api/data/invalid` → Returns 400 error ✅
- `POST /api/predict/supervised` → Returns prediction result ✅
- `POST /api/predict/unsupervised` → Returns cluster result ✅
- `GET /api/feature-importance` → Returns feature importance list ✅
- ESLint passes with no errors ✅
