import os
import sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def _create(client, title):
    return client.post("/api/entries/", json={"title": title, "content": "body", "project_names": []}).json()


def _put(client, entry, **extra):
    body = {"title": entry["title"], "content": entry["content"], "project_names": [], **extra}
    return client.put(f"/api/entries/{entry['id']}", json=body)


def test_new_entry_is_unpinned(auth_client):
    assert _create(auth_client, "a")["pinned"] is False


def test_pin_entry(auth_client):
    entry = _create(auth_client, "a")
    response = _put(auth_client, entry, pinned=True)
    assert response.status_code == 200
    assert response.json()["pinned"] is True


def test_update_without_pinned_keeps_pin(auth_client):
    entry = _create(auth_client, "a")
    _put(auth_client, entry, pinned=True)
    response = _put(auth_client, entry)
    assert response.json()["pinned"] is True


def test_list_puts_pinned_entries_first(auth_client):
    old = _create(auth_client, "old")
    _create(auth_client, "new")
    _put(auth_client, old, pinned=True)
    titles = [e["title"] for e in auth_client.get("/api/entries/").json()]
    assert titles == ["old", "new"]
