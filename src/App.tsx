import { useEffect, useMemo, useState } from "react"
import { ArrowDown, ArrowUp, Code, Globe, Moon, Search, Sun, Users } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Toggle } from "@/components/ui/toggle"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import {
  BROWSERS,
  ENGINES,
  EXTENSIONS,
  EXTENSION_BROWSERS,
  NOW,
  OSES,
  REPO_URL,
  ago,
  daysSince,
  daysUntil,
  freshen,
  short,
  type Browser,
  type Extension,
  type ExtensionBrowser,
  type Family,
  type OS,
} from "@/lib/browsers"
import logo from "@/assets/logo.png"
import { cn } from "@/lib/utils"

type Dir = "asc" | "desc"
type Column<K extends string> = { key: K; label: string; first: Dir }
type Sort<K extends string> = { key: K; dir: Dir }

type SortKey = "name" | "engine" | "license" | "stars" | "contributors" | "date" | "created"
const COLUMNS: Column<SortKey>[] = [
  { key: "name", label: "浏览器", first: "asc" },
  { key: "engine", label: "内核", first: "asc" },
  { key: "license", label: "许可证", first: "asc" },
  { key: "stars", label: "星标", first: "desc" },
  { key: "contributors", label: "贡献者", first: "desc" },
  { key: "created", label: "创建时间", first: "desc" },
  { key: "date", label: "最近更新", first: "desc" },
]

// Desktop: data columns followed by icons and selection. Phones: stacked rows.
const ROW =
  "grid grid-cols-[1fr_auto] gap-x-3 gap-y-1.5 px-1 py-4 md:grid-cols-[minmax(0,1.25fr)_minmax(0,1.1fr)_minmax(0,0.8fr)_56px_72px_minmax(0,0.9fr)_minmax(0,0.9fr)_70px_44px] md:grid-rows-[auto_auto] md:gap-x-3 md:gap-y-0 md:px-2 md:py-3.5"

type ExtensionSortKey = "name" | "browser" | "license" | "stars" | "contributors" | "date" | "created"
const EXTENSION_COLUMNS: Column<ExtensionSortKey>[] = [
  { key: "name", label: "扩展", first: "asc" },
  { key: "browser", label: "浏览器", first: "asc" },
  ...COLUMNS.filter((column) => column.key !== "name" && column.key !== "engine")
    .map(({ key, label, first }) => ({ key: key as ExtensionSortKey, label, first })),
]

// Same columns as ROW, one line per row on desktop. Phones: name and date, then the
// details, then the links.
const EXTENSION_ROW =
  "grid grid-cols-[1fr_auto] gap-x-3 gap-y-1.5 px-1 py-4 md:grid-cols-[minmax(0,1.25fr)_minmax(0,1.1fr)_minmax(0,0.8fr)_56px_72px_minmax(0,0.9fr)_minmax(0,0.9fr)_70px] md:gap-x-3 md:gap-y-0 md:px-2 md:py-3.5"

type ListKind = "browsers" | "extensions"
const LISTS: { value: ListKind; label: string }[] = [
  { value: "browsers", label: "浏览器" },
  { value: "extensions", label: "扩展" },
]

const UPSTREAM = "https://github.com/igorsyrbu/awesome-arc-alternatives"
const engineLabel = (value: string) => value.replace(/\bfork\b/g, "分支").replace(/\bunconfirmed\b/g, "未确认")
const licenseLabel = (value: string) => value === "Closed" ? "闭源" : value === "Unknown" ? "未知" : value
const familyLabel = (value: Family) => value === "Mixed" ? "混合" : value === "Other" ? "其他" : value

const ARC_END = new Date(2026, 11, 22)
const TIMELINE = [
  { date: "2026-10-22", label: "10 月 22 日", text: "停止注册 Arc 账号" },
  { date: "2026-11-23", label: "11 月 23 日", text: "Arc Search 停用 AI 功能，停止同步" },
  { date: "2026-12-22", label: "12 月 22 日", text: "Arc 停止运行，账号将在 30 天内删除", final: true },
]

export default function App() {
  const [browsers, setBrowsers] = useState<Browser[]>(BROWSERS)
  const [extensions, setExtensions] = useState<Extension[]>(EXTENSIONS)
  const [loaded, setLoaded] = useState(false) // GitHub stars and dates are in
  useEffect(() => {
    // One after the other: both write the same GitHub cache in localStorage.
    freshen(BROWSERS)
      .then((nextBrowsers) => {
        setBrowsers(nextBrowsers)
        return freshen(EXTENSIONS)
      })
      .then((nextExtensions) => {
        setExtensions(nextExtensions)
        setLoaded(true)
      })
  }, [])

  return (
    <div className="mx-auto max-w-[1280px] px-4 md:px-8">
      <Header />
      <Hero rows={browsers} loaded={loaded} extensions={extensions.length} />
      <Lists browsers={browsers} extensions={extensions} loaded={loaded} />
      <footer className="flex flex-wrap justify-between gap-x-6 gap-y-2 border-t pt-8 pb-12 text-[13px] text-muted-foreground">
        <span>
          漏收了浏览器或扩展，或者有信息过时了？{" "}
          <a className="text-foreground underline underline-offset-2" href={`${UPSTREAM}/blob/main/CONTRIBUTING.md`}>
            向上游提交更新
          </a>
        </span>
        <span>
          <a className="text-foreground underline underline-offset-2" href={UPSTREAM}>上游项目</a>
          {" · 与 The Browser Company 无关联 · "}
          <a className="text-foreground underline underline-offset-2" href={`${REPO_URL}/blob/main/LICENSE`}>
            CC0
          </a>
        </span>
      </footer>
    </div>
  )
}

function Header() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"))
  function toggleTheme() {
    const next = !dark
    document.documentElement.classList.toggle("dark", next)
    try {
      localStorage.setItem("theme", next ? "dark" : "light")
    } catch {
      // ignore
    }
    setDark(next)
  }

  return (
    <header className="flex items-center justify-between gap-3 py-[18px]">
      <a href="./" className="flex min-w-0 items-center gap-2.5 leading-tight font-medium">
        <Logo />
        Arc 替代浏览器清单
      </a>
      <nav className="flex items-center gap-2">
        <Button variant="outline" asChild className="text-label max-sm:size-9 max-sm:px-0">
          <a href={REPO_URL} aria-label="GitHub">
            <GitHubIcon />
            <span className="max-sm:hidden">GitHub</span>
          </a>
        </Button>
        <Button
          variant="outline"
          size="icon"
          className="text-label"
          onClick={toggleTheme}
          aria-label="切换浅色或深色主题"
          title="切换主题"
        >
          {dark ? <Moon /> : <Sun />}
        </Button>
      </nav>
    </header>
  )
}

function Hero({ rows, loaded, extensions }: { rows: Browser[]; loaded: boolean; extensions: number }) {
  const left = daysUntil(ARC_END)
  const stats = [
    { label: "浏览器", value: rows.length },
    { label: "扩展", value: extensions },
    { label: "近 31 天有更新", value: loaded ? rows.filter((r) => r.date && daysSince(r.date) <= 31).length : "–" },
    { label: "开源", value: rows.filter((r) => r.open).length },
  ]

  return (
    <div className="pt-3 pb-5 md:pt-5 md:pb-6">
      <p className="mb-4 inline-flex items-center gap-2 rounded-full border bg-card py-1.5 pr-3 pl-2.5 text-[13px] text-muted-foreground">
        <span className="size-2 rounded-full bg-brand animate-pulse-ring" />
        {left > 0 ? (
          <span>
            距 Arc 停止运行还有{" "}
            <b className="font-medium text-foreground tabular-nums">
              {left} 天
            </b>{" "}
            · 2026 年 12 月 22 日
          </span>
        ) : (
          <span>
            Arc 已于 <b className="font-medium text-foreground">2026 年 12 月 22 日</b> 停止运行
          </span>
        )}
      </p>
      <h1 className="text-[clamp(40px,7vw,68px)] leading-[1.02] font-semibold tracking-[-0.04em]">
        告别 <span className="text-gradient">Arc</span> 之后
      </h1>
      <p className="mt-[18px] max-w-[56ch] text-lg text-pretty text-muted-foreground">
        The Browser Company 即将停用 Arc。
        <br />
        这份社区清单收录了延续垂直标签页、空间和命令栏等设计的浏览器，帮你找到下一款。
      </p>

      <dl className="mt-7 grid grid-cols-2 gap-x-6 gap-y-3 sm:flex sm:flex-wrap sm:gap-x-9 sm:gap-y-2">
        {stats.map((s) => (
          <div key={s.label} className="flex flex-col-reverse">
            <dt className="text-[13px] text-muted-foreground">{s.label}</dt>
            <dd className="font-mono text-[28px] leading-tight font-medium tracking-tight tabular-nums">{s.value}</dd>
          </div>
        ))}
      </dl>

      <Timeline />
    </div>
  )
}

function Timeline() {
  const times = TIMELINE.map((t) => new Date(t.date + "T00:00").getTime())
  // Last milestone already reached, and how far we are towards the next one (0..1).
  const last = times.filter((t) => t <= NOW).length - 1
  const showNow = last < times.length - 1
  const from = Math.max(last, 0)
  const frac = last < 0 ? 0 : (NOW - times[from]) / (times[from + 1] - times[from])
  const nowPct = ((from + frac) / times.length) * 100
  const today = new Date(NOW).toLocaleDateString("zh-CN", { month: "long", day: "numeric" })

  // The "you are here" dot. Desktop: floats over the horizontal line at nowPct.
  // Phones: sits inside the last reached milestone, frac of the way down to the next
  // milestone's dot (each item's height is exactly the gap between two dots).
  const dot = (
    <span
      tabIndex={0}
      role="img"
      aria-label={`今天，${today}`}
      className="group absolute -left-[7px] size-[13px] cursor-default rounded-full outline-none before:absolute before:-inset-2.5 before:content-[''] focus-visible:ring-2 focus-visible:ring-ring md:left-0 md:-translate-x-1/2 md:-translate-y-1/2"
      // Kept 10px (centre to centre) from either milestone dot so it never hides one.
      style={{ top: `clamp(13px, calc(3px + ${frac * 100}%), calc(100% - 7px))` }}
    >
      <span className="block size-full rounded-full border-2 border-background bg-warn [--pulse-color:var(--warn)] animate-pulse-ring" />
      <span className="pointer-events-none absolute top-1/2 left-full z-10 ml-3 -translate-y-1/2 rounded-md bg-foreground px-2 py-0.5 text-[11px] leading-5 font-medium whitespace-nowrap text-background opacity-0 transition-opacity group-hover:opacity-100 group-focus:opacity-100 md:top-auto md:bottom-full md:left-1/2 md:mb-2.5 md:ml-0 md:-translate-x-1/2 md:translate-y-0">
        今天 · {today}
        <span className="absolute top-1/2 right-full size-1.5 translate-x-1/2 -translate-y-1/2 rotate-45 bg-foreground md:top-full md:right-auto md:left-1/2 md:-translate-x-1/2 md:-translate-y-1/2" />
      </span>
    </span>
  )

  const items = TIMELINE.map((t, i) => {
    const past = times[i] <= NOW
    return (
      <li
        key={t.date}
        className={cn(
          "relative pb-4 pl-[18px] text-sm text-muted-foreground md:pt-3.5 md:pr-4 md:pb-0 md:pl-0",
          showNow && i === from && "pb-12", // phones: room for the dot to move along this stretch
        )}
      >
        <span
          className={cn(
            "absolute top-1.5 -left-1 size-[7px] rounded-full bg-faint md:-top-1 md:left-0",
            past && "bg-foreground",
            t.final && "bg-brand",
          )}
        />
        <time className="mb-0.5 block font-mono text-[13px] font-medium text-foreground">{t.label}</time>
        {t.text}
        {showNow && i === from && <span className="md:hidden">{dot}</span>}
      </li>
    )
  })

  const now = showNow && (
    <li
      key="now"
      className="absolute top-0 left-(--now) hidden h-0 w-0 md:block [&>span]:top-[-0.5px]!"
      style={{ "--now": `${nowPct}%` } as React.CSSProperties}
    >
      {dot}
    </li>
  )

  return (
    <ol className="relative mt-11 ml-[3px] grid border-l md:ml-0 md:grid-cols-3 md:border-t md:border-l-0">
      {items}
      {now}
    </ol>
  )
}

function Lists({ browsers, extensions, loaded }: { browsers: Browser[]; extensions: Extension[]; loaded: boolean }) {
  const fromHash = (): ListKind => (location.hash === "#extensions" ? "extensions" : "browsers")
  const [kind, setKind] = useState<ListKind>(fromHash)
  useEffect(() => {
    const onHash = () => setKind(fromHash())
    addEventListener("hashchange", onHash)
    return () => removeEventListener("hashchange", onHash)
  }, [])

  function show(next: ListKind) {
    setKind(next)
    history.replaceState(null, "", next === "extensions" ? "#extensions" : location.pathname + location.search)
  }

  return (
    <section className="pt-6 pb-10">
      <div role="tablist" aria-label="清单分类" className="mb-4 flex gap-6 border-b">
        {LISTS.map((t) => {
          const on = kind === t.value
          return (
            <button
              key={t.value}
              id={`tab-${t.value}`}
              type="button"
              role="tab"
              aria-selected={on}
              aria-controls={`panel-${t.value}`}
              onClick={() => show(t.value)}
              className={cn(
                "-mb-px border-b-2 border-transparent pb-2.5 text-[22px] font-semibold tracking-tight text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
                on && "border-brand text-foreground",
              )}
            >
              {t.label}
            </button>
          )
        })}
      </div>
      {/* At least a screen tall, so switching to the shorter list doesn't shrink the page
          and make the browser scroll (the tabs would jump). */}
      <div role="tabpanel" id={`panel-${kind}`} aria-labelledby={`tab-${kind}`} className="min-h-svh">
        {kind === "browsers" ? (
          <BrowserList rows={browsers} loaded={loaded} />
        ) : (
          <ExtensionList rows={extensions} loaded={loaded} />
        )}
      </div>
    </section>
  )
}

function BrowserList({ rows, loaded }: { rows: Browser[]; loaded: boolean }) {
  const [q, setQ] = useState("")
  const [engines, setEngines] = useState<string[]>([])
  const [platforms, setPlatforms] = useState<string[]>([])
  const [openOnly, setOpenOnly] = useState(false)
  const [sort, setSort] = useState<Sort<SortKey>>({ key: "name", dir: "asc" })
  const [{ names: selected, only: selectedOnly }, setSelection] = useState(() => ({
    names: new Set<string>(),
    only: false,
  }))

  function select(name: string, checked: boolean) {
    setSelection(({ names, only }) => {
      const next = new Set(names)
      if (checked) next.add(name)
      else next.delete(name)
      return { names: next, only: only && next.size > 0 }
    })
  }

  const shown = useMemo(() => {
    if (selectedOnly) return sortRows(rows.filter((r) => selected.has(r.name)), (r) => r[sort.key], sort.dir)

    const needle = q.trim().toLowerCase()
    const matching = rows.filter(
      (r) =>
        engines.every((engine) => r.families.includes(engine as Family)) &&
        platforms.every((platform) => r.platforms.includes(platform as OS)) &&
        (!openOnly || r.open) &&
        (!needle || `${r.name} ${r.engine} ${engineLabel(r.engine)} ${r.license} ${licenseLabel(r.license)} ${r.platforms.join(" ")}`.toLowerCase().includes(needle)),
    )
    return sortRows(matching, (r) => r[sort.key], sort.dir)
  }, [rows, q, engines, platforms, openOnly, sort, selectedOnly, selected])

  const engineCount = (f: string) => rows.filter((r) => r.families.includes(f as Family)).length
  const platformCount = (os: string) => rows.filter((r) => r.platforms.includes(os as OS)).length

  return (
    <>
      <p className="mb-5 max-w-[78ch] text-sm text-muted-foreground">
        按创建时间排序可以找到新项目；最近更新指 GitHub 仓库上次推送的时间。「暂无数据」表示没有可用的公开仓库数据。
        贡献者只统计有提交的 GitHub 账号，不含机器人。平台列显示浏览器支持或已公布支持的系统。
      </p>

      <fieldset disabled={selectedOnly} className="mb-4 flex min-w-0 flex-col gap-2.5 disabled:opacity-50">
        <legend className="sr-only">筛选</legend>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-0 flex-[1_1_220px]">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="搜索浏览器"
              aria-label="搜索浏览器、内核或平台"
              className="bg-card pl-9 placeholder:text-muted-foreground"
            />
          </div>

          <Toggle
            variant="outline"
            pressed={openOnly}
            onPressedChange={setOpenOnly}
            className="bg-card px-3 text-label data-[state=on]:text-foreground"
          >
            仅看开源
          </Toggle>
        </div>

        <FilterGroup
          multiple
          label="内核"
          value={engines}
          onChange={setEngines}
          options={[
            { value: "all", label: "全部", count: rows.length },
            ...ENGINES.filter((f) => engineCount(f) > 0).map((f) => ({ value: f, label: familyLabel(f), count: engineCount(f) })),
          ]}
        />

        <FilterGroup
          multiple
          label="平台"
          value={platforms}
          onChange={setPlatforms}
          options={[
            { value: "all", label: "全部", count: rows.length },
            ...OSES.filter((os) => platformCount(os) > 0).map((os) => ({
              value: os,
              label: os,
              count: platformCount(os),
            })),
          ]}
        />
      </fieldset>

      <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2" role="group" aria-label="浏览器对比">
        <span className="text-sm text-muted-foreground" aria-live="polite">已选 {selected.size} 款</span>
        <Toggle
          variant="outline"
          size="sm"
          pressed={selectedOnly}
          disabled={selected.size === 0}
          onPressedChange={(only) => setSelection((current) => ({ ...current, only }))}
        >
          只看已选
        </Toggle>
        {selected.size > 0 && (
          <Button variant="ghost" size="xs" onClick={() => setSelection({ names: new Set(), only: false })}>
            清空已选
          </Button>
        )}
        <span className="min-w-0 text-xs text-muted-foreground">
          {selectedOnly ? "原筛选已暂停，退出后恢复。" : "内核与平台可多选，结果需满足全部选项。"}
        </span>
      </div>

      <div className="border-t" aria-live="polite">
        <SortHeader columns={COLUMNS} sort={sort} onSort={setSort} row={ROW} compare />

        {shown.map((r) => (
          <Row key={r.name} r={r} loaded={loaded} selected={selected.has(r.name)} onSelect={select} />
        ))}
        {!shown.length && <div className="px-2 py-10 text-center text-muted-foreground">没有符合条件的浏览器。</div>}
      </div>
    </>
  )
}

type FilterGroupProps = {
  label: string
  options: { value: string; label: string; count: number }[]
} & (
  | { multiple: true; value: string[]; onChange: (value: string[]) => void }
  | { multiple?: false; value: string; onChange: (value: string) => void }
)

function FilterGroup(props: FilterGroupProps) {
  const { label, options } = props
  const shared = {
    spacing: 0.5,
    "aria-label": label,
    className: "w-max rounded-[10px] border border-input bg-card p-[3px]",
    children: options.map((o) => (
      <ToggleGroupItem
        key={o.value}
        value={o.value}
        className="h-7 gap-1.5 rounded-[7px] px-2.5 font-normal text-label hover:bg-muted hover:text-foreground data-[state=on]:bg-accent data-[state=on]:font-medium data-[state=on]:text-foreground"
      >
        {o.label}
        <span className="font-mono text-xs text-muted-foreground">{o.count}</span>
      </ToggleGroupItem>
    )),
  }
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <span className="w-14 flex-none text-[10px] font-medium tracking-[0.07em] text-muted-foreground uppercase">
        {label}
      </span>
      <div className="scrollbar-none min-w-0 flex-1 overflow-x-auto">
        {props.multiple ? (
          <ToggleGroup
            {...shared}
            type="multiple"
            value={props.value.length ? props.value : ["all"]}
            onValueChange={(next) => {
              // "all" is the placeholder for an empty selection, not an additional filter.
              props.onChange(props.value.length && next.includes("all") ? [] : next.filter((v) => v !== "all"))
            }}
          />
        ) : (
          <ToggleGroup {...shared} type="single" value={props.value} onValueChange={(v) => v && props.onChange(v)} />
        )}
      </div>
    </div>
  )
}

function Row({ r, loaded, selected, onSelect }: {
  r: Browser
  loaded: boolean
  selected: boolean
  onSelect: (name: string, checked: boolean) => void
}) {
  const checking = !loaded && /github\.com/.test(r.repo)
  return (
    <div className={cn(ROW, "border-b hover:bg-muted md:items-center")}>
      <div className="col-start-1 row-start-1 min-w-0">
        <span className="font-semibold tracking-[-0.01em]">{r.name}</span>
      </div>

      <div
        className="col-span-full row-start-2 min-w-0 text-xs text-muted-foreground md:col-span-1 md:col-start-1 md:row-start-2 md:mt-0.5"
      >
        {r.platforms.length ? (
          <ul className="flex flex-wrap gap-x-1.5">
            {r.platforms.map((os) => (
              <li key={os} className="whitespace-nowrap not-last:after:ml-1.5 not-last:after:content-['·']">
                {os === "macOS" && r.appleSiliconOnly ? "macOS（Apple 芯片）" : os}
              </li>
            ))}
          </ul>
        ) : (
          <span className="text-faint">—</span>
        )}
      </div>

      {/* Phones: engine, license, stars and contributors share one line under the platforms. */}
      <div className="col-span-full row-start-3 flex flex-wrap gap-x-3 gap-y-0.5 md:contents">
        <div className="text-sm text-muted-foreground md:col-start-2 md:row-span-2 md:row-start-1">{engineLabel(r.engine)}</div>

        <div className="font-mono text-[13px] text-muted-foreground md:col-start-3 md:row-span-2 md:row-start-1">
          {licenseLabel(r.license)}
        </div>

        <div
          className={cn(
            "font-mono text-[13px] whitespace-nowrap text-muted-foreground tabular-nums md:col-start-4 md:row-span-2 md:row-start-1",
            r.stars == null && "hidden md:block",
          )}
          title={r.stars != null ? `${r.stars.toLocaleString("zh-CN")} 个 GitHub 星标` : undefined}
        >
          {r.stars == null ? (
            "–"
          ) : (
            <>
              <span className="text-base leading-none" aria-hidden="true">★</span> {short(r.stars)}
            </>
          )}
        </div>

        <div
          className={cn(
            "inline-flex items-center gap-1 font-mono text-[13px] whitespace-nowrap text-muted-foreground tabular-nums md:col-start-5 md:row-span-2 md:row-start-1",
            r.contributors == null && "hidden md:inline-flex",
          )}
          title={r.contributors != null ? `${r.contributors.toLocaleString("zh-CN")} 位贡献者` : undefined}
        >
          {r.contributors == null ? (
            "–"
          ) : (
            <>
              <Users className="size-3.5" aria-hidden="true" />
              {short(r.contributors)}
            </>
          )}
        </div>

        <div
          className={cn(
            "text-sm text-muted-foreground md:col-start-6 md:row-span-2 md:row-start-1 md:text-foreground",
            !checking && !r.created && "hidden md:block",
          )}
          title={r.created || undefined}
        >
          {checking ? (
            <span className="text-muted-foreground">查询中…</span>
          ) : r.created ? (
            <>
              <span className="md:hidden">创建于 </span>
              {ago(r.created)}
            </>
          ) : (
            <span className="text-faint">暂无数据</span>
          )}
        </div>
      </div>

      <div
        className="col-start-2 row-start-1 text-right text-[13px] text-muted-foreground md:col-start-7 md:row-span-2 md:row-start-1 md:text-left md:text-sm md:text-foreground"
        title={r.date || undefined}
      >
        {checking ? (
          <span className="text-muted-foreground">查询中…</span>
        ) : r.date ? (
          ago(r.date)
        ) : (
          <span className="text-faint">暂无数据</span>
        )}
      </div>

      <div className="col-start-1 row-start-4 mt-1 flex gap-1 md:col-start-8 md:row-span-2 md:row-start-1 md:mt-0 md:justify-end">
        <RowLinks entry={r} />
      </div>
      <label className="col-start-2 row-start-4 mt-1 inline-flex min-h-8 cursor-pointer items-center justify-end gap-1.5 justify-self-end text-xs text-muted-foreground md:col-start-9 md:row-span-2 md:row-start-1 md:mt-0 md:w-full md:justify-center">
        <input
          type="checkbox"
          aria-label={`${r.name} 加入对比`}
          checked={selected}
          onChange={(e) => onSelect(r.name, e.currentTarget.checked)}
          className="size-4 cursor-pointer accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        />
        <span className="md:hidden">对比</span>
      </label>
    </div>
  )
}

function sortRows<T extends { name: string }>(rows: T[], value: (r: T) => string | number | null, dir: Dir) {
  const d = dir === "asc" ? 1 : -1
  return [...rows].sort((a, b) => {
    const x = value(a)
    const y = value(b)
    const noX = x == null || x === ""
    const noY = y == null || y === ""
    if (noX !== noY) return noX ? 1 : -1 // empty values always go last
    if (!noX && x !== y) {
      return (typeof x === "number" ? x - (y as number) : String(x).localeCompare(String(y))) * d
    }
    return a.name.localeCompare(b.name)
  })
}

function SortHeader<K extends string>({
  columns,
  sort,
  onSort,
  row,
  compare = false,
}: {
  columns: Column<K>[]
  sort: Sort<K>
  onSort: (next: Sort<K>) => void
  row: string
  compare?: boolean
}) {
  return (
    <div
      role="group"
      aria-label="按列排序"
      className={cn(
        row,
        "scrollbar-none sticky top-0 z-10 flex gap-[18px] overflow-x-auto border-b bg-background/88 py-0 backdrop-blur-md md:grid md:items-center md:py-0",
      )}
    >
      <span className="self-center text-xs text-faint md:hidden">排序</span>
      {columns.map((c) => {
        const on = sort.key === c.key
        return (
          <button
            key={c.key}
            type="button"
            onClick={() => onSort(on ? { key: c.key, dir: sort.dir === "asc" ? "desc" : "asc" } : { key: c.key, dir: c.first })}
            aria-label={`按${c.label}排序${on ? `，当前${sort.dir === "asc" ? "升序" : "降序"}` : ""}`}
            className={cn(
              "inline-flex flex-none cursor-pointer items-center gap-1 rounded py-3 whitespace-nowrap text-xs font-medium tracking-[0.06em] text-muted-foreground uppercase outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
              on && "text-foreground",
            )}
          >
            {c.label}
            <span className="w-[1em]">
              {on && (sort.dir === "asc" ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />)}
            </span>
          </button>
        )
      })}
      <div className="hidden md:block" />
      {compare && <span className="hidden text-center text-xs font-medium text-muted-foreground md:block">对比</span>}
    </div>
  )
}

function ExtensionList({ rows, loaded }: { rows: Extension[]; loaded: boolean }) {
  const [q, setQ] = useState("")
  const [browser, setBrowser] = useState("all")
  const [openOnly, setOpenOnly] = useState(false)
  const [sort, setSort] = useState<Sort<ExtensionSortKey>>({ key: "name", dir: "asc" })

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase()
    const matching = rows.filter(
      (r) =>
        (browser === "all" || r.browsers.includes(browser as ExtensionBrowser)) &&
        (!openOnly || r.open) &&
        (!needle || `${r.name} ${r.license} ${licenseLabel(r.license)} ${r.browsers.join(" ")}`.toLowerCase().includes(needle)),
    )
    return sortRows(matching, (r) => (sort.key === "browser" ? r.browsers.join(", ") : r[sort.key]), sort.dir)
  }, [rows, q, browser, openOnly, sort])

  const browserCount = (b: ExtensionBrowser) => rows.filter((r) => r.browsers.includes(b)).length

  return (
    <>
      <p className="mb-5 max-w-[78ch] text-sm text-muted-foreground">
        还没打算换浏览器？这些扩展能把 Arc 的一些用法带到你现有的浏览器。「浏览器」列标出可安装的平台，
        创建时间、最近更新和贡献者的含义与浏览器清单相同。
      </p>

      <div className="mb-4 flex flex-col gap-2.5" role="group" aria-label="筛选">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-0 flex-[1_1_220px]">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="搜索扩展"
              aria-label="搜索扩展或支持的浏览器"
              className="bg-card pl-9 placeholder:text-muted-foreground"
            />
          </div>

          <Toggle
            variant="outline"
            pressed={openOnly}
            onPressedChange={setOpenOnly}
            className="bg-card px-3 text-label data-[state=on]:text-foreground"
          >
            仅看开源
          </Toggle>
        </div>

        <FilterGroup
          label="浏览器"
          value={browser}
          onChange={setBrowser}
          options={[
            { value: "all", label: "全部", count: rows.length },
            ...EXTENSION_BROWSERS.filter((b) => browserCount(b) > 0).map((b) => ({
              value: b,
              label: b,
              count: browserCount(b),
            })),
          ]}
        />
      </div>

      <div className="border-t" aria-live="polite">
        <SortHeader columns={EXTENSION_COLUMNS} sort={sort} onSort={setSort} row={EXTENSION_ROW} />

        {shown.map((r) => (
          <ExtensionRow key={r.name} r={r} loaded={loaded} />
        ))}
        {!shown.length && (
          <div className="px-2 py-10 text-center text-muted-foreground">
            {rows.length ? (
              "没有符合条件的扩展。"
            ) : (
              <>
                暂未收录扩展。{" "}
                <a className="text-foreground underline underline-offset-2" href={`${UPSTREAM}/blob/main/CONTRIBUTING.md#add-an-extension`}>
                  向上游推荐扩展
                </a>
              </>
            )}
          </div>
        )}
      </div>
    </>
  )
}

function ExtensionRow({ r, loaded }: { r: Extension; loaded: boolean }) {
  const checking = !loaded && /github\.com/.test(r.repo)
  return (
    <div className={cn(EXTENSION_ROW, "border-b hover:bg-muted md:items-center")}>
      <div className="col-start-1 row-start-1 min-w-0 font-semibold tracking-[-0.01em]">{r.name}</div>

      {/* Phones: browser, license, stars, contributors and created share one line. */}
      <div className="col-span-full row-start-2 flex flex-wrap gap-x-3 gap-y-0.5 md:contents">
        <div className="text-sm text-muted-foreground md:col-start-2 md:row-start-1">
          {r.browsers.length ? r.browsers.join(", ") : <span className="text-faint">—</span>}
        </div>

        <div className="font-mono text-[13px] text-muted-foreground md:col-start-3 md:row-start-1">{licenseLabel(r.license)}</div>

        <div
          className={cn(
            "font-mono text-[13px] whitespace-nowrap text-muted-foreground tabular-nums md:col-start-4 md:row-start-1",
            r.stars == null && "hidden md:block",
          )}
          title={r.stars != null ? `${r.stars.toLocaleString("zh-CN")} 个 GitHub 星标` : undefined}
        >
          {r.stars == null ? (
            "–"
          ) : (
            <>
              <span className="text-base leading-none" aria-hidden="true">★</span> {short(r.stars)}
            </>
          )}
        </div>

        <div
          className={cn(
            "inline-flex items-center gap-1 font-mono text-[13px] whitespace-nowrap text-muted-foreground tabular-nums md:col-start-5 md:row-start-1",
            r.contributors == null && "hidden md:inline-flex",
          )}
          title={r.contributors != null ? `${r.contributors.toLocaleString("zh-CN")} 位贡献者` : undefined}
        >
          {r.contributors == null ? (
            "–"
          ) : (
            <>
              <Users className="size-3.5" aria-hidden="true" />
              {short(r.contributors)}
            </>
          )}
        </div>

        <div
          className={cn(
            "text-sm text-muted-foreground md:col-start-6 md:row-start-1 md:text-foreground",
            !checking && !r.created && "hidden md:block",
          )}
          title={r.created || undefined}
        >
          {checking ? (
            <span className="text-muted-foreground">查询中…</span>
          ) : r.created ? (
            <>
              <span className="md:hidden">创建于 </span>
              {ago(r.created)}
            </>
          ) : (
            <span className="text-faint">暂无数据</span>
          )}
        </div>
      </div>

      <div
        className="col-start-2 row-start-1 text-right text-[13px] text-muted-foreground md:col-start-7 md:text-left md:text-sm md:text-foreground"
        title={r.date || undefined}
      >
        {checking ? (
          <span className="text-muted-foreground">查询中…</span>
        ) : r.date ? (
          ago(r.date)
        ) : (
          <span className="text-faint">暂无数据</span>
        )}
      </div>

      <div className="col-span-full row-start-3 mt-1 flex gap-1 empty:hidden md:col-span-1 md:col-start-8 md:row-start-1 md:mt-0 md:justify-end">
        <RowLinks entry={r} />
      </div>
    </div>
  )
}

function RowLinks({ entry }: { entry: { name: string; site: string; repo: string } }) {
  const github = entry.repo.startsWith("https://github.com/")
  return (
    <>
      {entry.site && <IconLink href={entry.site} label={`${entry.name} 官网`} icon={Globe} />}
      {entry.repo && <IconLink href={entry.repo} label={`${entry.name} ${github ? "GitHub" : "源码"}`} icon={github ? GitHubIcon : Code} />}
    </>
  )
}

function IconLink({ href, label, icon: Icon }: { href: string; label: string; icon: typeof Globe | typeof GitHubIcon }) {
  return (
    <Button variant="ghost" size="icon-sm" asChild>
      <a href={href} target="_blank" rel="noopener" aria-label={label} title={label}>
        <Icon aria-hidden="true" />
      </a>
    </Button>
  )
}

function Logo() {
  return <img src={logo} alt="" className="size-8" />
}

function GitHubIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z" />
    </svg>
  )
}
