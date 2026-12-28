# hjyi2027.github.io

personal site of hyunjun yi. hand-written html, one stylesheet, one script. no build step, no dependencies, no analytics, no cookies.

## pages

behind every page is a dark tank, filmed. at home silver jacks pass under a lamp; behind the research list hangs one amber jellyfish.

- `index.html`: home. the name, large, and one link
- `research.html`: every listed paper in full, mathematics first, then the venues. where it appeared is on the left; on the right its title, what became of it, who wrote it and when, and where to read it. a title with a public copy is a link and carries a small arrow. above the list sit a line that filters it and a table of the open problems and records, each row linking to its entry
- `404.html`: not-found page (absolute paths, since it is served from any url)

## files

- `style.css`: tokens, base, the tank, home, inner pages, the opening, small screens, preferences, print. one dark theme (print stays black on white) and one typeface, mona sans: the name and page titles large and set tight, everything else in plain sentence case. behind the research list the light fails with depth: the jellyfish is clear beside the title, and from the table down the water is dark enough for the smallest type. the table's rows are set as grids: on a small screen each row becomes a short stacked record
- `site.js`: two parts. first the filter on the research page: one line that narrows the list as you type, ignoring case and accents, and tints what matched. it is written in the page hidden and shown only by the script, so without javascript the whole list is simply there. then the tank: it lays the film over the page's still water once it moves, picks the page's film and the cut that fits the screen (wide, or tall for one that stands upright) and changes it when a phone is turned, and pauses while the tab is hidden. where a film should not or cannot run (reduced motion, a data saver, a phone saving power, no script) the page shows a still of the same tank instead, and on a phone saving power the film starts at the first touch
- `tank/`: two films, each in two cuts, wide (1920x1080) and tall (828x1792), with a still of each. they are h.264 without sound, at 24 frames a second, and go round without a visible seam. both are used under the pexels licence
  - `wide`, `tall`: the jacks, for the home page and the 404. 330 frames that begin and end on empty water. made from [a clip by cristian rojas on pexels](https://www.pexels.com/video/8837875/): cut to a loop, the lamp's colour held steady, two lights at the back of the tank painted out, graded darker
  - `jelly-wide`, `jelly-tall`: the jellyfish, for the research page. 356 frames, three beats of its bell. made from [a clip by sherlene q on pexels](https://www.pexels.com/video/26592990/): mirrored and slowed, the camera made to follow the animal, the lamp's colour held steady, a second jellyfish taken out
- `og.jpg`: 1200x630 link-preview image: one frame of the jacks with the name over it
- `sitemap.xml`, `robots.txt`, `.nojekyll`

## when a paper changes status

1. add or move its `<li class="e">` in `research.html`, under the venue it belongs to (a `<section class="grp">`; add a section for a new venue). an entry is its full title in an `<h3>` (a link only if there is a public copy), a status line (`.st`, the outcome in `<b>`), the authors and the date (`.by`), and its links (`.ln`). in `.by` each co-author's name is tied with `&nbsp;` and the date is tied to the last name, so neither a name nor the date is ever split across two lines; in `.st` a venue is tied to its year the same way
2. a mathematics result also has a row in the table at the top (`table.problems`): update its last cell, and the sentence above the table and the counts in the two group rows if they change. formulas there are tied with `&nbsp;` so they never break in the middle
3. update the two description metas if a count they name changes
4. bump `lastmod` in `sitemap.xml`

a mathematics paper is listed only once it is on arxiv or has been accepted somewhere (the three jmm 2027 talks). zenodo-only preprints stay off the page until then.

when `style.css` or `site.js` changes, bump the `?v=` tag on their links in all three pages, so returning visitors don't mix new pages with an old cached file.

## preview

```
python3 -m http.server 4321
```

code: mit. text: all rights reserved. films: pexels licence.
