# hjyi2027.github.io

personal site of hyunjun yi. hand-written html, one stylesheet, one script. no build step, no dependencies, no images, no analytics, no cookies.

## pages

every page is filmed from inside a dark fish tank: a lamp over the water, its shafts of light, the net of light the ripples throw on the sand, stones, seagrass, motes, a thread of bubbles, and fish crossing at every depth, each with its shadow.

- `index.html`: home. the name, large, and one link
- `research.html`: an index of every listed paper, mathematics first, then the venues: where it appeared on the left, its short title on the right. a title with a public copy is a link and carries a small arrow
- `404.html`: not-found page (absolute paths, since it is served from any url)

## files

- `style.css`: tokens, base, the tank, home, inner pages, the opening, small screens, preferences, print. one dark theme (print stays black on white) and one typeface, mona sans: the name and page titles large and set tight, everything else in plain sentence case. behind the research list the water is dimmed a little so the titles stay easy to read
- `site.js`: the tank. webgl 2, no library. it is a small lit world filmed through a lens. a lamp hangs over the water: the ripples on the surface bend its light into shafts that stand in the water and a net of bright lines that slides over the sand, the stones and the backs of the fish, and whatever is under the lamp throws a shadow. the floor is sand with dunes and ripple marks, chipped stones and seagrass that sways. a fish is a solid body built from its outline (heights and widths from nose to tail, fins on top), bent by a wave that runs from head to tail as it swims, with scales, a dark back, a pale belly and a flank that mirrors the water round it. sardines school behind a leader, trevally, batfish, barracuda, a shark and a manta keep to their own depths, and now and then something passes against the lens. the lens holds one distance sharp and lets the rest go soft, bright things glow, the corners darken and the picture has grain; the water takes colour away with distance. it stops while the tab is hidden, draws a coarser sheet on a machine that cannot keep up, draws one still frame under reduced motion, and without javascript, without webgl 2 or on a machine that cannot draw bright light into a picture (float render targets) the page keeps the water's colours
- `og.jpg`: 1200x630 link-preview image: one frame of the tank with the name over it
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
