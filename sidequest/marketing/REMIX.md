# Tagline remix: one message, many ways to say it

Staff type a tagline in the admin panel (Dashboard → 📣 Social media → **✨ Tagline remix**), with an optional place,
and choose 5 or 10 versions. It is saved as `sidea/<id>` with `st: "wait"`. The **hourly job** writes the versions
(free: no AI key on the site) and saves them, so they appear in the box within the hour.

## How the hourly job does it
1. `node remix.mjs list` prints the waiting taglines, each with `pictures` it may use: the place's own page photo,
   staff photos, and members' photos whose owner gave social media permission (never under-16s).
2. For each tagline, write `n` versions into a JSON file `{ "vars": [ … ] }` (in the scratchpad, never in git). Each:
   - `emo`: one feeling from the list below, different for every version
   - `angle`: the idea in a few words (e.g. "then and now", "a question", "a local hero")
   - `line`: the message said again in that feeling, under 220 characters, keeping the original meaning
   - `pic`: which picture fits and why (e.g. "Wigan Pier at dusk: the warm light carries the pride")
   - `img`: one URL from that tagline's `pictures` (or empty if none fits)
   - `ig` / `fb`: a short caption built on the line (no hashtags or links; the box adds the join-free line and tags)
   - `tags`: up to 4 hashtags from `hashtags.md`, plus #MagpyeMap
3. `node remix.mjs save <id> <file>`. If it can't be done (for example the tagline is offensive or unclear), use
   `node remix.mjs fail <id> "<short reason>"`.

## The feelings to rotate through
| Feeling | Emoji | How it sounds | Picture that suits it |
|---|---|---|---|
| pride | 💪 | "This is ours, and it shaped the world" | landmarks, mills, statues, wide shots |
| nostalgia | 🕰️ | "Do you remember…?" | old photos, then-and-now, members' memories |
| curiosity | 🔎 | a question or a little-known fact | close-ups, odd details, hidden corners |
| belonging | 🤝 | "Your street, your story" | people (with permission), community events |
| awe | 🌄 | big, calm, wonder | drone shots, sunsets, landscapes |
| warmth | 💛 | gentle, kind, local | cafés, parks, everyday places |
| fun | 😄 | light and playful (never mocking the town) | quirky signs, pies, colourful scenes |
| mystery | 👻 | folklore, legends, "they say…" | dusk, ruins, churchyards, mist |
| invitation | 👋 | "Come and find it" | paths, gates, trails, maps |
| memory | 📸 | "Add your story to the map" | members' photos, old photos |
| calm | 🌿 | slow, peaceful | water, woods, canal towpaths |
| urgency | ⏳ | gentle "before it's gone" (lost places only) | at-risk buildings, closing events |

Rules: never change the facts or invent dates, names or family details; plain, warm, local words; no jokes about
the town; every version keeps the original message. Pictures: never crop or edit staff or member photos.
The caption the box builds starts with `line`, then `ig` (or `fb`), then the join-free line and the tags.
