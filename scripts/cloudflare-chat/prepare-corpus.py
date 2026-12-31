"""Extrait le prompt, les parametres Mistral et le CV depuis le Space local."""

import argparse
import ast
import json
from pathlib import Path


def extract_harness(path):
    module = ast.parse(path.read_text(encoding="utf-8"))
    assignments = {
        node.targets[0].id: node.value
        for node in module.body
        if isinstance(node, ast.Assign)
        and len(node.targets) == 1
        and isinstance(node.targets[0], ast.Name)
    }
    constants = (
        "CHAT_COMPLETIONS_URL",
        "MODERATIONS_URL",
        "CHAT_MODELS",
        "moderation_model",
        "MISTRAL_MAX_ATTEMPTS",
        "MISTRAL_RETRY_BASE_DELAY_SECONDS",
        "MISTRAL_RETRY_MAX_DELAY_SECONDS",
        "RATE_LIMIT_MESSAGE",
        "GENERIC_API_ERROR_MESSAGE",
    )
    config = {name: ast.literal_eval(assignments[name]) for name in constants}
    config["FALLBACK_STATUS_CODES"] = sorted(
        ast.literal_eval(assignments["FALLBACK_STATUS_CODES"].args[0])
    )
    options = assignments["CHAT_OPTIONS"]
    config["CHAT_OPTIONS"] = {
        ast.literal_eval(key): ast.literal_eval(
            assignments[value.id] if isinstance(value, ast.Name) else value
        )
        for key, value in zip(options.keys, options.values)
    }
    prompt_func = next(
        node
        for node in module.body
        if isinstance(node, ast.FunctionDef)
        and node.name == "construire_prompt_systeme"
    )
    prompt = next(
        node.value for node in prompt_func.body if isinstance(node, ast.Return)
    )
    before_data, data_expression, before_date, date_expression, end = prompt.values
    expected_data = 'json.dumps(donnees, separators=(",", ":"), ensure_ascii=False)'
    if ast.dump(data_expression.value) != ast.dump(
        ast.parse(expected_data, mode="eval").body
    ):
        raise ValueError("Format des données du prompt modifié dans le Space")
    if (
        not isinstance(date_expression.value, ast.Name)
        or date_expression.value.id != "date_jour"
    ):
        raise ValueError("Format de la date du prompt modifié dans le Space")
    return {
        "mistral": config,
        "prompt": [part.value for part in (before_data, before_date, end)],
    }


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
        **extract_harness(args.space / "app.py"),
    }
    destination = Path(__file__).with_name("corpus.generated.json")
    destination.write_text(
        json.dumps(corpus, ensure_ascii=False) + "\n", encoding="utf-8"
    )
    print(f"{destination.name} : {len(corpus['data'])} sections")


if __name__ == "__main__":
    main()
