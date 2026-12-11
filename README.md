# rahul-sahu.github.io

Rahul Sahu's personal website, with the blog under `/blog`.

- `index.html`: home page (the illustrated desk; self-contained, doesn't use `style.css`)
- `tools/desk.html`: the illustrated desk. It's copied into the home page, the unlisted `featured-work/` page and the footer of every blog page by `python3 tools/build_desk.py` (the post tool runs it for you); styles and behaviour are in `assets/desk.css` and `assets/desk.js`
- `assets/hearts.js`: the heart button on blog posts. Counts are kept by the free Abacus counter API; opening a post adds 1 and every click adds 1. It only counts on the live site
- `llms.txt`: a plain summary of Rahul for AI agents; its Writing list is updated by `tools/new_post.py`
- `assets/stamps/`: stamp pictures for the home page (Fluent Emoji by Microsoft, MIT licence)
- `about.html`: about page
- `blog/index.html`: list of posts
- `blog/posts/`: one HTML file per post
- `style.css`: shared styles for every page

To add a post, copy `blog/posts/developers-on-tiktok.html`, change the content, and add it to the list in `blog/index.html` (or run `python3 tools/new_post.py`, which does it for you).
