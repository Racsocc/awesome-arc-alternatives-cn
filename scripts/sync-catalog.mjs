import { readFile, writeFile } from "node:fs/promises"

const source = "https://raw.githubusercontent.com/igorsyrbu/awesome-arc-alternatives/main/README.md"
const catalogPath = new URL("../catalog.md", import.meta.url)
const readmePath = new URL("../README.md", import.meta.url)
const tables = [
  { name: "list", en: ["Browser", "Engine", "Platforms", "License", "Website", "GitHub"], zh: ["浏览器", "内核", "平台", "许可证", "官网", "GitHub"], min: 1 },
  { name: "extensions", en: ["Extension", "Browser", "License", "Website", "GitHub"], zh: ["扩展", "浏览器", "许可证", "官网", "GitHub"], min: 0 },
]

function markers(name) {
  return [`<!-- ${name}:start -->`, `<!-- ${name}:end -->`]
}

function sections(markdown, name) {
  const [start, end] = markers(name)
  const left = markdown.split(start)
  if (left.length !== 2 || left[0].includes(end)) throw new Error(`Invalid opening marker: ${name}`)
  const right = left[1].split(end)
  if (right.length !== 2) throw new Error(`Invalid closing marker: ${name}`)
  return [left[0] + start, right[0], end + right[1]]
}

function parse(text, { name, en, min }) {
  const lines = sections(text, name)[1].trim().split(/\r?\n/)
  if (lines.some((line) => !/^\|.*\|$/.test(line.trim()))) throw new Error(`Invalid table: ${name}`)
  const [header, divider, ...rows] = lines.map((line) => line.trim().slice(1, -1).split("|").map((cell) => cell.trim()))
  if (header.length !== en.length || !en.every((key) => header.includes(key)) ||
      divider?.length !== en.length || !divider.every((cell) => /^:?-{3,}:?$/.test(cell)) ||
      rows.length < min) throw new Error(`Invalid table header or row count: ${name}`)

  const seen = new Set()
  return rows.map((row) => {
    const cells = en.map((key) => row[header.indexOf(key)])
    if (row.length !== en.length || cells.some((cell) => !cell || /[<>`\\]/.test(cell)) ||
        seen.has(cells[0].toLowerCase())) throw new Error(`Invalid or duplicate row: ${name} / ${row[0]}`)
    seen.add(cells[0].toLowerCase())
    for (const cell of cells.slice(-2)) {
      if (cell === "—") continue
      const match = /^\[[^[\]]+\]\((https?:\/\/[^\s()]+)\)$/.exec(cell)
      if (!match) throw new Error(`Invalid link in ${name} / ${cells[0]}`)
      const url = new URL(match[1])
      if (url.username || url.password) throw new Error(`Credentials in link: ${name} / ${cells[0]}`)
    }
    return cells
  })
}

function render(header, rows) {
  const line = (cells) => `| ${cells.join(" | ")} |`
  return [line(header), line(header.map(() => "---")), ...rows.map(line)].join("\n")
}

const [, , option, file] = process.argv
if (option && (option !== "--from" || !file)) throw new Error("Usage: node scripts/sync-catalog.mjs [--from README.md]")
const upstream = option
  ? await readFile(file, "utf8")
  : await fetch(source, { signal: AbortSignal.timeout(30_000), redirect: "error" }).then((response) => {
      if (!response.ok) throw new Error(`Upstream returned HTTP ${response.status}`)
      return response.text()
    })

let readme = await readFile(readmePath, "utf8")
const next = tables.map((schema) => {
  const rows = parse(upstream, schema)
  const zhRows = rows.map((row) => row.map((cell, i) => {
    if (schema.en[i] === "License") return cell === "Closed" ? "闭源" : cell === "Unknown" ? "未知" : cell
    if (schema.en[i] === "Engine") return cell.replace(/\bfork\b/g, "分支").replace(/\bunconfirmed\b/g, "未确认")
    return cell
  }))
  const [before, , after] = sections(readme, schema.name)
  readme = `${before}\n${render(schema.zh, zhRows)}\n${after}`
  const [start, end] = markers(schema.name)
  console.log(`${schema.name}: ${rows.length} entries`)
  return `${start}\n${render(schema.en, rows)}\n${end}\n`
})

await writeFile(catalogPath, next.join("\n"))
await writeFile(readmePath, readme)
