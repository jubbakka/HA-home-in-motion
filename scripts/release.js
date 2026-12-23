// Called by .github/workflows/release.yml: publishes dist/home_in_motion.zip as the release of the manifest's version.
const fs = require('fs');

module.exports = async ({ github, context, core }) => {
  const repo = context.repo;
  const api = github.rest.repos;
  const { version } = JSON.parse(fs.readFileSync('custom_components/home_in_motion/manifest.json', 'utf8'));
  const tag = `v${version}`;
  const name = 'home_in_motion.zip';

  let release = null;
  try {
    release = (await api.getReleaseByTag({ ...repo, tag })).data;
  } catch (err) {
    if (err.status !== 404) throw err;
  }
  if (release && release.assets.some((a) => a.name === name)) {
    core.setFailed(`${tag} is already released: raise "version" in manifest.json first.`);
    return;
  }
  // Draft first: the release only becomes visible once the zip is attached.
  const created = !release;
  if (created) {
    release = (await api.createRelease({
      ...repo, tag_name: tag, target_commitish: context.sha, name: tag, draft: true, generate_release_notes: true,
    })).data;
  }
  const data = fs.readFileSync(`dist/${name}`);
  await api.uploadReleaseAsset({
    ...repo, release_id: release.id, name, data,
    headers: { 'content-type': 'application/zip', 'content-length': data.length },
  });
  if (created) await api.updateRelease({ ...repo, release_id: release.id, draft: false });
  core.info(`${tag} published`);
};
