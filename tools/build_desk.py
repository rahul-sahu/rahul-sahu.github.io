#!/usr/bin/env python3
"""Copy the illustrated desk (tools/desk.html) into the home page, and make it
the footer of every blog page. Also keeps the blog header (Writings / About)
and the heart buttons on posts the same everywhere. Safe to run again.

    python3 tools/build_desk.py
"""
import datetime, glob, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LINKS = '<link rel="stylesheet" href="/assets/desk.css">\n<script src="/assets/desk.js" defer></script>\n'
HEARTS_JS = '<script src="/assets/hearts.js" defer></script>\n'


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
HEART_BTN = f'<button type="button" class="heart">{HEART_SVG}<span class="heart-n"></span></button>'
HEART_TOP = f'<!-- hearts:top --><div class="hearts">{HEART_BTN}</div>'
HEART_END = (f'<!-- hearts:end --><div class="hearts end">{HEART_BTN}'
             '<span>Liked it? Send a heart. Click as many times as you like.</span></div>')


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
    # Hearts on posts: one under the byline, one at the end.
    if is_post:
        if '<!-- hearts:top -->' not in s:
            s = re.sub(r'(<p class="by">.*?</p>)', lambda m: m.group(1) + '\n    ' + HEART_TOP, s, count=1, flags=re.S)
        if '<!-- hearts:end -->' not in s:
            s = s.replace('  </article>', '    ' + HEART_END + '\n  </article>', 1)
        if '/assets/hearts.js' not in s:
            s = s.replace('</head>', HEARTS_JS + '</head>', 1)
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
        s = re.sub(r'(<!-- desk:start -->\n)(.*?)(<!-- desk:end -->)', lambda m: m.group(1) + desk + m.group(3), s, flags=re.S)
        open(path, 'w', encoding='utf-8').write(s)
    print(f'desk copied into {len(pages)} pages')


if __name__ == '__main__':
    build()
