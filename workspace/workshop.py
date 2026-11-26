"""Generate controlled prompts and safely restore the workshop learner file."""

from __future__ import annotations

import argparse
import ast
from pathlib import Path
import sys
import unicodedata


WORKSPACE = Path(__file__).resolve().parent
ROOT = WORKSPACE.parent
STARTER = ROOT / "examples" / "starter" / "lighting.py"
ASSUMPTIONS = WORKSPACE / "docs" / "assumptions.md"
PROJECT_NOTES = ROOT / "docs" / "project-notes.md"
VARIANTS = {
    name: ROOT / "examples" / name / "lighting.py"
    for name in ("starter", "reference", "incorrect")
}

TASK = (
    "Update only the `estimate_zone` function in `lighting.py` to apply "
    "the controls calculation while preserving the existing return keys and their "
    "meanings. The input has already been validated."
)
OUTPUT_REQUEST = (
    "Return a complete replacement for `estimate_zone` only, in a Python code block. "
    "Do not change validation, formatting, the CLI, tests, JSON data, or any other "
    "file. Include no explanation."
)
INCOMPLETE_RULE_REPLACEMENTS = (
    (
        " only when `controls_eligible` is true **and** `emergency` is false",
        " only when `controls_eligible` is true",
    ),
    (
        "- Emergency zones are never eligible for the control reduction. "
        "They still receive the fixture-wattage change.\n",
        "",
    ),
)


def original_function() -> str:
    """Return estimate_zone from the preserved starter, never the learner file."""
    source = STARTER.read_text(encoding="utf-8")
    tree = ast.parse(source, filename=str(STARTER))
    function = next(
        (
            node
            for node in tree.body
            if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef))
            and node.name == "estimate_zone"
        ),
        None,
    )
    if function is None or function.end_lineno is None:
        raise ValueError(f"estimate_zone was not found in {STARTER}")
    return "\n".join(source.splitlines()[function.lineno - 1 : function.end_lineno])


def authoritative_rules(*, incomplete: bool = False) -> str:
    """Read the calculation contract from the workshop's authoritative notes."""
    source = ASSUMPTIONS.read_text(encoding="utf-8")
    start_marker = "## Annual energy calculations\n"
    end_marker = "\n## Input contract"
    if start_marker not in source or end_marker not in source:
        raise ValueError(f"calculation rules were not found in {ASSUMPTIONS}")
    rules = source.split(start_marker, 1)[1].split(end_marker, 1)[0].strip()
    if incomplete:
        for old, new in INCOMPLETE_RULE_REPLACEMENTS:
            if old not in rules:
                raise ValueError("the authoritative emergency-control rule has changed")
            rules = rules.replace(old, new, 1)
    return rules


def normalize_prompt(text: str) -> str:
    """Use NFC Unicode, LF newlines, and exactly one final newline for byte counts."""
    normalized = unicodedata.normalize("NFC", text.replace("\r\n", "\n").replace("\r", "\n"))
    return normalized.rstrip("\n") + "\n"


def prompt_text(kind: str) -> str:
    if kind not in {"focused", "noisy", "incomplete"}:
        raise ValueError(f"unknown prompt kind: {kind}")

    rules = authoritative_rules(incomplete=(kind == "incomplete"))
    sections = [
        "Task\n====\n" + TASK,
        "Original starter function\n=========================\n"
        "Use this preserved starter code as the source for the function being changed; "
        "do not infer the original from the learner's current file.\n\n"
        "```python\n"
        + original_function()
        + "\n```",
        "Authoritative calculation rules\n================================\n" + rules,
        "Requested output\n================\n" + OUTPUT_REQUEST,
    ]
    prompt = "\n\n".join(sections)
    if kind == "noisy":
        notes = PROJECT_NOTES.read_text(encoding="utf-8")
        prompt += (
            "\n\nUnrelated notes section (synthetic; intentionally unrelated to the task)\n"
            "======================================================================\n"
            + notes.strip()
        )
    return normalize_prompt(prompt)


def byte_length(text: str) -> int:
    return len(normalize_prompt(text).encode("utf-8"))


def compare_prompts() -> str:
    focused = prompt_text("focused")
    noisy = prompt_text("noisy")
    incomplete = prompt_text("incomplete")
    focused_bytes = byte_length(focused)
    noisy_bytes = byte_length(noisy)
    incomplete_bytes = byte_length(incomplete)
    reduction = (noisy_bytes - focused_bytes) / noisy_bytes * 100 if noisy_bytes else 0
    status = "PASS" if reduction >= 60 else "FAIL"
    return "\n".join(
        (
            f"focused: {focused_bytes} normalized UTF-8 bytes",
            f"noisy: {noisy_bytes} normalized UTF-8 bytes",
            f"incomplete: {incomplete_bytes} normalized UTF-8 bytes",
            f"focused reduction vs noisy: "
            f"({noisy_bytes} - {focused_bytes}) / {noisy_bytes} = {reduction:.4f}%",
            f"60% target: {status}",
            "These are normalized byte counts, not token counts or full-context measurements.",
        )
    )


def restore_variant(variant: str) -> str:
    source_path = VARIANTS[variant]
    target_path = WORKSPACE / "lighting.py"
    target_path.write_bytes(source_path.read_bytes())
    return f"Restored lighting.py from the {variant} example."


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Build controlled lighting-workshop prompts and restore one learner file."
    )
    commands = parser.add_subparsers(dest="command", required=True)

    prompt_parser = commands.add_parser("prompt", help="print a prepared prompt")
    prompt_parser.add_argument("kind", choices=("focused", "noisy", "incomplete"))

    commands.add_parser("compare", help="compare normalized prompt byte lengths")

    restore_parser = commands.add_parser(
        "restore", help="restore only lighting.py from a labeled variant"
    )
    restore_parser.add_argument("variant", choices=tuple(VARIANTS))
    restore_parser.add_argument(
        "--confirm",
        action="store_true",
        help="required acknowledgement before overwriting lighting.py",
    )
    return parser


def main(argv: list[str] | None = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)
    try:
        if args.command == "prompt":
            sys.stdout.buffer.write(prompt_text(args.kind).encode("utf-8"))
        elif args.command == "compare":
            print(compare_prompts())
        elif args.command == "restore":
            if not args.confirm:
                parser.error("restore requires the explicit --confirm flag")
            print(restore_variant(args.variant))
    except (OSError, UnicodeError, SyntaxError, ValueError) as error:
        print(f"Error: {error}", file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
