# demo-chatthills

Working demo of the Simplified Travel plan generator inside a page built from the client's design direction for
[Chattahoochee Hills](https://tourchatthills.com/) (`DMO_Chatt_Hills_Trip_Planner_UI_UX_Demo_v1.0`, 30 Oct 2026). Built on the
Simplified Travel [st-frontend-sdk](https://github.com/Simplified-Travel/st-frontend-sdk) (`plan-widget.js`, build of SDK `main` at PR #33).
It follows the same pattern as [demo-visitthunderbay](https://github.com/Simplified-Travel/demo-visitthunderbay) and
[demo-driftscape](https://github.com/Simplified-Travel/demo-driftscape).

Plain HTML, CSS and JavaScript. No build step. This is a design demonstration prepared by Simplified.Travel, not an approved
implementation. The logo and photographs came with the client's design direction.

## Run

Needs the platform with a planner whose context is `chatthills` (kiosk on, destination locked to Chattahoochee Hills, Georgia), plus a
running itinerary generator and queue workers so generation completes.

```sh
cp config.local.example.js config.local.js   # points the page at your local platform (Sail) instead of dev
./startdev.sh                                # python3 -m http.server 5192
open http://localhost:5192/
```

`config.js` is committed: it points at the **development platform** and holds only public values. For local work, `config.local.js`
(git-ignored) overrides any of them; the page loads it only on `localhost`, `127.0.0.1` or `file://`. Browsers cache these scripts, so
hard-reload after changing either file. If `config.js` is missing, copy `config.example.js`.

### Interactive maps (optional)

Set `googleMapsKey` and `googleMapId` in the config to give each day an interactive Google map, as the other demos have. The key is a
browser key (Maps JavaScript API): restrict it to this page's addresses in Google Cloud, for example `http://localhost:5192/*` and the
deployed address. The Map ID is from Google Cloud > Map Management (Google's `DEMO_MAP_ID` works while developing). Without a key, the
widget's static map image is shown.

## Layout

| Path                    | What it is                                                                                                             |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `index.html`            | The page: header, hero, inspiration cards, `<div id="plan">` (the widget's root), footer, About and Credits dialogs.   |
| `css/site.css`          | Page chrome from the design (header, hero, cards, footer, dialogs). Demo-only.                                         |
| `css/plan.css`          | The planner skin: tokens at the top, everything scoped to `.st-root`. Written to move into a real site as it is.       |
| `js/templates.js`       | Replaces the widget's templates: survey, progress, actions, plan, day, activity, list, restart.                        |
| `js/maps.js`            | The interactive day maps (Google Maps JavaScript API).                                                                 |
| `js/site.js`            | Mounts the widget in kiosk mode and runs the dialogs.                                                                  |
| `vendor/plan-widget.js` | The SDK build.                                                                                                         |
| `assets/`               | The logo and the three photographs from the design.                                                                    |

`css/plan.css`, `js/templates.js` and `js/maps.js` are shared with the WordPress version of this planner (the Simplified Travel Planner
plugin on the Chattahoochee Hills site), which loads them from the site's theme. Change them here and copy them across.

## How it works

1. The visitor sees the panel on the left: arrive and depart, travellers (adults, children, infants, pets), budget and ways to get around.
   The destination is locked in the planner. On the right is the "possibilities" panel.
2. **Create my trip** creates an anonymous visitor, creates the plan and starts it; the progress and the generator's thoughts show in place.
3. The plan streams in on the right with a map per day, photos and links. Each stop has **Try another** (the widget's Regenerate).
   When the run is done the left panel shows the answers with **Plan a different trip** (the widget's Start again).
4. Visible text says "plan"; the SDK's `transformText` rewrites the generator's "itinerary".

The design has controls the platform cannot do yet. They are drawn as designed, marked disabled and answer "Not available in this demo
yet": **View details, Remove, Save on this device, Download, Trip notes, Restore stops**. The three inspiration cards only scroll to the
planner; they do not shape the plan.

## Notes

- The questions are the ones the [Visit Thunder Bay demo](https://github.com/Simplified-Travel/demo-visitthunderbay) asks. The design's own
  (Your inspiration, How long?, Your pace) are not used.
- The widget is an unreleased build of SDK `main` (PR #33), the same one the Visit Thunder Bay demo uses. The released v0.2.0 is older than
  the skinning guide (no `ctx.part` and more), so a skin like this one needs the newer build.
- Share and Print only appear if the planner turns them on.
