# Contributing

No build step: edit the files in `custom_components/home_in_motion`, then run `python3 scripts/check.py`.

## Releasing

1. Raise `version` in `custom_components/home_in_motion/manifest.json` (browsers cache the frontend per version).
2. Add a `## <version>` section at the top of `CHANGELOG.md`: French first, then English under `**English**`. Say what changes for the person using it, not what changed in the code. If a `.py` file changed, say that Home Assistant must be restarted; otherwise reloading the integration is enough. Push to `main`.
3. On GitHub: **Actions → Release → Run workflow**. Pushing the tag yourself (`git tag v0.2.0 && git push origin v0.2.0`) does the same.

The workflow builds `home_in_motion.zip`, tags the commit and publishes the GitHub release that HACS installs, with the notes from `CHANGELOG.md`. Versions that were never released on their own are included in the next release's notes. It refuses a version that is already released or has no notes, or a tag that differs from the manifest. `./scripts/package.sh` builds the same zip locally.

## CI machine

Jobs run on GitHub's machines. With the repository variable `RUNNER_CI` set to `local`, pushes to `main` and releases run on a self-hosted runner labelled `home-in-motion` (Linux or macOS, Docker required) instead. Pull requests always target GitHub's machines.
