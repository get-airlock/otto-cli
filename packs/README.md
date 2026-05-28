# Otto Skill Packs

A skill pack is a bundle of domain knowledge that lets a **cheap** model
(Haiku, DeepSeek, Gemini Flash) produce **frontier-quality output** on a
narrow task. Packs are the field manuals that close the gap.

## Why

A bare Haiku call extracting a Brazilian contract invents a schema, mixes
languages, and returns currency as strings. A Haiku call primed with the
`br-contract-extraction` pack returns the exact JSON schema specified,
normalizes R$ to numbers, converts DD/MM/YYYY to ISO, and flags ambiguity.

Same model. Same price. The pack is doing the work that frontier reasoning
would otherwise have to do — encoded once, reused forever.

## Pack layout

```
<pack-id>/
├── pack.yaml          # required — manifest
├── field-manual.md    # required — injected into the system prompt
├── examples.md        # optional — few-shot examples
└── eval.yaml          # optional — benchmark cases (future)
```

### `pack.yaml` fields

```yaml
id: kebab-case-identifier          # required, globally unique
name: Human Readable Name          # required
description: >-                    # required, 1–3 sentences
  What the pack does and why it exists.
language: pt-BR                    # optional, ISO language code
tags:                              # optional, for discovery
  - legal
  - extraction
recommended_model: anthropic/claude-haiku-4.5   # optional, overrides router
version: "0.1.0"                   # optional, semver
author: Your Name or Org           # optional
```

The YAML parser is deliberately minimal — supports flat scalars, `>-` folded
blocks, and simple string arrays. No anchors, nested objects, or references.

### `field-manual.md`

This is the heart of the pack. It's prepended to the system prompt
whenever the pack is active. Structure it like a dossier:

1. **Response protocol** — how should the model respond? (JSON? Markdown?
   Refuse if out of scope?)
2. **Output schema** — if producing structured data, show the exact shape.
3. **Domain cheat-sheet** — the non-obvious domain knowledge (date formats,
   document patterns, vocabulary the model wouldn't already have).
4. **What NOT to do** — explicit anti-patterns. Models over-optimize for
   "being helpful" and will happily invent fields or translate content when
   you want it preserved verbatim.

### `examples.md`

Optional but powerful. Include 2–5 realistic input/output pairs. Especially
valuable when:
- The schema is non-obvious
- Edge cases matter (OCR errors, partial data, out-of-scope inputs)
- The model needs to see *what NOT to extract* from a malformed document

## Installing packs

- **Bundled packs** ship in `otto-cli/packs/`.
- **User packs** go in `~/.otto/packs/<pack-id>/`.
- User packs override bundled packs with the same id.

## Using packs

```bash
otto

# Inside the REPL:
/packs                          # list installed packs
/pack br-contract-extraction    # activate
# ... chat with the pack active ...
/pack off                       # deactivate
```

When a pack is active:
- Its field manual + examples are injected into the system prompt.
- Its `recommended_model` overrides the router (if found in the model pool).
- The REPL prompt shows `[pack:<id>]` so you always know you're in a pack.

## Writing a new pack

1. Copy an existing pack directory as a template.
2. Edit `pack.yaml` with a new id, name, description.
3. Rewrite `field-manual.md` for your domain. Be specific. Anti-patterns matter.
4. Add 2–3 examples covering the main cases + one edge case.
5. Test with your cheapest target model first — if it fails there, the pack
   isn't specific enough, not the other way around.
6. Drop it in `~/.otto/packs/<your-id>/` and run `/packs` to verify.

## What makes a good pack

- **Narrow scope.** "Extract Brazilian contracts" beats "handle legal docs"
  beats "do legal stuff."
- **Concrete schema.** Output a defined shape; don't leave the model to
  decide. Parseable > prose.
- **Refusal rules.** Tell the pack what to do when the input is out of
  scope. Otherwise cheap models will hallucinate their way through.
- **Cheat-sheets over explanations.** "CNPJ format: XX.XXX.XXX/XXXX-XX"
  is worth more than a paragraph explaining what a CNPJ is.
- **Test on the cheapest target first.** If Haiku 4.5 can't do it with
  your pack, Gemini Flash definitely can't.

## Philosophy

Frontier models encode billions of dollars of implicit domain knowledge
that most tasks don't need. Packs let you pay once (authoring time) instead
of every call (frontier-model tax). That's the unlock for developers in
markets where frontier inference costs aren't affordable.

This is the same reason you don't ask a surgeon to sharpen pencils. Match
the model to the task, and give the model the manual.
