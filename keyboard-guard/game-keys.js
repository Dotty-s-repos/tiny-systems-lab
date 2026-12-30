/* Focus-scoped keyboard routing for canvas games; dependency-free.
 * Intentionally not a global keyboard listener. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GameKeys = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const roles = new Set(['button','checkbox','radio','switch','textbox','searchbox','combobox',
    'slider','spinbutton','link','listbox','option','menuitem','menuitemcheckbox','menuitemradio',
    'tab','treeitem','gridcell','scrollbar','separator']);
  const native = new Set(['BUTTON','INPUT','TEXTAREA','SELECT','OPTION','A','SUMMARY']);
  const normalize = key => key === 'Spacebar' || key === ' ' ? 'Space' :
    typeof key === 'string' && /^[a-zA-Z]$/.test(key) ? key.toLowerCase() : key;
  const isControl = el => {
    if (!el || typeof el.tagName !== 'string') return true;
    if (el.isContentEditable || native.has(el.tagName.toUpperCase())) return true;
    const role = typeof el.getAttribute === 'function' ? el.getAttribute('role') : null;
    return !!(role && role.toLowerCase().split(/\s+/).some(r => roles.has(r)));
  };
  // The original event target must be the designated surface, not a child,
  // even if that child bubbles an event or the browser retargets from shadow DOM.
  function route(event, surface, bindings) {
    if (!event || !surface || !bindings || event.defaultPrevented || event.isComposing ||
        event.ctrlKey || event.metaKey || event.altKey || event.shiftKey ||
        event.key === 'Process' || event.keyCode === 229 || isControl(surface)) return null;
    const path = typeof event.composedPath === 'function' ? event.composedPath() : [];
    const origin = path.length ? path[0] : event.target;
    if (origin !== surface) return null;
    const key = normalize(event.key);
    // Map prevents prototype-name collisions and makes allowed keys explicit.
    if (!bindings.has(key)) return null;
    const spec = bindings.get(key);
    if (!spec || typeof spec.run !== 'function') return null;
    return {key, run: !event.repeat || spec.repeat === true ? spec.run : null};
  }
  function install(surface, definitions) {
    if (!surface || typeof surface.addEventListener !== 'function' ||
        typeof surface.removeEventListener !== 'function' || isControl(surface))
      throw new TypeError('Use a dedicated, non-interactive focusable game surface.');
    const bindings = new Map();
    for (const [raw, spec] of Object.entries(definitions)) {
      const key = normalize(raw);
      if (!spec || typeof spec.run !== 'function' || bindings.has(key)) throw new TypeError('Invalid or duplicate game key: '+raw);
      // Reserve navigation and escape keys for ordinary browser/actual dialog behavior.
      if (!/^(Space|ArrowUp|ArrowDown|ArrowLeft|ArrowRight|[a-z0-9])$/.test(key))
        throw new TypeError('Unsupported game shortcut: '+raw);
      bindings.set(key,{run:spec.run,repeat:spec.repeat===true});
    }
    function handle(e) {
      const decision = route(e,surface,bindings);
      if (!decision) return;
      if (e.cancelable === false) return; // do not run alongside non-cancelable defaults
      e.preventDefault();
      if (decision.run) decision.run(e);
    }
    surface.addEventListener('keydown',handle);
    return () => surface.removeEventListener('keydown',handle);
  }
  return {normalize,isControl,route,install};
});
