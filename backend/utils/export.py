import io
import json
import re
import zipfile
from datetime import datetime

import models
import schemas


def _slug(title: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")
    return slug[:60] or "entry"


def entry_filename(entry: models.JournalEntry) -> str:
    # id suffix: two entries on one day with the same title must not overwrite each other in the zip
    return f"{entry.created_at:%Y-%m-%d}-{_slug(entry.title)}-{entry.id}.md"


def entry_markdown(entry: models.JournalEntry) -> str:
    # json.dumps gives a quoted, escaped string that is also valid YAML
    front = [
        "---",
        f"title: {json.dumps(entry.title)}",
        f"created: {entry.created_at.isoformat()}",
        f"projects: {json.dumps([p.name for p in entry.projects])}",
        f"pinned: {str(bool(entry.pinned)).lower()}",
        "---",
        "",
    ]
    return "\n".join(front) + entry.content + "\n"


def entries_zip(entries: list[models.JournalEntry]) -> bytes:
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as zf:
        for entry in entries:
            zf.writestr(f"journal/{entry_filename(entry)}", entry_markdown(entry))
    return buf.getvalue()


def entries_json(entries: list[models.JournalEntry]) -> bytes:
    payload = {
        "exported_at": datetime.now().astimezone().isoformat(),
        "entries": [schemas.JournalEntry.model_validate(e).model_dump(mode="json") for e in entries],
    }
    return json.dumps(payload, indent=2, ensure_ascii=False).encode()
