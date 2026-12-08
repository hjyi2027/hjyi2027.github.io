# hjyi2027.github.io

personal site of hyunjun yi. hand-written html, one stylesheet, one script. no build step, no dependencies, no analytics, no cookies.

## pages

- `index.html`: home. name, a short intro, the venues, one line of honors, and the largest isosceles set in nine dimensions, filmed: its 46 points drawn as lights through a lens, one isosceles triangle lit at a time. the page opens like a title card. the set turns, comes into focus under the pointer, can be pressed and dragged, and the camera moves in as the page scrolls away
- `research.html`: every paper with its status and links, under a counts strip, a map of the page and nine highlight cards. the source of truth for the counts
- `404.html`: not-found page (absolute paths, since it is served from any url)

## files

- `style.css`: tokens, base, frame, homepage, inner pages, research tools, search, motion, print. one dark theme (print stays black on white): instrument serif headlines, geist text, geist mono labels, one amber accent, a little film grain. copy is in sentence case, paper titles too
- `site.js`: reveals, the search box, the research filter and rail, the homepage scene (webgl, no library). every part is optional and the pages read the same with it off. without webgl or javascript the homepage shows an svg still of the same set, and with reduced motion one still frame
- `og.png`: 1200x630 link-preview image
- `sitemap.xml`, `robots.txt`, `.nojekyll`

## when a paper changes status

1. edit its entry in `research.html` (title link, the `.meta` line, position in the list)
2. update the counts strip at the top of `research.html`, the two description metas, and the `updated` stamp. the nine highlight cards under the counts (two large, three for the solved problems, four small) repeat a status line each; keep them in step with their entries, and the open problems table with the mathematics entries
3. if a new venue accepts a paper, add it to the `accepted at` line (`.hero-at`) in `index.html`
4. bump `lastmod` in `sitemap.xml`

a mathematics paper is listed only once it is on arxiv or has been accepted somewhere (the three jmm 2027 talks). zenodo-only preprints stay off the page until then.

the search box, the map and the filter chips read `research.html` directly, so they need no edits.

when `style.css` or `site.js` changes, bump the `?v=` tag on their links in all three pages, so returning visitors don't mix new pages with an old cached file.

## preview

```
python3 -m http.server 4321
```

code: mit. text: all rights reserved.
