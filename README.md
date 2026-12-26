# Website of Jakub Sowula

This website is built with [Hugo](https://gohugo.io). The texts are in Markdown files and simple lists. Hugo turns them into finished HTML pages, and GitHub does this by itself after every change. You do not need to install anything.

## Where things are

| What | File |
|---|---|
| Introduction on the start page | `content/_index.md` |
| Topics, keywords and colours | `data/topics.yaml` |
| Papers | `data/papers.yaml` |
| Courses, grades and comments | `content/teaching/`, one file per course |
| Supervision and workshops | `content/teaching/_index.md` |
| Projects | `content/projects/`, one file per project |
| Videos, press, talks, conferences | `data/videos.yaml`, `press.yaml`, `talks.yaml`, `conferences.yaml` |
| Contact text and address | `content/contact.md` |
| Short CV and other roles | `data/cv.yaml` |
| Impressum and Datenschutz | `content/legal.md` |
| Mail address, Google Scholar, ORCID, menu | `hugo.yaml` |

The design is in `layouts` (HTML templates), `assets` (styles and scripts) and `static` (typefaces, icon, picture for link previews). It does not need changes when the texts change.

## Change something

1. On GitHub, open the file and click the pencil.
2. Make the change and click "Commit changes".
3. The website updates itself after a minute or two.

If something is mistyped, a red cross appears next to the change and **the website stays as it was**. Click on the cross and then on "Details" to see the message. It names the file and what is wrong, for example a keyword that does not exist.

**New paper:** in `data/papers.yaml`, copy a block, paste it anywhere in the list and change it.

```yaml
- title: "Title of the paper: With a subtitle"
  year: 2027
  with: [First Coauthor, Second Coauthor]
  where: "Name of the Journal, 12(3), 45–67"
  link: https://doi.org/...
  topics: [Welfare State]
  keywords: [Poverty, Austerity]
```

A paper that is not out yet has a line such as `status: Accepted` in place of `year`. The papers sort themselves, newest first.

**New evaluation:** in the file of the course, copy these four lines and change them. The averages, the dots and the order of the courses follow by themselves.

```yaml
  - semester: Summer 2027
    responses: 25
    course: 1.4
    lecturer: 1.1
```

**New course or project:** copy a file in `content/teaching` or `content/projects`, give it a new name and change it. A project moves to "Completed" when its last month is over and the website is built again.

**New keyword:** first add it in `data/topics.yaml`, then use it in `data/papers.yaml`. It gets its own page and appears on the start page.

## Put it online for free (GitHub Pages)

1. Create a new repository on github.com with exactly the name `jsowula.github.io`. Set it to **Public** and switch "Add README" on.
2. In the repository, open Settings, then Pages. Under "Source", choose **GitHub Actions**.
3. Upload everything that is inside this folder: go back to "Code", choose "Add file", then "Upload files", and drag the files and folders in.
4. The folder `.github` is hidden on many computers and may be missing after the upload. In that case choose "Add file", then "Create new file", type `.github/workflows/hugo.yaml` as the name and paste the content of that file. (On a Mac, Cmd + Shift + . shows hidden files.)
5. Open "Actions" and wait for the green tick. The website is now at `https://jsowula.github.io`.

## Your own address: jakubsowula.eu (about 10 euros a year)

1. Register `jakubsowula.eu` at a domain provider, for example netcup or INWX. You only need the domain, no hosting package.
2. On GitHub, open Settings, then Pages. Enter `jakubsowula.eu` under "Custom domain" and save. Do this before the next step.
3. At the domain provider, open the DNS settings of the domain. Delete the A, AAAA and CNAME entries that are already there for `@`, `*` and `www`, and add these five:

   | Host | Type | Value |
   |---|---|---|
   | `@` | A | `185.199.108.153` |
   | `@` | A | `185.199.109.153` |
   | `@` | A | `185.199.110.153` |
   | `@` | A | `185.199.111.153` |
   | `www` | CNAME | `jsowula.github.io` |

4. Wait. It can take up to a day until the address works everywhere. Then tick "Enforce HTTPS" in Settings, Pages.
5. Open "Actions", choose "Build and put online" and click "Run workflow", so that all pages are built for the new address.

## Look at it on your own computer (not necessary)

[Install Hugo](https://gohugo.io/installation/), open a terminal in this folder and type `hugo server`. The website is then at `http://localhost:1313` and follows every change you save.

## Updates

The version of Hugo is fixed in `.github/workflows/hugo.yaml` (0.172.1), so new versions of Hugo cannot break the website. There is no need to change it.

## Typefaces

Anybody (Tyler Finck) and Instrument Sans (Instrument), both under the SIL Open Font License. The licences are in `static/fonts`.
