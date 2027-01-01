# Magpye Map: AI submissions (Muse)

Muse, Carina's assistant, can send finished heritage entries (text and photos) to the Magpye Map.
Every entry waits on the admin **Review** page, under **🤖 From Muse**, until a member of staff approves it.
Nothing is published automatically.

## Address

```
POST https://themagpyemap.co.uk/api/ai-submissions
Authorization: Bearer <MAGPYE_AI_KEY>
Content-Type: application/json
```

## The key

- `MAGPYE_AI_KEY` is a Cloudflare secret on the `wigan-side-quest` Pages project (Settings → Variables and Secrets, type **Secret**, Production).
  It is never in the website code, in git or in a page visitors can see.
- Make one with: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
- Give it to Muse once, through Muse's secure entry. Never paste it into a chat or an email.
- If it is ever shared by accident: make a new one, replace the Cloudflare secret, redeploy, and give Muse the new one.
- Until the secret is set, every submission is refused.

## What Muse sends

```json
{
  "source": "muse",
  "title": "All Saints Church, Wigan: The Bradshaigh Tombs",
  "place_name": "All Saints Church, Wigan",
  "category": "heritage",
  "latitude": 53.5456,
  "longitude": -2.6329,
  "summary": "One or two sentences shown under the place name.",
  "body_markdown": "The full entry. Paragraphs are separated by a blank line.",
  "photos": [
    { "filename": "01-tomb.jpg", "caption": "The Bradshaigh tomb.", "data_base64": "<base64>", "content_type": "image/jpeg" }
  ],
  "submitted_by": "Muse (Carina's assistant)",
  "submitted_at": "2026-12-10T10:00:00Z"
}
```

- Required: `source` (must be `"muse"`), `title`, `body_markdown`.
- `latitude` / `longitude` are optional. Without them, staff place the pin when they review.
- `category` is one of: heritage, memorial, mining, museum, art, nature, views, gems, camp, community. Staff can change it.
- Photos: up to **10**, JPEG, PNG or WebP only, base64 inside the JSON, **each under 2 MB**. Send smaller copies of large photos.
- The whole request must be under 10 MB.
- On the map the text is shown as plain paragraphs: headings, bold and links become plain text.

## Answers

| Status | Meaning | What Muse does |
|---|---|---|
| `202` `{"ok":true,"id":"ai…","status":"pending"}` | Saved for review | Tell Carina it's waiting for her on the Review page. Never say it's live. |
| `400` | Something in the entry is wrong; `error` says what | Fix it, or tell Carina. |
| `401` | Wrong or missing key | Stop and tell Carina. Don't retry. |
| `413` | Over 10 MB | Send smaller photos. |
| `429` | Too many this hour (limit 20 an hour) | Wait and tell Carina. |

## Review (staff)

- Admin → **Review** → **🤖 From Muse**. Only signed-in staff see this list or the waiting photos.
- **Approve**: set the pin (type the latitude and longitude, or press **Use the map centre**), tick the check box, press Approve.
  The place goes on the map with the summary, the full story (in the History box) and the photos.
- **Reject**: the entry and its photos are deleted. A short record (title, who, when, reason) is kept under "Recently reviewed".
- Every attempt to send an entry, accepted or refused, is logged (`ailog`) for staff.
- Muse has no staff sign-in, so it can never approve its own entries.

## Safety

- Photos are checked to be real photos with nothing hidden inside, and camera/GPS details are removed from JPEGs.
- Waiting photos are private: only signed-in staff can open them until the entry is approved.
- Wrong keys are refused without saying why. After 30 failed attempts in an hour from one network, that network is refused for the rest of the hour.

## One-hour access for other AI helpers (access codes)

For a bot that isn't Muse, the main admin can give short access without sharing any key:

1. Admin → **Review** → **🔑 AI helper access code** → **Turn on codes for 15 minutes**. Only the main admin sees this.
2. A 6-digit code shows. It changes every 30 seconds and each code works **once**. Codes switch off by themselves after 15 minutes.
3. The bot sends it: `POST https://themagpyemap.co.uk/api/ai-access` with JSON `{"code":"123456","name":"Helper bot"}`.
   It gets `{"token": "...", "expires": "..."}`: a pass that works for **1 hour**.
4. The bot sends entries exactly as above, with `Authorization: Bearer <token>`. They wait under **🤖 From Muse and AI helpers**, credited "AI helper: <name>".
5. **End all AI access now** stops codes and every pass straight away.

Wrong codes are refused (10 tries an hour per network, 30 an hour in total).
