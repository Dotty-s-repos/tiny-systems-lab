/* Held-key state for a continuously simulated game. No global keydown handler.
 * Use physical KeyboardEvent.code so a keyup still matches after modifiers change.
 * Cleared on focus loss, page hiding, explicit pause and disposal. */
(function(root,factory){
  if(typeof module==='object'&&module.exports) module.exports=factory(require('./game-keys.js'));
  else root.HeldKeys=factory(root.GameKeys);
})(typeof globalThis!=='undefined'?globalThis:this,function(G){
  'use strict';
  const allowed=/^(Key[A-Z]|Digit[0-9]|Arrow(Left|Right|Up|Down)|Space)$/;
  function install(surface, mapping) {
    if(!G || !surface || G.isControl(surface) || !surface.ownerDocument)
      throw new TypeError('Use a dedicated focusable game field and load GameKeys first.');
    const doc=surface.ownerDocument, win=doc.defaultView;
    if(!win) throw new TypeError('The game field needs a browser window.');
    const bindings=new Map(Object.entries(mapping));
    for(const [code,action] of bindings)
      if(!allowed.test(code)||typeof action!=='string'||!action.trim())
        throw new TypeError('Invalid held-key binding: '+code);
    const pressed=new Set(), counts=new Map();
    let enabled=true, disposed=false;
    function release(code) {
      if(!pressed.delete(code))return;
      const action=bindings.get(code), left=counts.get(action)-1;
      if(left)counts.set(action,left);else counts.delete(action);
    }
    function clear(){pressed.clear();counts.clear()}
    function down(e) {
      if(!enabled||disposed||doc.hidden||e.defaultPrevented||e.cancelable===false||
        e.isComposing||e.keyCode===229||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||
        !bindings.has(e.code))return;
      const path=typeof e.composedPath==='function'?e.composedPath():[];
      if((path.length?path[0]:e.target)!==surface)return;
      // A repeat following focus re-entry cannot revive a cleared key.
      e.preventDefault();
      if(e.repeat||pressed.has(e.code))return;
      pressed.add(e.code);
      const action=bindings.get(e.code);
      counts.set(action,(counts.get(action)||0)+1);
    }
    // No default prevention here: releasing a previously held key must not
    // consume a native control's keyup or composition.
    const up=e=>release(e.code);
    const visibility=()=>{if(doc.hidden)clear()};
    const listeners=[
      [surface,'keydown',down,false],
      [surface,'blur',clear,false],
      [win,'keyup',up,true],
      [win,'blur',clear,false],
      [win,'pagehide',clear,false],
      [doc,'visibilitychange',visibility,false]
    ];
    for(const [target,name,fn,capture] of listeners)target.addEventListener(name,fn,capture);
    return Object.freeze({
      isDown:action=>counts.has(action),
      snapshot:()=>Array.from(counts.keys()).sort(),
      clear,
      setEnabled(value){enabled=!!value&&!disposed;if(!enabled)clear()},
      dispose(){
        if(disposed)return;
        disposed=true;enabled=false;clear();
        for(const [target,name,fn,capture] of listeners)target.removeEventListener(name,fn,capture);
      }
    });
  }
  return {install};
});
