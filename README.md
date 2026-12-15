# Portfolio, embroidered

One long piece of cloth. The story is a stitched map of the world in an embroidery hoop: scrolling flies over it, a needle runs the thread from place to place, and each chapter is a patch that sews itself as you arrive. The portfolio below it is cloth too: a tape measure for the timeline, bolts of madras for the projects, a thread shade card for the skills.

From above, a field of crops looks like rows of stitches. That is the whole idea.

## Run

```
npm install
npm run dev
```

Other scripts: `npm run build`, `npm test`, `npm run lint`, `npm run format`. No keys or `.env` needed.

## Where things are

- `src/content/`: all the copy. `story.ts` (captions), `timeline.ts`, `projects.ts`, `skills.ts` (skills and awards), `profile.ts` (bio, contact, resume link), `landmarks.ts`. Search for `CONFIRM` and `FACT-CHECK` to find claims to verify.
- `src/cloth/`: the embroidery. `stitch.ts` turns shapes into stitches, `renderer.ts` draws them (WebGL2), `map.ts` sews the world, `scenes.ts` holds the ten story patches, `badges.ts` the seven landmark patches, `plaid.ts` weaves the madras, `yarn.ts` is the palette.
- `src/story/`: the flight. `camera.ts` has the pace (`PACE`) and the camera path. `StillStory.tsx` is the version for reduced motion or no WebGL2.
- `src/site/`, `src/sections/`: navigation and the portfolio sections.
- `src/lab/`: the three games.

## Adding things

- **A project:** add it to `projects.ts`. Its cloth is woven from the yarns of its tags; a new tag needs a yarn in `YARN` in `sections/Projects.tsx`.
- **A chapter:** add it to `story.ts` and a patch with the same `id` to `scenes.ts`, in the same order. A test checks that they match.
- **The map outline:** `src/cloth/land.json` is generated from Natural Earth by `scripts/make-land.mjs`.

## Links

Every section is an anchor: `#timeline`, `#rice-fallow`, `#projects`, `#about`, `#skills`, `#contact`, `#lab`. Links from the previous version (`#/projects`, `#/all/projects`) still work.

`docs/` records how the site got here. `DECISIONS.md` ends with the current design; the other files describe the earlier satellite globe.
