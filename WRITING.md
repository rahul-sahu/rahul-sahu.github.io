# Weekly article workflow

One article a week, drafted by Claude and published only after Rahul approves it.

## 1. Pick the topic
Take the next topic from the topic queue (the "Blog topics" doc in the Content Creation project,
or the topic named in the request). Read the source link first.

## 2. Research
- Search the web for current facts. Check every number against its source.
- Use a range of companies and examples. Don't lean on one company.
- Note what each fact does *not* prove. Self-reported or single-source numbers get said so.

## 3. Find the angle
- One clear claim for the title, written plainly.
- Insight first: open with something Rahul has seen or done, in two or three sentences.
- Tie it to product marketing or developer marketing where it fits.

## 4. Write
Style rules (these come from Rahul's edits):
- Plain, simple language. Short sentences. No marketing language or filler
  ("unlock", "game-changer", "durable advantage", "in today's landscape").
- Everyday words: "yearly revenue", not "ARR run rate"; "brought in more users", not "converted".
- Measured, honest tone. Say what is uncertain. Be positive where the evidence supports it.
- No meta lines like "in four parts" or "here are the receipts".
- Byline is just "By Rahul Sahu".

Structure (same as the TikTok/Reels post):
- Title, byline, contents list.
- Opening: two short paragraphs, the first in Rahul's voice.
- About five numbered sections. Each heading states its point. Each claim links to its appendix
  section with `<a class="ref" href="#a1" data-open="a1">Appendix 1</a>`.
- Short closing section: what this means.
- Appendix: collapsible `<details>` sections with depth (data tables, context, "What it doesn't
  prove" caveat in `.cav`), a counterarguments section with "My answer" lines, and a numbered
  sources list. Main story about 900–1,300 words.

## 5. Review
Publish the draft as a private artifact for Rahul to read. Don't push to the site until he says so.
Include three LinkedIn intro options, each opening with one fact from the article.

## 6. Publish (after approval)
From the repo root:
```
npm install --prefix tools
python3 tools/new_post.py --slug <slug> --title "<title>" --description "<1-2 sentences>" --date <YYYY-MM-DD> --body <body.html>
node tools/og.js <slug> "<title>"
```
Open the page in a browser at 390px and 1100px wide, check there's no sideways scroll and every
appendix link opens. Commit and push to `master`. Then remind Rahul to run the link through
LinkedIn's Post Inspector.
