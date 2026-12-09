#!/usr/bin/env python3
"""Copy the illustrated desk (tools/desk.html) into the home page and the
end of every blog page. Safe to run again: it replaces what's between the
desk:start / desk:end markers and only adds the section or links if missing.

    python3 tools/build_desk.py
"""
import glob, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LINKS = '<link rel="stylesheet" href="/assets/desk.css">\n<script src="/assets/desk.js" defer></script>\n'
SECTION = ('<section class="desk-band" aria-label="Rahul\'s desk"><div class="desk-wrap">\n'
           '<!-- desk:start -->\n<!-- desk:end -->\n'
           '<p class="desk-note">That\'s my desk. Poke around, or head <a href="/">home</a>.</p>\n'
           '</div></section>\n')


def build():
    desk = open(os.path.join(ROOT, 'tools', 'desk.html'), encoding='utf-8').read()
    pages = ['index.html', 'blog/index.html', 'featured-work/index.html'] + sorted(glob.glob(os.path.join(ROOT, 'blog', 'posts', '*.html')))
    for p in pages:
        path = p if os.path.isabs(p) else os.path.join(ROOT, p)
        s = open(path, encoding='utf-8').read()
        if '<!-- desk:start -->' not in s:
            s = s.replace('<footer class="foot band"', SECTION + '<footer class="foot band"', 1)
        if '/assets/desk.css' not in s:
            s = s.replace('</head>', LINKS + '</head>', 1)
        elif '/assets/desk.js' not in s:
            s = s.replace('</body>', '<script src="/assets/desk.js" defer></script>\n</body>', 1)
        s = re.sub(r'(<!-- desk:start -->\n)(.*?)(<!-- desk:end -->)', lambda m: m.group(1) + desk + m.group(3), s, flags=re.S)
        open(path, 'w', encoding='utf-8').write(s)
    print(f'desk copied into {len(pages)} pages')


if __name__ == '__main__':
    build()
