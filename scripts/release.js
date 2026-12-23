// Called by .github/workflows/release.yml: publishes dist/home_in_motion.zip as the release of the manifest's version.
const fs = require('fs');

/** Notes of `version` from CHANGELOG.md, followed by those of the versions below it that never had a release. */
function releaseNotes(changelog, version, released) {
  const sections = changelog.split(/^## /m).slice(1).map((s) => {
    const [title, ...body] = s.split('\n');
    return { version: title.trim(), body: body.join('\n').trim() };
  });
  const first = sections.findIndex((s) => s.version === version);
  if (first < 0 || !sections[first].body) throw new Error(`CHANGELOG.md has no notes for ${version}`);
  const end = sections.findIndex((s, i) => i > first && released.includes(s.version));
  const kept = sections.slice(first, end < 0 ? undefined : end);
  return kept.length === 1 ? kept[0].body : kept.map((s) => `## ${s.version}\n\n${s.body}`).join('\n\n');
}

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
    const releases = await github.paginate(api.listReleases, { ...repo, per_page: 100 });
    const released = releases.filter((r) => !r.draft).map((r) => r.tag_name.replace(/^v/, ''));
    const body = releaseNotes(fs.readFileSync('CHANGELOG.md', 'utf8'), version, released);
    release = (await api.createRelease({
      ...repo, tag_name: tag, target_commitish: context.sha, name: tag, draft: true, body,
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
module.exports.releaseNotes = releaseNotes;
