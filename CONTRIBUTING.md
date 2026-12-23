# Contributing

No build step: edit the files in `custom_components/home_in_motion`, then run `python3 scripts/check.py`.

## Releasing

1. Raise `version` in `custom_components/home_in_motion/manifest.json` (browsers cache the frontend per version) and push to `main`.
2. Tag it with the same number:

   ```sh
   git tag v0.2.0 && git push origin v0.2.0
   ```

The `Release` workflow checks that the tag matches the manifest, builds `home_in_motion.zip` and publishes the GitHub release that HACS installs. `./scripts/package.sh` builds the same zip locally.

## CI machine

Jobs run on GitHub's machines. With the repository variable `RUNNER_CI` set to `local`, pushes to `main` and releases run on a self-hosted runner labelled `home-in-motion` (Linux or macOS, Docker required) instead. Pull requests always target GitHub's machines.
