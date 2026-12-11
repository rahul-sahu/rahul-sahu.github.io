"""Create or update a blog post page, then rebuild the post lists.

Usage (from the repo root):
  python3 tools/new_post.py --slug my-post --title "Title" \
      --description "One or two plain sentences." --date 2026-12-07 \
      --body path/to/body.html

The body file is the HTML that goes inside <article class="col">, after the
title and byline: sections, the contents list, the appendix <details>, etc.
It can use every class in style.css (toc, lede, nums, ref, apx, details...).
Run `node tools/og.js <slug> "<title>"` to make the share image.
Run with --lists-only to just rebuild the post lists (blog/index.html, the home page, llms.txt).
"""
import argparse, datetime, html, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

BASE = 'https://rahul-sahu.github.io/'
HOME_WRITINGS = 6  # how many posts the home page lists
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONTS = ('<link rel="icon" href="/favicon.ico" sizes="any">\n'
         '<link rel="icon" type="image/png" href="/assets/favicon-32.png" sizes="32x32">\n'
         '<link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">\n'
         '<link rel="preconnect" href="https://fonts.googleapis.com">\n'
         '<link href="https://fonts.googleapis.com/css2?family=Caveat:wght@700&family=Source+Serif+4:opsz,wght@8..60,400;8..60,500;8..60,600&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">')
SCRIPT = """<script>
{
const openOne=id=>{const d=document.getElementById(id);if(!d||d.tagName!=='DETAILS')return;d.open=true;d.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'})};
document.addEventListener('click',e=>{const a=e.target.closest('[data-open]');if(!a)return;e.preventDefault();openOne(a.dataset.open);try{history.replaceState(null,'','#'+a.dataset.open)}catch(_){}});
const fromHash=()=>openOne(location.hash.slice(1));
window.addEventListener('hashchange',fromHash);fromHash();
}
</script>"""


def heart_key(slug):
    return re.sub(r'[^A-Za-z0-9_.-]', '-', slug)[:64]


def heart_button(key, small=True):
    from build_desk import HEART_SVG
    cls = 'heart sm' if small else 'heart'
    return f'<button type="button" class="{cls}" data-heart-key="{key}">{HEART_SVG}<span class="heart-n"></span></button>'


def esc(s):
    return html.escape(s, quote=True)


def nice(d):
    dt = datetime.date.fromisoformat(d)
    return f'{dt.strftime("%B")} {dt.day}, {dt.year}'


def write_post(a):
    url = f'{BASE}blog/posts/{a.slug}.html'
    img = f'{BASE}assets/og-{a.slug}.jpg'
    body = open(a.body, encoding='utf-8').read()
    page = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(a.title)}</title>
<meta name="description" content="{esc(a.description)}">
<link rel="canonical" href="{url}">
<meta property="og:site_name" content="Rahul Sahu">
<meta property="og:type" content="article">
<meta property="og:url" content="{url}">
<meta property="og:title" content="{esc(a.title)}">
<meta property="og:description" content="{esc(a.description)}">
<meta property="og:image" content="{img}">
<meta property="og:image:width" content="2400">
<meta property="og:image:height" content="1260">
<meta property="og:image:alt" content="{esc(a.title)} By Rahul Sahu.">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{esc(a.title)}">
<meta name="twitter:description" content="{esc(a.description)}">
<meta name="twitter:image" content="{img}">
<meta name="author" content="Rahul Sahu">
<meta property="article:author" content="Rahul Sahu">
<meta property="article:published_time" content="{a.date}">
{FONTS}
<link rel="stylesheet" href="../../style.css">
</head>
<body>
<header class="site band" style="padding-block:20px"><div class="col"><a class="name" href="/">Rahul Sahu</a><nav><a href="/blog/" aria-current="page">Writings</a><a href="/">About</a></nav></div></header>
<main class="band">
  <article class="col">
    <h1>{esc(a.title)}</h1>
    <p class="by">By Rahul Sahu · {nice(a.date)}</p>
{body}
  </article>
</main>
<footer class="foot band" style="padding-block:28px"><div class="col">© {a.date[:4]} Rahul Sahu</div></footer>
{SCRIPT}
</body>
</html>
"""
    out = os.path.join(ROOT, 'blog', 'posts', f'{a.slug}.html')
    open(out, 'w', encoding='utf-8').write(page)
    print('wrote', os.path.relpath(out, ROOT))


def rebuild_lists():
    posts = []
    pdir = os.path.join(ROOT, 'blog', 'posts')
    for fn in os.listdir(pdir):
        if not fn.endswith('.html'):
            continue
        s = open(os.path.join(pdir, fn), encoding='utf-8').read()
        title = html.unescape(re.search(r'<title>(.*?)</title>', s).group(1))
        desc = html.unescape(re.search(r'<meta name="description" content="(.*?)">', s).group(1))
        date = re.search(r'article:published_time" content="([\d-]+)"', s).group(1)
        posts.append(dict(slug=fn[:-5], title=title, desc=desc, date=date))
    posts.sort(key=lambda p: p['date'], reverse=True)

    def li(p, pre):
        k = heart_key(p['slug'])
        return (f'<li><a href="{pre}posts/{p["slug"]}.html" data-heart-for="{k}"><h2>{esc(p["title"])}</h2>'
                f'<p>{esc(p["desc"])}</p></a><div class="meta"><span class="date">{nice(p["date"])}</span>'
                f'{heart_button(k)}</div></li>')

    for f, pre, items in [('blog/index.html', '', posts)]:
        path = os.path.join(ROOT, f)
        s = open(path, encoding='utf-8').read()
        new = '\n'.join(li(p, pre) for p in items)
        s = re.sub(r'(<ul class="posts"[^>]*>\n?)(.*?)(\n?</ul>)', lambda m: m.group(1) + new + m.group(3),
                   s, count=1, flags=re.S)
        open(path, 'w', encoding='utf-8').write(s)
    # Home page, second screen: the latest writings (right-hand column).
    hp = os.path.join(ROOT, 'index.html')
    hs = open(hp, encoding='utf-8').read()
    if '<!-- writings:start -->' in hs:
        items = '\n'.join(f'<li><a href="/blog/posts/{p["slug"]}.html" data-heart-for="{heart_key(p["slug"])}">{esc(p["title"])}</a>'
                          f'<div class="meta"><span>{nice(p["date"])}</span>{heart_button(heart_key(p["slug"]))}</div></li>'
                          for p in posts[:HOME_WRITINGS])
        hs = re.sub(r'(<!-- writings:start -->\n)(.*?)(<!-- writings:end -->)', lambda m: m.group(1) + items + '\n' + m.group(3), hs, flags=re.S)
        open(hp, 'w', encoding='utf-8').write(hs)
    lp = os.path.join(ROOT, 'llms.txt')
    if os.path.exists(lp):
        def md(p):
            return f'- [{p["title"]}]({BASE}blog/posts/{p["slug"]}.html) ({nice(p["date"])}): {p["desc"]}'
        body = '\n'.join(md(p) for p in posts)
        lt = open(lp, encoding='utf-8').read()
        lt = re.sub(r'(<!-- posts:start -->\n)(.*?)(\n<!-- posts:end -->)', lambda m: m.group(1) + body + m.group(3), lt, flags=re.S)
        open(lp, 'w', encoding='utf-8').write(lt)
    print(f'lists rebuilt: {len(posts)} posts')


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--slug')
    ap.add_argument('--title')
    ap.add_argument('--description')
    ap.add_argument('--date')
    ap.add_argument('--body')
    ap.add_argument('--lists-only', action='store_true')
    a = ap.parse_args()
    if not a.lists_only:
        missing = [k for k in ('slug', 'title', 'description', 'date', 'body') if not getattr(a, k)]
        if missing:
            ap.error('missing: ' + ', '.join(missing))
        write_post(a)
    rebuild_lists()
    import build_desk  # noqa: E402  (same folder)
    build_desk.build()
