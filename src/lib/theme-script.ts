// Runs in <head> before first paint, in the visitor's own timezone.
// Light 08:00-16:59, dark 17:00-07:59. A manual switch lasts until the next 08:00 / 17:00.
export const themeScript = `(function(){
  var KEY="themeOverride";
  function sched(d){var h=d.getHours();return h>=8&&h<17?"light":"dark"}
  function next(d){var n=new Date(d);n.setMinutes(0,0,0);var h=d.getHours();
    if(h<8)n.setHours(8);else if(h<17)n.setHours(17);else{n.setDate(n.getDate()+1);n.setHours(8)}
    return n.getTime()}
  function read(){
    try{var o=JSON.parse(localStorage.getItem(KEY));
      if(o&&(o.t==="light"||o.t==="dark")&&Date.now()<o.until)return o}catch(e){}
    try{localStorage.removeItem(KEY)}catch(e){}
    return null}
  function apply(){var o=read();var t=o?o.t:sched(new Date());document.documentElement.dataset.theme=t;return t}
  function toggle(){
    var cur=document.documentElement.dataset.theme==="light"?"dark":"light";
    try{localStorage.setItem(KEY,JSON.stringify({t:cur,until:next(new Date())}))}catch(e){}
    document.documentElement.dataset.theme=cur;return cur}
  window.__theme={apply:apply,toggle:toggle,next:function(){return next(new Date())}};
  apply();
})();`;
