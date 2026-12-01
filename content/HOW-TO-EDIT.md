# Editing the site's content

Everything you are likely to change lives in this folder as JSON. Edit a file, save, and the
dev server (`npm run dev`) reloads. The live site updates when you push (see the deploy notes).

| File | What it holds |
|---|---|
| `profile.json` | Email, GitHub, LinkedIn, CV link, phone numbers, About text, photo, facts and the rotating highlight numbers |
| `education.json` | The two degrees in the Education accordion |
| `roles.json` | The four roles in Work (problem / built / result, headline metric, stack chips) |
| `skills.json` | Skill-network areas, skills, where each was applied, and the two-letter monograms |
| `certificates.json` | The checkpoint cards under the skills network |
| `projects.json` | The six project cards (diagrams are SVG files in `src/diagrams/`) |
| `achievements.json` | Hackathon and paper "runs" in the Achievements dashboard, with their photos |
| `chatbot.json` | Everything the "Ask about me" assistant says |

## Rules

- **An empty string `""` means "not filled in yet"**: the site shows a dashed, underlined placeholder there.
- In `projects.json`, `"report": null` hides the report link entirely (for projects with no report).
- Image and PDF paths (for example `images/achievements/hacktheburgh-1.jpg` or `reports/poly-detox.pdf`)
  are relative to the `public/` folder.
- In `achievements.json`, a run's `link.href` can be a URL, `""` (dashed placeholder) or `null` (shows the label as plain text, e.g. "Coming soon").
- In `achievements.json`, `title`, `result` and the `details` values may contain simple HTML such as `<b>`.
- Keep the text style of the rest of the site: short sentences, no exclamation marks.

## Adding photos or certificates to an Achievements run

1. Save the image in `public/images/achievements/`, at most 1600 px on the long edge (JPEG, quality about 85).
   Also save a small copy (480 px) with `-thumb` in the name; the envelope shows that one.
2. Add it to the run's `images` list in `achievements.json`:
   `{ "src": "images/achievements/name.jpg", "thumb": "images/achievements/name-thumb.jpg", "caption": "What the photo shows" }`
3. One image opens on its own; two or more open as a gallery with arrows. A run with no images shows no envelope.
