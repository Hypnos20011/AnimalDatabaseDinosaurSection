This is the canonical source for form components and helpers shared with `AnimalDatabaseDinosaurSection`.

After changing this folder, run `scripts/sync-shared-form.ps1` with the DinosaurSection repository path, then commit the synchronized files in that repository too. Both apps keep a local copy, so `npm ci` and their production builds do not need a Git package, registry access, or extra Docker build context.

The picker uses the local app's `CommonsPhotosService`; its shared candidate types are defined here so both services and forms use the same contract.