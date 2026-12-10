// NirZon's OmegA goatstore 👽
// api: https://omega-store-owe7.onrender.com
const fs = require("fs");
const path = require("path");
const axios = require("axios");

const HARD_FALLBACK_BASE = "https://omega-store-owe7.onrender.com";
function envOverride() {
  const v = process.env.STORE_API_BASE;
  return v && v.startsWith("http") ? v.replace(/\/$/, "") : null;
}
let _apiBase = null;

async function getApiBase() {
  return envOverride() || HARD_FALLBACK_BASE;
}

async function storeGet(pathSuffix, config) {
  const base = await getApiBase();
  return await axios.get(`${base}${pathSuffix}`, config);
}

async function storePost(pathSuffix, data, config = {}) {
  const base = await getApiBase();
  return await axios.post(`${base}${pathSuffix}`, data, {
    timeout: 30000,
    ...config
  });
}

async function storePostWithRetry(pathSuffix, data, config = {}, maxAttempts = 3) {
  let lastError;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await storePost(pathSuffix, data, config);
    } catch (err) {
      lastError = err;
      const status = err.response?.status;
      const retryable = !status || status === 408 || status === 425 || status === 429 || status >= 500;
      if (!retryable || attempt === maxAttempts) throw err;
      await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
    }
  }
  throw lastError;
}

const premium = (function () {

  let state = { adminUid: null, premiumUsers: [], premiumCommands: [], premiumAuthors: [] };
  let _lastRefresh = 0;
  const REFRESH_INTERVAL = 1000 * 60 * 5;
  let _refreshing = null;

  function normUid(uid) { return String(uid == null ? "" : uid).trim(); }
  function normName(s) { return String(s == null ? "" : s).trim().toLowerCase(); }

  function refresh(force = false) {
    if (!force && Date.now() - _lastRefresh < REFRESH_INTERVAL) return Promise.resolve(state);
    if (_refreshing) return _refreshing;
    _refreshing = (async () => {
      try {
        const res = await storeGet(`/miraistore/premium`);
        if (res.data && !res.data.error) {
          state = {
            adminUid: res.data.adminUid || state.adminUid || null,
            premiumUsers: res.data.premiumUsers || [],
            premiumCommands: res.data.premiumCommands || [],
            premiumAuthors: res.data.premiumAuthors || []
          };
          _lastRefresh = Date.now();
        }
      } catch (_) {
      } finally {
        _refreshing = null;
      }
      return state;
    })();
    return _refreshing;
  }

  function isAdmin(senderId) { return !!state.adminUid && normUid(senderId) === state.adminUid; }

  function isPremiumUser(senderId) { return state.premiumUsers.some(u => normUid(u) === normUid(senderId)); }

  function isPremiumAuthor(author) { return state.premiumAuthors.some(a => normName(a) === normName(author)); }

  function isPremiumCmd(cmdName, author) {
    if (cmdName) {
      if (state.premiumCommands.some(c => normName(c) === normName(cmdName))) return true;
    }
    return isPremiumAuthor(author);
  }

  function isPremiumViewer(senderId) { return isAdmin(senderId) || isPremiumUser(senderId); }

  function isFiltered(cmdName, author, senderId) { return isPremiumCmd(cmdName, author) && !isPremiumViewer(senderId); }
  function canExecutePremium(senderId) { return isAdmin(senderId) || isPremiumUser(senderId); }
  function isAdminViewer(senderId) { return isAdmin(senderId); }

  async function mutate(action, value, senderId) {
    try {
      const res = await storePost(`/miraistore/premium`, { senderId, action, value });
      const data = res.data || {};
      if (Array.isArray(data.premiumUsers)) {
        state = {
          adminUid: data.adminUid || state.adminUid || null,
          premiumUsers: data.premiumUsers,
          premiumCommands: data.premiumCommands || [],
          premiumAuthors: data.premiumAuthors || []
        };
        _lastRefresh = Date.now();
      }
      if (data.error) return { ok: false, error: data.error };
      return { ok: data.ok !== false };
    } catch (e) {
      return { ok: false, error: e.response?.data?.error || "Premium API error." };
    }
  }

  async function addPremiumUser(uid, senderId) {
    const u = normUid(uid);
    if (!u) return { ok: false, error: "UID required" };
    if (isAdmin(u)) return { ok: false, error: "Admin is already premium by default" };
    return mutate("addUser", u, senderId);
  }

  async function removePremiumUser(uid, senderId) {
    const u = normUid(uid);
    if (!u) return { ok: false, error: "UID required" };
    return mutate("removeUser", u, senderId);
  }

  async function addPremiumCmd(cmdName, senderId) {
    const n = normName(cmdName);
    if (!n) return { ok: false, error: "Command name required" };
    return mutate("addCommand", n, senderId);
  }

  async function removePremiumCmd(cmdName, senderId) {
    const n = normName(cmdName);
    if (!n) return { ok: false, error: "Command name required" };
    return mutate("removeCommand", n, senderId);
  }

  async function addPremiumAuthor(author, senderId) {
    const a = normName(author);
    if (!a) return { ok: false, error: "Author name required" };
    return mutate("addAuthor", a, senderId);
  }

  async function removePremiumAuthor(author, senderId) {
    const a = normName(author);
    if (!a) return { ok: false, error: "Author name required" };
    return mutate("removeAuthor", a, senderId);
  }

  function listPremium() {
    return {
      adminUid: state.adminUid,
      premiumUsers: [...state.premiumUsers],
      premiumCommands: [...state.premiumCommands],
      premiumAuthors: [...state.premiumAuthors]
    };
  }

  refresh(true);

  return {
    isAdmin,
    isPremiumUser,
    isPremiumAuthor,
    isPremiumCmd,
    isPremiumViewer,
    canExecutePremium,
    isFiltered,
    isAdminViewer,
    addPremiumUser,
    removePremiumUser,
    addPremiumCmd,
    removePremiumCmd,
    addPremiumAuthor,
    removePremiumAuthor,
    listPremium,
    refresh
  };
})();


async function checkAbuseGuard(senderID) {
  try {
    const res = await storeGet(`/miraistore/ratelimit/status`, {
      params: { clientFp: senderID },
      timeout: 6000
    });
    return res.data || { blocked: false };
  } catch (_) {
    return { blocked: false };
  }
}

function formatDuration(totalSeconds) {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return `${h}h ${m}m ${s}s`;
}

const userSeenNoti = new Map();
const AUTOSYNC_CACHE_PATH = path.join(process.cwd(), "goatstore_sync_cache.json");
const DIR_CACHE_PATH = path.join(process.cwd(), "goatstore_dircache.json");

let _updateCheckCache = null;
const UPDATE_CHECK_INTERVAL = 1000 * 60 * 30;

const MAX_EDITS_PER_MESSAGE = 5;

function getPrefix(threadData) {
  try {
    if (threadData?.data?.prefix) return threadData.data.prefix;
    if (global.GoatBot?.config?.prefix) return global.GoatBot.config.prefix;
  } catch (_) {}
  return "!";
}

function loadSyncCache() {
  try { return JSON.parse(fs.readFileSync(AUTOSYNC_CACHE_PATH, "utf8")); }
  catch { return {}; }
}

function saveSyncCache(cache) {
  try { fs.writeFileSync(AUTOSYNC_CACHE_PATH, JSON.stringify(cache, null, 2)); }
  catch (_) {}
}

let _autoupdateInFlight = false;

async function stampUploadCode(code) {
  const apiBase = await getApiBase();
  return `// code from goatstore\n// api: ${apiBase}\n${code}`;
}

function hashContent(content) {
  let h = 0;
  for (let i = 0; i < content.length; i++) h = (h * 31 + content.charCodeAt(i)) | 0;
  return h.toString(16);
}

function parseVer(v) {
  return String(v).split(".").map(n => parseInt(n) || 0);
}

function cmpVer(a, b) {
  const pa = parseVer(a), pb = parseVer(b);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] || 0) - (pb[i] || 0);
    if (d !== 0) return d;
  }
  return 0;
}

function extractConfigBlock(src) {
  const source = String(src || "");
  const exportMatch = /module\.exports\s*=\s*\{/.exec(source);
  if (!exportMatch) {
    const directMatch = /module\.exports\.config\s*=\s*\{/.exec(source);
    if (!directMatch) return "";
    return readBalancedObject(source, source.indexOf("{", directMatch.index));
  }
  const outer = readBalancedObject(source, source.indexOf("{", exportMatch.index));
  if (!outer) return "";
  const body = outer.slice(1, -1);
  const configMatch = /(?:^|[, \t\r\n])config\s*:\s*\{/.exec(body);
  if (!configMatch) return "";
  const braceStart = body.indexOf("{", configMatch.index + configMatch[0].lastIndexOf("{"));
  return braceStart < 0 ? "" : readBalancedObject(body, braceStart);
}
function readBalancedObject(source, start) {
  if (start < 0 || source[start] !== "{") return "";
  let depth = 0, quote = null, escaped = false, lineComment = false, blockComment = false;
  for (let i = start; i < source.length; i++) {
    const ch = source[i], next = source[i + 1];
    if (lineComment) { if (ch === "\n") lineComment = false; continue; }
    if (blockComment) { if (ch === "*" && next === "/") { blockComment = false; i++; } continue; }
    if (quote) { if (escaped) escaped = false; else if (ch === "\\") escaped = true; else if (ch === quote) quote = null; continue; }
    if (ch === "/" && next === "/") { lineComment = true; i++; continue; }
    if (ch === "/" && next === "*") { blockComment = true; i++; continue; }
    if (ch === '"' || ch === "'" || ch === "\`") { quote = ch; continue; }
    if (ch === "{") depth++;
    else if (ch === "}") { depth--; if (depth === 0) return source.slice(start, i + 1); }
  }
  return "";
}
function readConfigValue(config, key) {
  if (!config) return "";
  const escaped = key.replace(/[.*+?^$()|[\]\\]/g, "\\$&");
  const match = config.match(new RegExp("(?:^|[,\s])" + escaped + "\s*:\s*(?:\"([^\"]*)\"|'([^']*)'|\\x60([^\\x60]*)\\x60)"));
  return String(match?.[1] ?? match?.[2] ?? match?.[3] ?? "").trim();
}
function extractConfigMetadata(src) {
  const config = extractConfigBlock(src);
  return {
    name: readConfigValue(config, "name"),
    author: readConfigValue(config, "author") || readConfigValue(config, "credits") || "Unknown",
    version: readConfigValue(config, "version") || "N/A",
    category: readConfigValue(config, "category") || "Uncategorized",
    description: readConfigValue(config, "shortDescription") || readConfigValue(config, "description")
  };
}

function detectFramework(code) {
  const configBlock = extractConfigBlock(code);

  const hasCredits    = /\bcredits\s*:/.test(configBlock);
  const hasPermission = /\bhasPerm(?:i)?ssion\s*[:(]/i.test(configBlock);
  if (hasCredits && hasPermission) return "mirai";

  const hasAuthor = /\bauthor\s*:/.test(configBlock);
  const hasRole   = /\brole\s*:/.test(configBlock);
  if (hasAuthor && hasRole) return "goat";

  const isGoatStructure =
    /module\.exports\s*=\s*\{/.test(code) &&
    /onStart\s*[:(]|onChat\s*[:(]|onLoad\s*[:(]/.test(code);
  if (isGoatStructure) return "goat";

  const isMiraiStructure =
    /module\.exports\.config\s*=/.test(code) ||
    /module\.exports\.run\s*=/.test(code);
  if (isMiraiStructure) return "mirai";

  return "other";
}


const EVENTS_NAME_PATTERNS = ["events", "event"];
const SCAN_SKIP_DIRS = new Set(["node_modules", ".git", ".cache", ".github", "dist", "build"]);

function loadDirCache() {
  try { return JSON.parse(fs.readFileSync(DIR_CACHE_PATH, "utf8")); }
  catch { return {}; }
}

function saveDirCache(cache) {
  try { fs.writeFileSync(DIR_CACHE_PATH, JSON.stringify(cache, null, 2)); }
  catch (_) {}
}

let _dirCache = loadDirCache();

function scanForDir(startDir, namePatterns, maxDepth = 2) {
  const queue = [{ dir: startDir, depth: 0 }];
  while (queue.length) {
    const { dir, depth } = queue.shift();
    let entries;
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch (_) { continue; }
    for (const ent of entries) {
      if (!ent.isDirectory()) continue;
      if (SCAN_SKIP_DIRS.has(ent.name)) continue;
      if (ent.name.startsWith(".")) continue;
      const lower = ent.name.toLowerCase();
      const full = path.join(dir, ent.name);
      if (namePatterns.includes(lower)) return full;
      if (depth < maxDepth) queue.push({ dir: full, depth: depth + 1 });
    }
  }
  return null;
}

function getCmdsDir(forceRescan = false) {
  if (!forceRescan && _dirCache.cmdsDir && fs.existsSync(_dirCache.cmdsDir)) return _dirCache.cmdsDir;
  const dir = __dirname;
  _dirCache.cmdsDir = dir;
  saveDirCache(_dirCache);
  return dir;
}

function getEventsDir(forceRescan = false) {
  if (!forceRescan && _dirCache.eventsDir && fs.existsSync(_dirCache.eventsDir)) return _dirCache.eventsDir;
  const cmdsDir = getCmdsDir(forceRescan);
  const parent = path.dirname(cmdsDir);
  const roots = [...new Set([parent, path.dirname(parent), process.cwd()])];
  let dir = null;
  for (const root of roots) {
    dir = scanForDir(root, EVENTS_NAME_PATTERNS, 3);
    if (dir) break;
  }
  if (!dir) dir = path.join(parent, "events");
  _dirCache.eventsDir = dir;
  saveDirCache(_dirCache);
  return dir;
}

function findLocalFile(fileName, kind) {
  const dirs = kind === "event" ? [getEventsDir()] : [getCmdsDir(), getEventsDir()];
  for (const dir of dirs) {
    const direct = path.join(dir, fileName);
    if (fs.existsSync(direct)) return { filePath: direct, dirs };
    const withExt = direct.endsWith(".js") ? null : direct + ".js";
    if (withExt && fs.existsSync(withExt)) return { filePath: withExt, dirs };
  }
  return { filePath: null, dirs };
}

function relDir(p) {
  const rel = path.relative(process.cwd(), p);
  return rel || ".";
}

function fileNotFoundMsg(fileName, dirs, prefix) {
  return (
    `❌ File not found: "${fileName}"\nSearched in:\n` +
    dirs.map(d => `• ${relDir(d)}`).join("\n") +
    `\n💡 Wrong location? Check with: ${prefix}gs dirs`
  );
}

async function checkSelfUpdate() {
  const now = Date.now();
  if (_updateCheckCache && (now - _updateCheckCache.checkedAt) < UPDATE_CHECK_INTERVAL)
    return _updateCheckCache.result;
  try {
    const res = await storeGet(`/miraistore/search?q=goatstore&limit=10&framework=goat&kind=command`);
    const cmds = Array.isArray(res.data?.commands) ? res.data.commands : [];
    const match =
      cmds.find(c => c.name?.toLowerCase() === "goatstore" && c.author === module.exports.config.author) ||
      cmds.find(c => c.name?.toLowerCase() === "goatstore");
    if (!match) { _updateCheckCache = { checkedAt: now, result: null }; return null; }
    const current = module.exports.config.version;
    const latest = match.version || "N/A";
    const result = {
      hasUpdate: cmpVer(latest, current) > 0,
      currentVersion: current,
      latestVersion: latest,
      latestId: match.id,
      description: match.description || match.changelog || ""
    };
    _updateCheckCache = { checkedAt: now, result };
    return result;
  } catch (_) { return null; }
}

async function getTodayUpdates(senderID = null) {
  try {
    const res = await storeGet(`/miraistore/list?limit=50&framework=goat&clientFp=${encodeURIComponent(senderID || "")}`);
    const today = new Date().toDateString();
    return (res.data.commands || [])
      .filter(cmd => new Date(cmd.uploadDate).toDateString() === today)
      .filter(cmd => premium.isPremiumViewer(senderID) || !premium.isPremiumCmd(cmd.name, cmd.author));
  } catch (_) { return []; }
}

async function getTrending(limit = 5) {
  const parse = d => Array.isArray(d) ? d : (Array.isArray(d?.commands) ? d.commands : null);
  try {
    const res = await storeGet(`/miraistore/trending?limit=${limit}`);
    const list = parse(res.data);
    if (list) return list.slice(0, limit);
  } catch (_) {}
  return null;
}

async function fetchStoreIndex(kind) {
  const all = [];
  const limit = 100;
  let offset = 0;
  let total = Infinity;
  while (offset < total && offset < 5000) {
    const res = await storeGet(`/miraistore/list?limit=${limit}&offset=${offset}&framework=goat&kind=${kind}`);
    const rows = Array.isArray(res.data?.commands) ? res.data.commands : [];
    all.push(...rows);
    total = Number(res.data?.total) || rows.length;
    if (!rows.length || rows.length < limit) break;
    offset += rows.length;
  }
  return all;
}

async function fetchStoreFile(id) {
  const res = await storeGet(`/miraistore/search?q=${encodeURIComponent(id)}`);
  const data = res.data;
  if (!isNaN(id) && data?.rawCode && !Array.isArray(data)) return data;
  if (Array.isArray(data?.commands)) return data.commands.find(item => String(item.id) === String(id)) || null;
  return null;
}

async function runAutoSync(options = {}) {
  const pullFromStore = options.pullFromStore === true;
  const log = global.utils?.log || {
    info: (tag, msg) => console.log(`[${tag}] ${msg}`),
    warn: (tag, msg) => console.warn(`[${tag}] ${msg}`)
  };
  let uploaded = 0, updated = 0, downloaded = 0, skipped = 0, failed = 0, consecutiveErrors = 0;
  let lastError = "";
  const folders = [
    { dir: getCmdsDir(), kind: "command" },
    { dir: getEventsDir(), kind: "event" }
  ].filter(f => fs.existsSync(f.dir));

  if (!folders.length) return { uploaded, updated, downloaded, skipped, failed };
  const cache = loadSyncCache();

  for (const { dir, kind } of folders) {
    let storeFiles;
    try {
      storeFiles = await fetchStoreIndex(kind);
    } catch (err) {
      failed++;
      lastError = err.response?.data?.message || err.message;
      log.warn("GOATSTORE", `Could not read Store ${kind} index: ${lastError}`);
      continue;
    }

    for (const file of fs.readdirSync(dir).filter(f => f.endsWith(".js"))) {
      const fullPath = path.join(dir, file);
      const cacheKey = `${kind}:${file}`;
      let content;
      try { content = fs.readFileSync(fullPath, "utf8"); }
      catch (err) { failed++; lastError = err.message; continue; }

      try { new Function(content); }
      catch (err) { skipped++; log.warn("GOATSTORE", `Skipped invalid local file ${file}: ${err.message}`); continue; }
      if (detectFramework(content) !== "goat") { skipped++; continue; }

      const localMeta = extractConfigMetadata(content);
      if (!localMeta.name) { skipped++; log.warn("GOATSTORE", `Skipped ${file}: config.name could not be read.`); continue; }
      const match = storeFiles.find(item =>
        String(item.name || "").trim().toLowerCase() === localMeta.name.trim().toLowerCase() &&
        String(item.author || "Unknown").trim().toLowerCase() === String(localMeta.author || "Unknown").trim().toLowerCase()
      );

      if (match && cmpVer(match.version || "0", localMeta.version || "0") > 0) {
        if (!pullFromStore) {
          skipped++;
          log.info("GOATSTORE", `Store has newer ${localMeta.name} v${match.version}; local v${localMeta.version} left unchanged (manual sync required).`);
          continue;
        }
        try {
          const remote = await fetchStoreFile(match.id);
          if (!remote?.rawCode) throw new Error("Store file source (rawCode) was not returned.");
          if ((remote.framework && remote.framework !== "goat") || detectFramework(remote.rawCode) !== "goat" || (remote.kind && remote.kind !== kind))
            throw new Error("Store file type does not match this local folder.");
          new Function(remote.rawCode);
          const remoteMeta = extractConfigMetadata(remote.rawCode);
          if (!remoteMeta.name || remoteMeta.name.toLowerCase() !== localMeta.name.toLowerCase())
            throw new Error("Downloaded file identity did not match the local file.");
          if (cmpVer(remoteMeta.version || "0", localMeta.version || "0") <= 0)
            throw new Error("Downloaded Store version is not newer than the local version.");
          fs.writeFileSync(fullPath, remote.rawCode, "utf8");
          cache[cacheKey] = hashContent(remote.rawCode);
          downloaded++;
          consecutiveErrors = 0;
          log.info("GOATSTORE", `Downloaded ${localMeta.n
