# Pocket Recall
A tiny, offline conversational notebook. This is a rule-based experiment in maintaining honest facts and resolving references; it is not a chatbot model, and cannot answer general questions.

## Play
Open index.html in a browser from an authorized local or hosted copy. No dependency, network request, login, telemetry or data persistence. Start with two fictional facts, then try a numbered change:
1. `remember lantern = amber`
2. `remember moth = silver`
3. `summary`
4. `what is lantern?`
5. `change #2 to lilac`
6. `what is it?`

The numbered list and the current focus are separate. A recall does not renumber the last summary; a removed row stays visibly missing until a new list is requested. Conflicting remembers need an explicit change. Use history, find, forget, undo, repeat or help. The history is a reversible edit stack, not a forensic audit. Reset deliberately asks for confirmation; reload clears the whole session. Up to 512 edits and 160 displayed conversational messages (facts and edits remain available during the session). Example fills a command without submitting it.

## Source and verification
The unchanged terminal core is documented in CORE.md. Build with Python 3: `python build.py`. CLI: `node cli.js`. Model tests: `node test.js`. Exact inline-script DOM-mock tests: `node test-ui.js`. These do not represent a live browser or iPad test. Actual browser acceptance is pending supported hosting. No public deployment yet.

## Browser acceptance checklist
- At desktop and narrow width: input and buttons reachable, no horizontal overflow, visible focus, and readable fact lists.
- Type the six commands above using Enter, then forget #2 and undo. The last numbered list retains its anchor and marks a missing fact.
- Confirm Help, Summary, Undo, example fill without auto-send, reset cancel preserving facts, reset confirm clearing facts/chat, reload clearing state.
- Enter the literal value `<img src=x>` and ensure it renders as text, not a DOM element. No network requests or persistent storage.
