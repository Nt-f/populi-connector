// Shows how many times the extension has been downloaded, from GitHub's
// public release data. Stays hidden if GitHub can't be reached.
(async () => {
  const els = document.querySelectorAll("[data-downloads]");
  if (!els.length) return;
  try {
    const r = await fetch("https://api.github.com/repos/Nt-f/populi-connector/releases?per_page=100", { headers: { Accept: "application/vnd.github+json" } });
    if (!r.ok) return;
    const releases = await r.json();
    let n = 0;
    for (const rel of releases) for (const a of rel.assets ?? []) if (a.name.endsWith(".mcpb")) n += a.download_count;
    const latest = releases
      .filter((x) => !x.draft && !x.prerelease)
      .sort((a, b) => Date.parse(b.published_at) - Date.parse(a.published_at))[0];
    const text = `Downloaded ${n.toLocaleString()} time${n === 1 ? "" : "s"}${latest ? ` · latest version ${latest.tag_name}` : ""}`;
    for (const el of els) {
      el.textContent = text;
      el.hidden = false;
    }
  } catch {}
})();
