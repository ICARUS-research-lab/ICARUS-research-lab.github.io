# ICARUS lab website

This is the website of the Integrated Clinical-Computational Affective Research Unit at UCL. It is a plain [Jekyll](https://jekyllrb.com) site, and GitHub Pages builds and publishes it automatically. Edit a file on GitHub, commit it, and the live site updates about a minute later. You don't need to install anything.

| What you want to change | Where |
|---|---|
| Your own profile on the People page | `_members/your-name.md` (see below) |
| A news item | `_posts/` (copy `NEWS_TEMPLATE.md`) |
| Research themes | `_data/projects.yml` |
| Selected papers, papers to hide or add | `_data/publications.yml` |
| Site settings, publication source, address | `_config.yml` |
| Join us / take part text | `join.md` |
| Colours and fonts | `assets/css/style.css` |

---

## Adding yourself to the People page

You need a GitHub account, and Liam needs to have added you to the `ICARUS-research-lab` organisation or to this repository as a collaborator.

1. **Upload your photo (optional).** Go to `assets/img/people/`, then **Add file → Upload files**. Use a square image of about 600×600 px, named `firstname-lastname.jpg`.
2. **Create your profile.** Open `MEMBER_TEMPLATE.md` and copy its contents. Then go to the `_members` folder, choose **Add file → Create new file**, name it `firstname-lastname.md`, paste the template and fill it in. For `photo:`, enter just the file name, e.g. `firstname-lastname.jpg`.
3. **Commit.** If you're asked to, choose "Create a new branch and start a pull request" so Liam can check your profile before it goes live.

To update your profile later, open your file and click the pencil icon. When you leave the lab, set `alumni: true` and fill in `now:`. Don't delete the file; you'll move to the Alumni section.

The `group:` field decides which section you appear in. Use one of `pi`, `postdoc`, `clinfellow` (clinical research fellows), `phd`, `staff` (research assistants), `clinical` (clinical psychology trainees), `student`, `visiting` or `collaborator`. You can rename the sections in `_config.yml` under `member_groups`.

## Publications

The full list loads live from [OpenAlex](https://openalex.org), a free, open index of scholarly papers. Google Scholar doesn't allow websites to pull from it.

**One-time setup:** search for Liam on openalex.org and open his author page. Copy the ID that starts with `A` and put it in `_config.yml`:

```yaml
publications:
  openalex_author_ids: [A5012345678]
```

If OpenAlex has split the same person into duplicate authors, list every ID. You can use an ORCID iD in `orcid:` instead, but that only finds papers that carry the ORCID. Until either is set, the page shows the curated "selected" list.

Day to day, everything happens in `_data/publications.yml`:

- **`selected`**: the curated list at the top of the page.
- **`extra`**: papers that OpenAlex doesn't have yet, such as in-press papers or very new preprints.
- **`hide`**: wrong matches. Name-sakes do happen with a common name. Add the DOI or a distinctive word from the title.

When a preprint is later published, the published version replaces it automatically, as long as the title stayed the same. Lab members' names are bolded automatically, matched by surname and first initial.

## Lab news

Copy `NEWS_TEMPLATE.md` into `_posts/` and name it `YYYY-MM-DD-short-title.md`. The newest four items appear on the home page.

## Setup notes (for Liam)

- **Repository name:** call it `ICARUS-research-lab.github.io` and the site will be at `https://icarus-research-lab.github.io/`. If you use any other name, e.g. `website`, set `baseurl: "/website"` in `_config.yml`.
- **Turn on Pages:** go to **Settings → Pages → Build and deployment**, set Source to "Deploy from a branch", and choose `main` and `/ (root)`.
- **Let members edit:** add people under **Settings → Collaborators** (or add them to the organisation) with the *Write* role.
- **Review changes before they go live (recommended):** go to **Settings → Branches → Add rule** for `main`, then tick "Require a pull request before merging" and "Require approvals". Members can still propose changes, but nothing is published until you approve it.
- **Custom domain (optional):** set this under **Settings → Pages → Custom domain**. If you add one, update `url` in `_config.yml`.

- **Home-page image:** the Icarus picture is `assets/img/icarus-hero.jpg`, with a smaller copy for phones, `icarus-hero-960.jpg`. To change it, replace both files and keep the names.

### Previewing locally (optional)

```bash
gem install bundler jekyll
jekyll serve
# open http://localhost:4000
```
