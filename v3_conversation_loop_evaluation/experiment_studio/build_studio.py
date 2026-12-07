"""Build experiment-studio.html, a single self-contained page.

Reads the saved interviews, journeys, product packs and screens that are
embedded in ../conversation-loop-evaluation-dashboard.html (the v3 dashboard),
adds the extra interviews and product packs in
../expanded_runs/expanded_runs.json when present, and inlines them with the
studio's CSS and JavaScript. Nothing in the v3 folder is modified.

    cd v3_conversation_loop_evaluation/experiment_studio
    python3 build_studio.py
"""

import json
import os
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
SOURCE = HERE.parent / "conversation-loop-evaluation-dashboard.html"
EXPANDED = HERE.parent / "expanded_runs" / "expanded_runs.json"
sys.path.insert(0, str(HERE.parent / "expanded_runs"))
from persona_matrix import apply_to_studio_data  # noqa: E402
OUT = HERE / "experiment-studio.html"
DEMO_OUT = HERE / "persona-demo.html"
JS_ORDER = ["judge_rubric.js", "core.js", "judge2.js", "design.js", "interviews.js", "evaluate.js", "compare.js", "app.js"]
KEEP = ["persona_texts", "format_block", "cycles", "products", "sessions", "azure_default", "insights"]


def load_v3_data():
    html = SOURCE.read_text(encoding="utf-8")
    marker = "const D = "
    start = html.index(marker) + len(marker)
    data, _ = json.JSONDecoder().raw_decode(html[start:])
    data = {k: data[k] for k in KEEP if k in data}
    if EXPANDED.exists():
        extra = json.loads(EXPANDED.read_text(encoding="utf-8"))
        for key in ("products", "sessions"):
            data[key] = {**extra.get(key, {}), **data[key]}
    apply_to_studio_data(data)
    return data


def cloud_defaults():
    cloud = {
        "enabled": str(os.environ.get("STUDIO_FIREBASE_ENABLED", "")).lower() in {"1", "true", "yes", "on"},
        "workspaceId": os.environ.get("STUDIO_FIREBASE_WORKSPACE_ID", "accenture-northwestern-eval"),
        "passcode": os.environ.get("STUDIO_SHARED_PASSCODE", ""),
        "firebase": {
            "apiKey": os.environ.get("STUDIO_FIREBASE_API_KEY", ""),
            "authDomain": os.environ.get("STUDIO_FIREBASE_AUTH_DOMAIN", ""),
            "projectId": os.environ.get("STUDIO_FIREBASE_PROJECT_ID", ""),
            "appId": os.environ.get("STUDIO_FIREBASE_APP_ID", ""),
            "storageBucket": os.environ.get("STUDIO_FIREBASE_STORAGE_BUCKET", ""),
            "messagingSenderId": os.environ.get("STUDIO_FIREBASE_MESSAGING_SENDER_ID", ""),
        },
    }
    return cloud


def main():
    data = load_v3_data()
    payload = json.dumps(data, ensure_ascii=False).replace("</", "<\\/")
    cloud_payload = json.dumps(cloud_defaults(), ensure_ascii=False).replace("</", "<\\/")

    template = (HERE / "studio_template.html").read_text(encoding="utf-8")
    css = (HERE / "studio.css").read_text(encoding="utf-8")
    js = "\n\n".join((HERE / "js" / name).read_text(encoding="utf-8") for name in JS_ORDER)
    page = (
        template.replace("/*__CSS__*/", css)
        .replace("/*__JS__*/", js)
        .replace("/*__DATA__*/", payload)
        .replace("/*__CLOUD__*/", cloud_payload)
    )
    OUT.write_text(page, encoding="utf-8")

    demo_template = (HERE / "demo_template.html").read_text(encoding="utf-8")
    demo_css = (HERE / "demo.css").read_text(encoding="utf-8")
    demo_js = (HERE / "demo.js").read_text(encoding="utf-8")
    demo_page = (
        demo_template.replace("/*__DEMO_CSS__*/", demo_css)
        .replace("/*__DEMO_JS__*/", demo_js)
        .replace("/*__DATA__*/", payload)
        .replace("/*__CLOUD__*/", cloud_payload)
    )
    DEMO_OUT.write_text(demo_page, encoding="utf-8")

    sessions = len(data["sessions"])
    print(f"Wrote {OUT.name} ({OUT.stat().st_size / 1024:.0f} KB) with {sessions} saved interviews.")
    print(f"Wrote {DEMO_OUT.name} ({DEMO_OUT.stat().st_size / 1024:.0f} KB).")


if __name__ == "__main__":
    main()
