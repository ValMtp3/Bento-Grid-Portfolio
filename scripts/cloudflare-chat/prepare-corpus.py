"""Prepare le CV et les mots-cles du Space pour le bundle Cloudflare."""

import argparse
import ast
import json
from pathlib import Path


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "space", type=Path, help="Dossier local du Space avec data.json et sections.py"
    )
    args = parser.parse_args()

    data = json.loads((args.space / "data.json").read_text(encoding="utf-8"))
    sections = ast.parse((args.space / "sections.py").read_text(encoding="utf-8"))
    names = {
        "NOYAU_INFOS": "core",
        "INTENTS_NOYAU": "coreKeywords",
        "INTENTS_SECTIONS": "intents",
    }
    keywords = {}
    for node in sections.body:
        if not isinstance(node, ast.Assign) or len(node.targets) != 1:
            continue
        target = node.targets[0]
        if isinstance(target, ast.Name) and target.id in names:
            keywords[names[target.id]] = ast.literal_eval(node.value)

    if (
        not isinstance(data, dict)
        or not data.get("nom")
        or set(keywords) != set(names.values())
    ):
        parser.error("Données du CV ou règles de sélection incomplètes")

    # On embarque les sections utilisées par le chatbot, sans métadonnées ni nouveaux champs imprévus.
    includes = set(keywords["core"]) | set(keywords["intents"])
    corpus = {
        "data": {key: value for key, value in data.items() if key in includes},
        **keywords,
    }
    destination = Path(__file__).with_name("corpus.generated.json")
    destination.write_text(
        json.dumps(corpus, ensure_ascii=False) + "\n", encoding="utf-8"
    )
    print(f"{destination.name} : {len(corpus['data'])} sections")


if __name__ == "__main__":
    main()
