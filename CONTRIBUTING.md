# Contributing

The list is two tables in [README.md](README.md): browsers between the `<!-- list:start -->` and `<!-- list:end -->` markers, extensions between `<!-- extensions:start -->` and `<!-- extensions:end -->`. The web page is built from those tables, so there is nothing else to update.

## Add a browser

Add one row, in alphabetical order:

```md
| Name | Engine | Platforms | License | [example.com](https://example.com) | [owner/repo](https://github.com/owner/repo) |
```

- **Browser:** the plain name, no link.
- **Engine:** `Chromium`, `WebKit`, `Firefox (Gecko)`, or a mix. Add detail in brackets, like `Chromium (Electron)`. Write `(likely)` or `(unconfirmed)` when the project does not say.
- **Platforms:** where the browser runs, as stated on its website or GitHub repo, comma-separated: `Windows`, `macOS`, `Linux`, `iOS` or `Android`, in any order; the page lists macOS first. A browser can support more than one. iOS covers iPhone and iPad. Write `—` if neither the website nor the repo names a platform.
- **License:** plain text, like `MIT` or `GPL-3.0`. Use `Closed` for closed source, or `Unknown` if you can't tell.
- **Website:** link to the official website. Write `—` if there is none.
- **GitHub:** link to the GitHub repo, written as `owner/repo`. Write `—` if there is no public repo. Only browsers with a GitHub link count as open source on the page.

Write `—` in any cell with no data. Keep all six `|` separators in every row.

## Add an extension

For people who stay on their current browser and want Arc habits there. Add one row to the Extensions table, in alphabetical order:

```md
| Name | Chrome, Firefox | License | [example.com](https://example.com) | [owner/repo](https://github.com/owner/repo) |
```

- **Extension:** the plain name, no link.
- **Browser:** where the extension can be installed, comma-separated: `Chrome`, `Firefox`, `Edge` or `Safari`, in any order; the page sorts them.
- **License, Website, GitHub:** same rules as for browsers.

Keep all five `|` separators in every row.

## What belongs here

- The browser or extension is Arc-like: vertical tabs or a sidebar, spaces or workspaces, a command bar, or a similar calm, tab-centric design.
- It is publicly available or has a public beta, waitlist or TestFlight.
- No affiliate or referral links.

Submitting your own project is welcome. Please disclose that in the pull request.

## Keep it fresh

Fixing licenses and dead links are contributions too. Dates and stars are not in the table: for open source projects on GitHub, the page reads the latest push date and star count live. Browsers without a public GitHub repo show no date.

One browser or extension per pull request, please.
