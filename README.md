# kalihi.org

Static site for kalihi.org. The Kalihi Ahupuaʻa Management Association (KAMA) section lives at **kalihi.org/kama**.

No build step and no dependencies. Netlify publishes the `site/` folder as-is, and stores form sign-ups with Netlify Forms.

```
site/
  index.html              # sends / to /kama/ (backup for the netlify.toml redirect)
  kama/
    index.html            # loʻi restoration progress
    youth-corps/          # youth service corps sign-up form
    workdays/             # stream workday sign-up form
    thanks/               # page shown after a form is sent
    data/progress.json    # progress numbers, milestones, field updates
    data/workdays.json    # upcoming workday dates
netlify.toml              # publish dir and redirects
tests/                    # checks; see "Testing"
```

## Updating content

Edit the JSON files on GitHub (pencil icon) and commit. Netlify redeploys in about a minute.

**Progress** (`site/kama/data/progress.json`)
- `placeholder`: set to `false` once the numbers are real. While `true`, the page shows a notice.
- `updated`: date in `YYYY-MM-DD` form.
- `metrics`: each has `label`, `value`, optional `goal` and `unit`. Bars show `value / goal`.
- `milestones`: `date` (`YYYY-MM` or `YYYY-MM-DD`), `title`, `done` (`true`/`false`).
- `updates`: field notes, newest first: `{ "date": "2027-02-01", "title": "...", "body": "..." }`.

**Workdays** (`site/kama/data/workdays.json`)
- Each entry: `id` (unique, the date is fine), `date` (`YYYY-MM-DD`), `time`, `meet`, `task`.
- Past dates are hidden automatically. "Next available workday" is always offered.

## Sign-ups

Both forms use [Netlify Forms](https://docs.netlify.com/manage/forms/setup/). Submissions appear in the Netlify dashboard under **Forms** (`youth-corps` and `stream-workday`), can be exported as CSV, and can email a coordinator on each new sign-up (Forms > Form notifications). A honeypot field and Netlify's spam filter screen out bots.

## Testing

```sh
npm test                 # static checks: links under /kama/, form setup, JSON shape
npm run test:browser     # headless Chrome: renders pages, fills and submits forms (needs playwright)
npm run serve            # local preview at http://127.0.0.1:8080/kama/
```

## Deploying

1. In Netlify: **Add new project > Import an existing project > GitHub > ikaikahussey/kalihi.org**. Leave build command empty; `netlify.toml` sets the publish directory to `site`.
2. **Project configuration > Forms**: enable form detection, then trigger a redeploy so the two forms are registered.
3. **Domain management > Add a domain**: `kalihi.org` (Netlify also adds `www.kalihi.org`).
4. At Hover (DNS for kalihi.org): add an `A` record for `@` pointing to `75.2.60.5`, and a `CNAME` for `www` pointing to `<project-name>.netlify.app`.
5. Wait for DNS and the HTTPS certificate (minutes to a few hours), then open https://kalihi.org/kama/.
