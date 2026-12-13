# rahul-sahu.github.io

Rahul Sahu's personal website, with the blog under `/blog`.

- `index.html`: home page (the illustrated desk; self-contained, doesn't use `style.css`)
- `tools/desk.html`: the illustrated desk. It's copied into the home page, the unlisted `featured-work/` page and the footer of every blog page by `python3 tools/build_desk.py` (the post tool runs it for you); styles and behaviour are in `assets/desk.css` and `assets/desk.js`
- `assets/hearts.js` + `assets/hearts.css`: the heart (with a count) on posts and projects. One count per post (its slug) or project (`project-<name>`), kept by the free Abacus counter API. Only clicking a heart adds 1 (instantly); opening a page or clicking a link adds nothing. It only counts on the live site
- `assets/chess.js` + `assets/chess.css`: the chess puzzle that flips up when you click the desk's chessboard (Black to move, mate in 3 starting with ...Nf2+). Pieces in `assets/pieces/` are the "Fantasy" set by Maurizio Monge (MIT, see `assets/pieces/LICENSE.txt`)
- `llms.txt`: a plain summary of Rahul for AI agents; its Writing list is updated by `tools/new_post.py`
- `assets/stamps/`: stamp pictures for the home page (Fluent Emoji by Microsoft, MIT licence)
- `about.html`: about page
- `blog/index.html`: list of posts
- `blog/posts/`: one HTML file per post
- `style.css`: shared styles for every page

To add a post, copy `blog/posts/developers-on-tiktok.html`, change the content, and add it to the list in `blog/index.html` (or run `python3 tools/new_post.py`, which does it for you).
