export async function metadata(url, resource, transport = fetch) {
  if (!["pulls", "issues", "commits"].includes(resource))
    throw Error("Unsupported metadata");
  const match = url?.match(/^https:\/\/github\.com\/([\w-]+)\/([\w.-]+)\/?$/);
  if (!match || [".", ".."].includes(match[2]))
    throw Error("Invalid GitHub repository");
  const repo = match[2].replace(/\.git$/, "");
  if (!repo || [".", ".."].includes(repo))
    throw Error("Invalid GitHub repository");
  const path =
    "https://api.github.com/repos/" + match[1] + "/" + repo + "/" + resource;
  const query =
    resource === "commits" ? "?per_page=20" : "?state=all&per_page=100";
  const rows = [];
  const signal = AbortSignal.timeout(20000);
  for (let page = 1; ; page++) {
    const response = await transport(
      path + query + (page === 1 ? "" : "&page=" + page),
      {
        headers: {
          Accept: "application/vnd.github+json",
          "User-Agent": "Quinntyne-Life-OS",
        },
        redirect: "error",
        signal,
      },
    );
    if (!response.ok) throw Error("Metadata unavailable");
    rows.push(...(await response.json()));
    if (
      resource === "commits" ||
      !response.headers?.get("link")?.includes('rel="next"')
    )
      break;
  }
  if (resource === "commits")
    return rows.map((r) => ({
      title: r.commit.message,
      number: r.sha.slice(0, 8),
      body: r.commit.author.date,
    }));
  return rows
    .filter((r) => resource !== "issues" || !r.pull_request)
    .map(({ number, title, body, state, updated_at }) => ({
      number,
      title,
      body,
      state,
      updated_at,
    }));
}
