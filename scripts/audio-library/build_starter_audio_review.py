"""Build private listening pages from verified starter audio receipts."""
import argparse
from collections import defaultdict
import hashlib
from html import escape
from pathlib import Path

from sitewide_hd import read

STYLE = """<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>
body{font:16px system-ui;max-width:850px;margin:2rem auto;padding:0 1rem;color:#18252b}
a{color:#005a78}h2{margin-top:2rem}article{border-top:1px solid #ddd;padding:1rem 0}
audio{display:block;width:100%;margin:.5rem 0}button{font:inherit;padding:.5rem .8rem}
small{overflow-wrap:anywhere}
</style>"""


def build(output):
    review = output / "listening-review"
    review.mkdir(exist_ok=True)
    courses = defaultdict(list)
    for path in (output / "private-clips").glob("*.json"):
        row = read(path)
        audio = path.with_suffix(".mp3")
        if not audio.is_file() or hashlib.sha256(audio.read_bytes()).hexdigest() != row["sha256"]:
            continue
        for context in row["contexts"]:
            platform, course, lesson = context.split(":", 2)
            courses[platform, course, row["language"]].append((lesson, row))

    links = []
    for (platform, course, language), rows in sorted(courses.items()):
        filename = hashlib.sha256(f"{platform}/{course}/{language}".encode()).hexdigest()[:20] + ".html"
        title = f"{language} · {course} · {platform}"
        page = [f"<!doctype html><html lang='en'>{STYLE}<title>{escape(title)}</title>",
                "<a href='index.html'>All starter audio</a>", f"<h1>{escape(title)}</h1>",
                "<p>Listen to the exact clip before checking the approval box. Pending clips stay private.</p>",
                "<button id='export'>Download approved clip hashes</button>"]
        checked_ids = set()
        prior = None
        for lesson, row in sorted(rows, key=lambda item: (item[0].zfill(4), item[1]["text"], item[1]["voice"])):
            key = row["id"]
            if key in checked_ids:
                continue
            checked_ids.add(key)
            if lesson != prior:
                page.append(f"<h2>{escape(lesson)}</h2>")
                prior = lesson
            page.append(
                f"<article><strong lang='{escape(row['locale'])}'>{escape(row['text'])}</strong>"
                f"<audio controls preload='none' src='../private-clips/{key}.mp3'></audio>"
                f"<small>{escape(row['voice'])}</small><br>"
                f"<label><input type='checkbox' data-id='{key}' data-sha='{row['sha256']}'> Approve this recording</label></article>"
            )
        page.append("""<script>
document.querySelector('#export').onclick=()=>{
  const approved=Object.fromEntries([...document.querySelectorAll('[data-id]:checked')]
    .map(box=>[box.dataset.id,box.dataset.sha]));
  if(!Object.keys(approved).length)return;
  const url=URL.createObjectURL(new Blob([JSON.stringify(approved,null,2)+'\\n'],
    {type:'application/json'}));
  const link=document.createElement('a');
  link.href=url;link.download='starter-approved-clips.json';link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
};
</script></html>""")
        (review / filename).write_text("\n".join(page))
        links.append(f"<li><a href='{filename}'>{escape(title)}</a> · {len(checked_ids)} clips</li>")
    (review / "index.html").write_text("\n".join([
        f"<!doctype html><html lang='en'>{STYLE}<title>Starter audio review</title>",
        "<h1>Private starter audio review</h1>",
        "<p>Only technically validated recordings saved so far appear here.</p>",
        "<ul>", *links, "</ul></html>",
    ]))
    print(f"Wrote {len(links)} private starter review pages")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True)
    build(parser.parse_args().output)
