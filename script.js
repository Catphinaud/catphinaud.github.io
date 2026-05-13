const GITHUB_USER = "Catphinaud";
const PLUGINMASTER_URL =
  "https://raw.githubusercontent.com/Catphinaud/DalamudPlugins/refs/heads/main/pluginmaster.json";
const profileUrl = `https://api.github.com/users/${GITHUB_USER}`;
const reposUrl = `https://api.github.com/users/${GITHUB_USER}/repos?per_page=100&sort=updated`;

const languageColors = {
  JavaScript: "#f1e05a",
  TypeScript: "#3178c6",
  HTML: "#e34c26",
  CSS: "#563d7c",
  Python: "#3572a5",
  "C#": "#178600",
  Shell: "#89e051",
  Java: "#b07219",
  "C++": "#f34b7d",
  PHP: "#4f5d95",
  Ruby: "#701516",
  Go: "#00add8",
  Rust: "#dea584",
};

const formatNumber = (value) =>
  new Intl.NumberFormat(undefined, {
    notation: value > 999 ? "compact" : "standard",
  }).format(value);

const formatDate = (dateString) =>
  new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(dateString));

function safeUrl(value, fallback = "#") {
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) ? url.href : fallback;
  } catch {
    return fallback;
  }
}

function setText(id, value) {
  const element = document.getElementById(id);
  if (element && value !== undefined && value !== null && value !== "") {
    element.textContent = value;
  }
}

function makeCell(text, className) {
  const cell = document.createElement("td");
  if (className) {
    cell.className = className;
  }
  cell.textContent = text || "";
  return cell;
}

function makeLinkCell(label, url) {
  const cell = document.createElement("td");
  const link = document.createElement("a");
  link.className = "code-link";
  link.href = safeUrl(url);
  link.textContent = label;
  cell.append(link);
  return cell;
}

function renderProfile(profile) {
  document.title = `${profile.name || profile.login} on GitHub`;
  setText("profile-name", profile.name || profile.login);
  setText("profile-bio", profile.bio || "Public repositories and recent GitHub activity.");
  setText("stat-repos", formatNumber(profile.public_repos || 0));

  const avatar = document.getElementById("profile-avatar");
  if (avatar && profile.avatar_url) {
    avatar.src = profile.avatar_url;
  }
}

function getDisplayRepos(repos) {
  const sourceRepo = `${GITHUB_USER.toLowerCase()}.github.io`;
  const hiddenRepos = new Set([sourceRepo, "testplugin"]);
  return repos
    .filter((repo) => {
      const repoName = repo.name.toLowerCase();
      const isNamedFork = repoName.includes("fork");
      return !hiddenRepos.has(repoName) && (!repo.fork || isNamedFork);
    })
    .sort((a, b) => new Date(b.pushed_at) - new Date(a.pushed_at));
}

function renderRepos(repos) {
  const repoTable = document.getElementById("repo-table");
  const activityTable = document.getElementById("activity-table");
  const displayRepos = getDisplayRepos(repos);
  const featured = displayRepos.slice(0, 12);
  const recent = displayRepos.slice(0, 5);

  repoTable.replaceChildren();
  activityTable.replaceChildren();

  if (featured.length === 0) {
    const row = document.createElement("tr");
    const cell = makeCell("No public repositories found.", "empty");
    cell.colSpan = 5;
    row.append(cell);
    repoTable.append(row);
  } else {
    repoTable.append(...featured.map(createRepoRow));
  }

  if (recent.length === 0) {
    const row = document.createElement("tr");
    const cell = makeCell("No recent activity found.", "empty");
    cell.colSpan = 3;
    row.append(cell);
    activityTable.append(row);
  } else {
    activityTable.append(...recent.map(createActivityRow));
  }
}

function getPluginValue(plugin, keys) {
  for (const key of keys) {
    if (plugin[key] !== undefined && plugin[key] !== null && plugin[key] !== "") {
      return plugin[key];
    }
  }
  return "";
}

function normalizePlugins(data) {
  if (Array.isArray(data)) {
    return data;
  }

  if (Array.isArray(data?.Plugins)) {
    return data.Plugins;
  }

  if (Array.isArray(data?.plugins)) {
    return data.plugins;
  }

  return [];
}

function renderPlugins(data) {
  const pluginTable = document.getElementById("plugin-table");
  const plugins = normalizePlugins(data).sort((a, b) => {
    const aName = getPluginValue(a, ["Name", "name", "InternalName", "internalName"]);
    const bName = getPluginValue(b, ["Name", "name", "InternalName", "internalName"]);
    return String(aName).localeCompare(String(bName));
  });

  pluginTable.replaceChildren();
  setText("stat-plugins", formatNumber(plugins.length));

  if (plugins.length === 0) {
    const row = document.createElement("tr");
    const cell = makeCell("No plugins found in the manifest.", "empty");
    cell.colSpan = 5;
    row.append(cell);
    pluginTable.append(row);
    return;
  }

  pluginTable.append(...plugins.map(createPluginRow));
}

function createPluginRow(plugin) {
  const row = document.createElement("tr");
  const name = getPluginValue(plugin, ["Name", "name", "InternalName", "internalName"]);
  const version = getPluginValue(plugin, [
    "AssemblyVersion",
    "assemblyVersion",
    "Version",
    "version",
  ]);
  const api = getPluginValue(plugin, [
    "DalamudApiLevel",
    "dalamudApiLevel",
    "ApplicableVersion",
    "applicableVersion",
  ]);
  const tags = getPluginValue(plugin, ["Tags", "tags", "CategoryTags", "categoryTags"]);
  const description =
    getPluginValue(plugin, ["Punchline", "punchline"]) ||
    getPluginValue(plugin, ["Description", "description"]);

  row.append(
    makeCell(name, "language"),
    makeCell(version || "-", "time"),
    makeCell(api || "-", "time"),
    makeCell(Array.isArray(tags) ? tags.join(", ") : tags || "-", "desc"),
    makeCell(description || "", "desc"),
  );
  return row;
}

function renderPluginError() {
  const pluginTable = document.getElementById("plugin-table");
  const row = document.createElement("tr");
  const cell = makeCell("Could not load plugins from the manifest.", "empty");
  cell.colSpan = 5;
  row.append(cell);
  pluginTable.replaceChildren(row);
}

function createRepoRow(repo) {
  const row = document.createElement("tr");
  const name = makeLinkCell(repo.name, repo.html_url);
  const language = makeCell(repo.language || "-", "language");
  const updated = makeCell(formatDate(repo.pushed_at), "time");
  const description = makeCell(repo.description || "", "desc");
  const link = makeLinkCell("repo", repo.html_url);

  if (repo.language && languageColors[repo.language]) {
    language.style.color = languageColors[repo.language];
  }

  row.append(name, language, updated, description, link);
  return row;
}

function createActivityRow(repo) {
  const row = document.createElement("tr");
  row.append(
    makeCell(formatDate(repo.pushed_at), "time"),
    makeLinkCell(repo.name, repo.html_url),
    makeCell(repo.description || "", "desc"),
  );
  return row;
}

function renderError() {
  const repoTable = document.getElementById("repo-table");
  const activityTable = document.getElementById("activity-table");
  const repoRow = document.createElement("tr");
  const activityRow = document.createElement("tr");
  const repoCell = makeCell("Could not load repositories from GitHub.", "empty");
  const activityCell = makeCell("Could not load recent activity from GitHub.", "empty");

  repoCell.colSpan = 5;
  activityCell.colSpan = 3;
  repoRow.append(repoCell);
  activityRow.append(activityCell);
  repoTable.replaceChildren(repoRow);
  activityTable.replaceChildren(activityRow);
}

async function loadGithubData() {
  try {
    const [profileResponse, reposResponse] = await Promise.all([
      fetch(profileUrl),
      fetch(reposUrl),
    ]);

    if (!profileResponse.ok || !reposResponse.ok) {
      throw new Error("GitHub API request failed");
    }

    const [profile, repos] = await Promise.all([
      profileResponse.json(),
      reposResponse.json(),
    ]);
    const updated = new Date().toLocaleTimeString();

    renderProfile(profile);
    renderRepos(repos);
    setText("updatedAt", updated);
  } catch (error) {
    renderError();
  }
}

async function loadPluginData() {
  try {
    const response = await fetch(PLUGINMASTER_URL);
    if (!response.ok) {
      throw new Error("Plugin manifest request failed");
    }

    renderPlugins(await response.json());
  } catch (error) {
    renderPluginError();
  }
}

loadGithubData();
loadPluginData();
