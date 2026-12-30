# Pocket Recall — core

A small, deterministic conversational notebook. It does not use a language model and it does not claim broad reasoning; it distinguishes unknown facts, conflicting values, ambiguous references, correction, recall, history and undo. It understands an explicit grammar rather than pretending to understand arbitrary prose. Numbered references are anchored to the last numbered summary/search result; individual replies do not renumber them, and removed facts are never silently substituted. "It" means a single currently focused fact, not the last numbered row. All initial facts are supplied in the session. No internet, no account, no storage of private data, no external API. Revision numbers reflect the current stack (undo removes the last event; this is not an append-only audit).

Try `node cli.js`, then:
- remember lantern = amber
- remember moth = silver
- summary
- change #2 to lilac
- what is it?
- history moth
- forget moth
- undo
- summary

Run `node test.js`. Browser companion is the next step; this core remains unchanged as a handoff. No repository created or published yet. Use synthetic/fictional facts in public demonstrations.
