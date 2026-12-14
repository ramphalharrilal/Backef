/* Animate actual state changes only; no requests, storage, timers or form interception. */
(()=>{
 if(!('MutationObserver' in window))return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),active=new WeakMap();
 function motion(el,frames){if(reduced.matches||typeof el.animate!=='function')return;active.get(el)?.cancel();active.set(el,el.animate(frames,{duration:210,easing:'cubic-bezier(.2,.75,.25,1)'}));}
 function watch(el,update){let previous=el.textContent.trim();new MutationObserver(()=>{const next=el.textContent.trim();if(next===previous)return;previous=next;update(next);}).observe(el,{childList:true,characterData:true,subtree:true});}
 document.querySelectorAll('[data-commerce-demo] :is([data-stock],[data-online],[data-counter])').forEach(el=>watch(el,()=>motion(el,[{transform:'translateY(3px) scale(.96)',opacity:.68},{transform:'translateY(0) scale(1)',opacity:1}])));
 document.querySelectorAll('[data-log],.form-status,[data-card-share-status]').forEach(el=>watch(el,next=>{if(el.hasAttribute('data-card-share-status'))el.classList.toggle('sz-craft-confirmed',next==='Card link copied.');if(next)motion(el,[{opacity:.65,transform:'translateY(3px)'},{opacity:1,transform:'translateY(0)'}]);}));
 reduced.addEventListener?.('change',e=>{if(e.matches)document.querySelectorAll('[data-stock],[data-online],[data-counter],[data-log],.form-status,[data-card-share-status]').forEach(el=>active.get(el)?.cancel());});
})();
