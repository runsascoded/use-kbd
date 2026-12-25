# Omnibar: literal word matches before scattered subsequences

Status: done (see "As built").

From the EPC session (embankment.org's ⌘K palette, `use-kbd` dist `b329749` = `d2cab2d`), 2026-12-25.

## Problem

`searchActions` (`src/utils.ts`) sums weighted field scores: `label` ×3 via `fuzzyMatch` (a scattered subsequence of the whole query, space included), `searchText` ×1.5 via `strictMatch` (every term literal). So a long label holding the query's letters scattered outranks a row whose text holds every query word literally.

EPC's palette registers one action per page section: `label` = the section title, `searchText` = its blurb. Scores from `searchActions`, `use-kbd` at `d2cab2d`:

| query | label | score | fields |
|---|---|---|---|
| `mass timber` | Block 1: Mass Timber Bridge | 262.3 | label 70.5, searchText 34.0 |
| | Mayor Steven Fulop was the Featured Speaker at Coalition Annual Members Meeting | 75.2 | label 25.1 (**Ma**yor **S**teven … wa**s t**he …) |
| | Land Bridges | 50.9 | searchText 34.0 ("Carbon-negative mass timber bridges…") |
| | Block 1 Design | 50.8 | searchText 33.9 ("…first mass timber pedestrian bridge.") |
| `timber mass` | Land Bridges | 50.9 | searchText 34.0 |
| | Block 1: Mass Timber Bridge | 50.9 | searchText 34.0, **no label match** |
| | Block 1 Design | 50.8 | searchText 33.9 |

Two defects:

1. **A scattered label match beats literal words elsewhere.** The Fulop row ranks 2nd for `mass timber`, above two rows that say "mass timber" outright, and its highlight is the letter soup above.
2. **Words out of order get no label credit.** `timber mass` doesn't match the label "Block 1: Mass Timber Bridge" at all (the subsequence fails), so the best row ties with rows that only mention the words in their blurb.

Ryan's ask: multi-word literal hits rank above subsequences, word hits out of order still beat subsequences, and subsequences rank lowest.

`createSearchIndex` (`use-kbd/search`, `specs/done/omnibar-site-search.md`) already works this way for endpoint documents: every query word must start a word, and abbreviations rank after word matches, with no fuzzy subsequences on titles. Registered actions should rank the same way.

## Proposal: rank by tier, then by score

Each result gets a tier. Results sort by tier, then by score within it, where the score still includes `priority` and the placeholder boost.

1. **Label words.** Every query term occurs literally (case-insensitive substring, as in `strictMatch`) in the label, in any order. Within the tier, use `strictMatch`'s word-start / whole-word bonuses, plus a bonus when the terms appear in query order, and a larger one when they appear as the contiguous phrase. The label ×3 weighting and any literal hits in other fields add on top.
2. **Words anywhere.** Every term occurs literally somewhere across the label, `searchText`, `description`, keywords or `group`, but not all of them in the label. This covers the blurb-only hits above, and splits like `mass bridge` where one word is in the label and one in the blurb.
3. **Subsequences.** Nothing qualifies for tiers 1–2, but `fuzzyMatch` matches some field. This keeps typos and abbreviations (`mtb`, `timbr`) findable, below every literal match. Ranking within the tier stays as it is now.

Incremental typing stays in tier 1: in `mass tim`, `tim` is a literal prefix of "Timber".

### Highlighting

A tier 1 or 2 row highlights the literal terms (`strictMatch` ranges), not the fuzzy alignment's letters, both in the label and in the snippet. Only tier 3 rows show scattered-letter highlights. `contextMatch` should prefer a literal non-label hit over a scattered label match when choosing the snippet; it mostly does already.

### Expected results (the fixture above)

- `mass timber`: Block 1: Mass Timber Bridge (tier 1), then {Land Bridges, Block 1 Design} (tier 2), then the Fulop row (tier 3, last).
- `timber mass`: Block 1: Mass Timber Bridge (tier 1: label words out of order), then {Land Bridges, Block 1 Design}.
- `mtb`: subsequence matches only (tier 3).

Tests: assert the full ordered list of result ids for each query against this fixture (the two tier-2 rows sorted, if their order is a tie), not membership.

## Open questions (the `use-kbd` session decides)

- **Should `priority` cross tiers?** Its doc says "100+ puts this action above every non-boosted match". With tiers first, a boosted subsequence match no longer beats an unboosted literal one. Options: keep `priority` within tiers, which is the natural reading of "boost", and update the doc; or let a priority above some threshold override tiers.
- **Partial literal matches** (some terms literal, others only as a subsequence, e.g. `mass timbr`): a tier between 2 and 3, or tier 3?
- **The `id` field** (×0.5 fuzzy today): keep it in tier 3 only? Ids like `section:vision:land-bridges` add little beyond the label.
- **`fuzzyMatch`'s space handling:** it aligns the space in the query like any other character, which is how "wa**s t**he" matched. With tiers this matters only within tier 3; matching each term as its own subsequence may still rank better there.

## As built

Five tiers, not three: after review, Ryan asked for substrings between word matches and subsequences, and for subsequences on words' first letters above ones using letters inside words. `rankMatch` (`src/utils.ts`) ranks actions (`searchActions`) and endpoint entries alike; results sort by tier, then score.

1. **Label words:** every term starts a word of the label, in any order.
2. **Words anywhere:** every term starts a word of some field (label, description, `searchText`, keywords, group).
3. **Substrings:** every term occurs in some field, some inside a word ("imber" in "Timber").
4. **Word initials:** the query (spaces ignored) spells prefixes of a field's words, in order, skipping words as needed (`initialsMatch`: "mtb", "matib" → "Mass Timber Bridge"), as `createSearchIndex`'s abbreviations do.
5. **Scattered letters:** `fuzzyMatch`, unchanged.

Results carry `tier` (`MatchTier`; optional on `ActionSearchResult`, since recents have none; set on `RemoteOmnibarResult`). Endpoint entries rank by it within an endpoint unless it keeps its own order (`sort: 'none'`), and endpoints of equal `priority` by their best entry. An empty query still matches everything (tier 1), so the omnibar lists every action when it opens.

- **A word start** is after a non-letter/digit, or at a camelCase boundary. Word prefixes count in tiers 1–2, so incremental typing stays there (`mass tim`); whole words score higher. A term starting with punctuation may occur anywhere.
- **Scoring in tiers 1–3** (`literalMatch`): each term's best occurrence scores as in `strictMatch` (`2 × length`, + length at a word start, +2 for a whole word, minus a tiny amount by position). With every term in a field, a phrase occurrence scores ×1.5, terms in query order ×1.2, and a field that is (or starts with) the query gets +15 (+5), as `fuzzyMatch` gives labels.
- **Scoring in tier 4:** 3 per letter, −2 per piece (fewer, longer pieces), −1 per word skipped between pieces, −0.1 per word before the first.
- **Fields** are weighted as before (label 3, keyword 2, description and `searchText` 1.5, group 1, id 0.5; of several keywords only the best counts) and summed, plus `priority` and the placeholder boost. Each tier counts only its own kind of match: a stray subsequence in another field adds nothing to a literal row.
- **`searchText`** matches literally only (tiers 1–3), never as letters; the id matches as letters only (tiers 4–5).
- **Highlights:** each tier's kind of match. In tiers 1–3, every occurrence of the terms, with a phrase as one range; in tier 4, the pieces (so "mtb" marks Bridge's B, not the b inside "Timber"). A field holding only some of the terms is marked `partial: true` (new, optional `FieldMatch.partial`).
- **Snippets:** `contextMatch` now explains a row whose best match is a partial label match (e.g. `land carbon`: "Land" in the label, "Carbon" in the blurb), and prefers a field holding every term.

Decisions on the open questions:

- **`priority` stays within tiers.** A boost orders comparable matches; letting it cross tiers would bring back the bug (a boosted action's letter soup above literal hits). The docs (`ActionConfig.priority`, README) say so, and now say 1000 rather than 100+ for "above every unboosted match in its tier", since literal label scores reach a few hundred. Every large `priority` in the consumer repos (disky, ctbk, file-tree, MarinMat, 380nwk) is an endpoint's, which orders endpoint blocks and is unaffected.
- **Partial literal matches** (`mass timbr`) get no tier of their own: they land in tier 3 if every term occurs as a substring, else fall to tiers 4–5. "Mass Timber Bridge" still ranks first for `mass timbr` (tier 4: "Mass Tim… Br…").
- **The id** counts only as letters (tiers 4–5): it mostly repeats the label, and would double-count it.
- **`fuzzyMatch`'s space handling** is unchanged. It now only orders tier 5.

Tests: `site/e2e/literal-first.spec.ts`. The fixture's orderings, as specified; one query landing in each of the five tiers (`tim`), with their highlights; initials (`mtb`, `matib`) and a typo (`mass timbr`); terms split across fields (`mass bridge`, `land carbon`) with `contextMatch`; word starts (`imber`); the empty query; `priority` within a tier but not across tiers; and two UI tests, on `/slide-search` (`credits bill`: the control's label matches out of order, which before matched nothing; the slide gets a snippet) and the endpoint `sort` probe (`st kennedy`: "Kennedy St" first in the scored endpoint, not in the `sort: 'none'` one). `match-context.spec.ts` no longer expects `id` matches on literal hits.

## Adopting it in EPC

EPC's `www` repo (private `embankmentjc/www-dev`, branch `cmdk`) pins `use-kbd` to a dist sha in `package.json`. Message the `epc` session with the new dist sha when this lands, and it will bump the pin and re-check the palette's rows.
