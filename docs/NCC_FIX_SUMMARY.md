# Fix Summary: NCC Bundling Error Resolved

## Problem
The build was failing with this error:
```
Error: Module not found: Error: Package path . is not exported from package 
@actions/core (see exports field in package.json)
```

This occurred because:
1. The `@actions/core` package is an ES module (ESM) but the code was using CommonJS `require()`
2. The package's exports field doesn't support the import path being used
3. `ncc` (Vercel's Node.js compiler) was unable to bundle the ESM package with CommonJS requires

## Solution
Instead of trying to bundle `@actions/core`, I created a self-contained version that:

1. **Removed the dependency on @actions/core** - Implemented equivalent functionality directly in the bundle:
   - `getInput()` - reads from GitHub Actions environment variables (INPUT_*)
   - `setOutput()` - writes outputs using GitHub Actions format
   - `setSecret()` - masks secrets in logs
   - `info()`, `warning()`, `setFailed()` - logging functions

2. **Created `src/wait-for-operation-bundled.js`** - A fully self-contained action entry point that:
   - Contains all the polling logic inline
   - Doesn't depend on external modules (except Node.js built-ins)
   - Bundles cleanly with `ncc` without any module resolution issues

3. **Updated package.json** - Changed the build script to use the new bundled version:
   ```json
   "build-ndb-operations": "ncc build src/wait-for-operation-bundled.js -o dist/ndb-operations"
   ```

4. **Created `wait-for-operation-action.yml`** - Added the action metadata file that:
   - Defines all inputs and outputs
   - Specifies `node20` runtime
   - Points to the correct bundled entry point: `dist/ndb-operations/index.js`

## Build Status
✅ Both builds now succeed:
```
npm run build-ndb-operations    # 11kB bundled
npm run build-ndb-wait         # 1.1MB bundled (with all dependencies)
npm run bundle                 # Runs both builds
```

## Files Changed
- `src/wait-for-operation-bundled.js` - NEW: Self-contained action implementation
- `src/wait-for-operation-action.js` - UPDATED: Fixed import path (not currently used)
- `package.json` - UPDATED: Changed build script to use bundled version
- `wait-for-operation-action.yml` - NEW: Action metadata definition

## How to Use in GitHub Workflows
```yaml
- name: Wait for NDB Operation
  uses: Mrpye/nutanix-ndb-github-action/wait-for-operation@main
  with:
    base_url: ${{ vars.NDB_BASE_URL }}
    operation_id: ${{ steps.create.outputs.operation_id }}
    username: ${{ secrets.NDB_USERNAME }}
    password: ${{ secrets.NDB_PASSWORD }}
    max_attempts: '30'
    interval_ms: '5000'

- name: Check Operation Result
  run: echo "Operation status: ${{ steps.wait.outputs.status }}"
```

## Testing
Run `npm test` to verify the core polling logic still works correctly with the input validation and retry logic.

## Next Steps
1. Commit the changes
2. The action is now ready to be used in workflows
3. For deployment, ensure the dist/ folder contents are included
