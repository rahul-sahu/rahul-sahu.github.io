#!/usr/bin/env python3
"""Copy the illustrated desk (tools/desk.html) into the home page, and make it
the footer of every blog page. Also keeps the blog header (Writings / About)
and the heart buttons on posts the same everywhere. Safe to run again.

    python3 tools/build_desk.py
"""
import datetime, glob, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LINKS = '<link rel="stylesheet" href="/assets/desk.css">\n<script src="/assets/desk.js" defer></script>\n'


def header(current):
    cur = ' aria-current="page"' if current else ''
    return ('<header class="site band" style="padding-block:20px"><div class="col">'
            '<a class="name" href="/">Rahul Sahu</a>'
            f'<nav><a href="/blog/"{cur}>Writings</a><a href="/">About</a></nav></div></header>')


def footer(year):
    return ('<footer class="desk-band desk-foot" aria-label="Rahul\'s desk"><div class="desk-wrap">\n'
            '<!-- desk:start -->\n<!-- desk:end -->\n'
            '<p class="desk-note">That\'s my desk. Poke around, or head <a href="/">home</a>.</p>\n'
            f'<p class="copy">© {year} Rahul Sahu</p>\n'
            '</div></footer>')


HEART_SVG = ('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.2-9.3C1.6 7.8 3.8 4.5 7.2 4.5c2 0 '
             '3.6 1.1 4.8 2.8 1.2-1.7 2.8-2.8 4.8-2.8 3.4 0 5.6 3.3 4.4 6.7-1.7 4.7-9.2 9.3-9.2 9.3z"/></svg>')


def heart_btn(key):
    return f'<button type="button" class="heart" data-heart-key="{key}">{HEART_SVG}<span class="heart-n"></span></button>'


def blog_page(s, path):
    is_index = path.endswith(os.path.join('blog', 'index.html'))
    is_post = os.path.join('blog', 'posts') in path
    # Header: Writings + About (About goes to the home page for now).
    s = re.sub(r'<header class="site band".*?</header>', lambda m: header(is_index or is_post), s, count=1, flags=re.S)
    # Footer: the desk band and the old © footer become one desk footer.
    m = re.search(r'©\s*(\d{4})', s)
    year = m.group(1) if m else str(datetime.date.today().year)
    if '<footer class="desk-band desk-foot"' not in s:
        s, n = re.subn(r'<section class="desk-band".*?</section>\s*<footer class="foot band".*?</footer>',
                       lambda m: footer(year), s, count=1, flags=re.S)
        if not n:
            s = re.sub(r'<footer class="foot band".*?</footer>', lambda m: footer(year), s, count=1, flags=re.S)
    # Hearts on posts: one under the byline, one at the end (key = the post's slug).
    if is_post:
        key = re.sub(r'[^A-Za-z0-9_.-]', '-', os.path.basename(path)[:-5])[:64]
        s = re.sub(r'\s*<!-- hearts:(top|end) -->.*?</div>', '', s)  # rebuild them each time
        s = re.sub(r'(<p class="by">.*?</p>)', lambda m: m.group(1) + f'\n    <!-- hearts:top --><div class="hearts">{heart_btn(key)}</div>', s, count=1, flags=re.S)
        s = s.replace('  </article>', f'    <!-- hearts:end --><div class="hearts end">{heart_btn(key)}</div>\n  </article>', 1)
    # The heart component on every blog page (posts and the Writings list).
    if '/assets/hearts.css' not in s:
        s = s.replace('</head>', '<link rel="stylesheet" href="/assets/hearts.css">\n</head>', 1)
    if 'abacus.jasoncameron.dev' not in s:  # start connecting to the counter service early
        s = s.replace('<link rel="stylesheet" href="/assets/hearts.css">', '<link rel="preconnect" href="https://abacus.jasoncameron.dev" crossorigin>\n<link rel="stylesheet" href="/assets/hearts.css">', 1)
    if '/assets/hearts.js' not in s:
        s = s.replace('</head>', '<script src="/assets/hearts.js" defer></script>\n</head>', 1)
    return s


def build():
    desk = open(os.path.join(ROOT, 'tools', 'desk.html'), encoding='utf-8').read()
    blog = ['blog/index.html'] + sorted(glob.glob(os.path.join(ROOT, 'blog', 'posts', '*.html')))
    pages = ['index.html', 'featured-work/index.html'] + blog  # featured-work has the desk in its body
    for p in pages:
        path = p if os.path.isabs(p) else os.path.join(ROOT, p)
        s = open(path, encoding='utf-8').read()
        if p not in ('index.html', 'featured-work/index.html'):
            s = blog_page(s, path)
        if '/assets/desk.css' not in s:
            s = s.replace('</head>', LINKS + '</head>', 1)
        elif '/assets/desk.js' not in s:
            s = s.replace('</body>', '<script src="/assets/desk.js" defer></script>\n</body>', 1)
        page_desk = desk
        if p == 'index.html':  # on the home page the notebook scrolls down to the Writings list
            page_desk = desk.replace('<a href="/blog/" class="hit h-write"', '<a href="#writings" class="hit h-write"')
            page_desk = page_desk.replace('<a href="/#more" class="hit h-proj"', '<a href="#more" class="hit h-proj"')
        s = re.sub(r'(<!-- desk:start -->\n)(.*?)(<!-- desk:end -->)', lambda m: m.group(1) + page_desk + m.group(3), s, flags=re.S)
        # The chess puzzle that flips up from the desk's chessboard (assets/chess.js).
        if '/assets/chess.css' not in s:
            s = s.replace('</head>', '<link rel="stylesheet" href="/assets/chess.css">\n<script src="/assets/chess.js" defer></script>\n</head>', 1)
        open(path, 'w', encoding='utf-8').write(s)
    print(f'desk copied into {len(pages)} pages')


if __name__ == '__main__':
    build()
