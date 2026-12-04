// Vite bundles the validated upstream catalog at build time.
import catalog from "../../catalog.md?raw"

export type Family = "Chromium" | "WebKit" | "Gecko" | "Mixed" | "Other"
export type OS = "Windows" | "macOS" | "Linux" | "iOS" | "Android"
export type ExtensionBrowser = "Chrome" | "Firefox" | "Edge" | "Safari"

// Filled in from GitHub, so only entries with a GitHub repo have them.
interface RepoStats {
  repo: string
  open: boolean
  date: string
  created: string // repo creation date, YYYY-MM-DD
  stars: number | null
  contributors: number | null // GitHub accounts with commits, bots excluded
}

export interface Browser extends RepoStats {
  name: string
  site: string
  engine: string
  families: Family[] // a mixed-engine browser is listed under Mixed and each of its engines
  platforms: OS[] // one browser can run on several operating systems
  appleSiliconOnly: boolean
  license: string
}

export interface Extension extends RepoStats {
  name: string
  site: string
  browsers: ExtensionBrowser[] // one extension can be installed in several browsers
  license: string
}

export const ENGINES: Family[] = ["Chromium", "WebKit", "Gecko", "Mixed", "Other"]
export const OSES: OS[] = ["macOS", "Windows", "Linux", "iOS", "Android"] // display order
export const EXTENSION_BROWSERS: ExtensionBrowser[] = ["Chrome", "Firefox", "Edge", "Safari"] // display order

const DAY = 86_400_000
export const NOW = Date.now()

function parseLink(cell: string) {
  const m = cell.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
  return m ? { text: m[1], url: m[2] } : { text: cell, url: "" }
}

function familiesOf(engine: string): Family[] {
  const chromium = /Chromium/.test(engine)
  const webkit = /WebKit/.test(engine)
  if (chromium && webkit) return ["Mixed", "Chromium", "WebKit"]
  if (chromium) return ["Chromium"]
  if (webkit) return ["WebKit"]
  if (/Gecko|Firefox/.test(engine)) return ["Gecko"]
  return ["Other"]
}

// A comma-separated cell, kept in display order. Unknown values are dropped with a warning.
function listOf<T extends string>(cell: string, known: T[], row: string, what: string): T[] {
  const found = new Set<T>()
  for (const part of cell.split(",").map((p) => p.trim()).filter((p) => p && p !== "—")) {
    const platform = part === "macOS (Apple silicon)" ? "macOS" : part
    if (known.includes(platform as T)) found.add(platform as T)
    else console.warn(`${row}: unknown ${what} "${part}" in catalog`)
  }
  return known.filter((k) => found.has(k))
}

// One README table between <!-- name:start --> and <!-- name:end -->. Columns are found
// by header name, so a reordered or missing column fails loudly.
function table(md: string, name: string, columns: string[]) {
  const block = md.split(`<!-- ${name}:start -->`)[1].split(`<!-- ${name}:end -->`)[0]
  const cells = (line: string) => line.trim().replace(/^\||\|$/g, "").split("|").map((s) => s.trim())
  const [header, , ...lines] = block.split("\n").filter((l) => l.trim().startsWith("|"))
  const names = cells(header)
  const index = columns.map((column) => {
    const i = names.indexOf(column)
    if (i < 0) throw new Error(`README ${name} table has no "${column}" column`)
    return i
  })
  return lines.map((line) => {
    const c = cells(line)
    return index.map((i) => c[i] || "")
  })
}

function repoStats(repoCell: string): RepoStats {
  const repo = parseLink(repoCell).url
  return {
    repo,
    open: /^https:\/\/github\.com\//.test(repo), // open source = has a GitHub repo link
    date: "", // filled in live from GitHub
    created: "", // filled in live from GitHub
    stars: null, // filled in live from GitHub
    contributors: null, // filled in from github.json
  }
}

export function parseBrowsers(md: string): Browser[] {
  return table(md, "list", ["Browser", "Engine", "Platforms", "License", "Website", "GitHub"]).map(
    ([name, engine, platforms, license, site, repo]) => ({
      name,
      engine,
      families: familiesOf(engine),
      platforms: listOf(platforms, OSES, name, "platform"),
      appleSiliconOnly: platforms.split(",").some((part) => part.trim() === "macOS (Apple silicon)"),
      license: license || "Unknown",
      site: parseLink(site).url,
      ...repoStats(repo),
    }),
  )
}

export function parseExtensions(md: string): Extension[] {
  return table(md, "extensions", ["Extension", "Browser", "License", "Website", "GitHub"]).map(
    ([name, browsers, license, site, repo]) => ({
      name,
      browsers: listOf(browsers, EXTENSION_BROWSERS, name, "browser"),
      license: license || "Unknown",
      site: parseLink(site).url,
      ...repoStats(repo),
    }),
  )
}

export const BROWSERS = parseBrowsers(catalog)
export const EXTENSIONS = parseExtensions(catalog)

export function daysSince(date: string) {
  return Math.floor((NOW - new Date(date + "T00:00").getTime()) / DAY)
}

export function ago(date: string) {
  const d = daysSince(date)
  if (d < 1) return "今天"
  if (d < 2) return "昨天"
  if (d < 14) return `${d} 天前`
  if (d < 60) return `${Math.round(d / 7)} 周前`
  if (d < 365) return `${Math.round(d / 30)} 个月前`
  return `${Math.round(d / 365)} 年前`
}

export function short(n: number) {
  return n < 1000 ? String(n) : (n / 1000).toFixed(n < 10000 ? 1 : 0).replace(/\.0$/, "") + "k"
}

export function daysUntil(date: Date) {
  return Math.ceil((date.getTime() - NOW) / DAY)
}

// For GitHub repos, read stars, contributors, the latest push date ("Updated") and
// the repo creation date ("Created"). The build writes them for every repo to
// github.json (scripts/github-data.mjs), so visitors make no GitHub API calls.
// A repo missing from that file (a failed build fetch, or `pnpm dev` before the
// first build) is fetched live, one request per repo and without contributors, and cached for 6 hours to
// stay under GitHub's anonymous rate limit of 60 requests per hour.
// Entries without a public GitHub repo have no dates.
type Repo = { p: string; c: string; s: number; n?: number } // n: contributors, build only
type Cache = { t: number; d: Record<string, Repo> }
const KEY = "gh-repos-v3"

async function built(): Promise<Record<string, Repo>> {
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}github.json`, { cache: "no-cache" })
    if (!res.ok) return {}
    return ((await res.json()) as { d?: Record<string, Repo> }).d || {}
  } catch {
    return {}
  }
}

let bakedOnce: Promise<Record<string, Repo>> | undefined

export async function freshen<T extends RepoStats>(rows: T[]): Promise<T[]> {
  const baked = await (bakedOnce ??= built())
  let cache: Cache = { t: NOW, d: {} }
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "null") as Cache | null
    if (saved && NOW - saved.t < 6 * 3600 * 1000) cache = saved
  } catch {
    // no storage, fetch fresh
  }

  const next = await Promise.all(
    rows.map(async (r) => {
      const slug = r.repo.match(/^https:\/\/github\.com\/([^/]+\/[^/#?]+)/)?.[1]
      if (!slug) return r
      let v = baked[slug] || cache.d[slug]
      if (!v) {
        try {
          const res = await fetch(`https://api.github.com/repos/${slug}`)
          if (!res.ok) return r
          const j = await res.json()
          v = { p: (j.pushed_at || "").slice(0, 10), c: (j.created_at || "").slice(0, 10), s: j.stargazers_count }
          cache.d[slug] = v // failures are not cached, so they retry next visit
        } catch {
          return r
        }
      }
      return {
        ...r,
        date: v.p || r.date,
        created: v.c || r.created,
        stars: typeof v.s === "number" ? v.s : r.stars,
        contributors: typeof v.n === "number" ? v.n : r.contributors,
      }
    }),
  )

  try {
    localStorage.setItem(KEY, JSON.stringify(cache))
  } catch {
    // ignore
  }
  return next
}

// GitHub links. The deploy workflow passes the repo name in at build time, so this
// works on username.github.io/repo and on a custom domain.
function repoUrl() {
  if (__REPO__) return `https://github.com/${__REPO__}`
  const host = location.hostname
  if (host.endsWith(".github.io")) {
    return `https://github.com/${host.split(".")[0]}/${location.pathname.split("/")[1] || host}`
  }
  return "https://github.com/igorsyrbu/awesome-arc-alternatives"
}
export const REPO_URL = repoUrl()
