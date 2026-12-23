# Contributing

No build step: edit the files in `custom_components/home_in_motion`, then run `python3 scripts/check.py`.

## Releasing

1. Raise `version` in `custom_components/home_in_motion/manifest.json` (browsers cache the frontend per version) and push to `main`.
2. On GitHub: **Actions → Release → Run workflow**. Pushing the tag yourself (`git tag v0.2.0 && git push origin v0.2.0`) does the same.

The workflow builds `home_in_motion.zip`, tags the commit and publishes the GitHub release that HACS installs. It refuses a version that is already released, or a tag that differs from the manifest. `./scripts/package.sh` builds the same zip locally.

## CI machine

Jobs run on GitHub's machines. With the repository variable `RUNNER_CI` set to `local`, pushes to `main` and releases run on a self-hosted runner labelled `home-in-motion` (Linux or macOS, Docker required) instead. Pull requests always target GitHub's machines.
