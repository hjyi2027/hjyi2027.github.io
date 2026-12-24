# hjyi2027.github.io

personal site of hyunjun yi. hand-written html, one stylesheet, one script. no build step, no dependencies, no analytics, no cookies.

## pages

every page is seen from inside a dark fish tank: a lamp over the water, its shafts of light, motes, a thread of bubbles, and fish crossing at every depth.

- `index.html`: home. the name and one link
- `research.html`: an index of every listed paper: where it appeared on the left, its short title on the right, linked where there is a public copy
- `404.html`: not-found page (absolute paths, since it is served from any url)

## files

- `style.css`: tokens, base, the bar, the tank, homepage, inner pages, the opening, small screens, preferences, print. one dark theme (print stays black on white): instrument serif headlines, geist text, geist mono labels, a little film grain. copy is in sentence case, paper titles too
- `site.js`: the bar, and the tank (plain canvas, no library, no images). the fish are drawn, not pictured: a spine that bends in a swimming wave, wrapped in a profile and seen through one perspective lens with fog. sardines school behind a leader, trevally, batfish, barracuda, a shark and a manta keep to their own depths, and now and then something passes against the lens out of focus. it stops while the tab is hidden, draws one still frame under reduced motion, and without javascript the page keeps the water's colours
- `og.png`: 1200x630 link-preview image
- `sitemap.xml`, `robots.txt`, `.nojekyll`

## when a paper changes status

1. add or move its `<li>` in `research.html`, under the venue it belongs to (a `<section class="grp">`; add a section for a new venue). the text is the short title (the part before the colon or up to the question mark), the full title goes in `title`, and the title is a link only if there is a public copy
2. update the two description metas if a count they name changes
3. bump `lastmod` in `sitemap.xml`

a mathematics paper is listed only once it is on arxiv or has been accepted somewhere (the three jmm 2027 talks). zenodo-only preprints stay off the page until then.

when `style.css` or `site.js` changes, bump the `?v=` tag on their links in all three pages, so returning visitors don't mix new pages with an old cached file.

## preview

```
python3 -m http.server 4321
```

code: mit. text: all rights reserved.
