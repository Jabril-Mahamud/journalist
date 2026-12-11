import io
import json
import os
import sys
import zipfile
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from auth import get_current_user
from main import app


def _create(client, title, content="body", projects=()):
    return client.post(
        "/api/entries/", json={"title": title, "content": content, "project_names": list(projects)}
    ).json()


def test_export_requires_auth(client):
    assert client.get("/api/entries/export").status_code in (401, 403)


def test_export_json(auth_client):
    _create(auth_client, "First", "hello", ["work"])
    response = auth_client.get("/api/entries/export?format=json")
    assert response.status_code == 200
    assert "attachment" in response.headers["content-disposition"]
    entries = json.loads(response.content)["entries"]
    assert [e["title"] for e in entries] == ["First"]
    assert entries[0]["projects"][0]["name"] == "work"


def test_export_markdown_zip(auth_client):
    entry = _create(auth_client, 'Quotes "and" colons: ok', "# Day\nbody", ["life"])
    _create(auth_client, 'Quotes "and" colons: ok', "same title, same day")
    response = auth_client.get("/api/entries/export?format=markdown")
    assert response.headers["content-type"] == "application/zip"
    zf = zipfile.ZipFile(io.BytesIO(response.content))
    names = sorted(zf.namelist())
    assert len(names) == 2  # same title + day must not collide
    first = zf.read(next(n for n in names if n.endswith(f"-{entry['id']}.md"))).decode()
    assert first.startswith('---\ntitle: "Quotes \\"and\\" colons: ok"\n')
    assert 'projects: ["life"]' in first
    assert first.rstrip().endswith("# Day\nbody")


def test_export_only_includes_own_entries(auth_client, second_user):
    _create(auth_client, "mine")
    app.dependency_overrides[get_current_user] = lambda: second_user
    entries = json.loads(auth_client.get("/api/entries/export").content)["entries"]
    assert entries == []


def test_export_rejects_unknown_format(auth_client):
    assert auth_client.get("/api/entries/export?format=pdf").status_code == 422
