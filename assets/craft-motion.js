/* Small, accessible responses to genuine interaction states. */
(()=>{
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),active=new WeakMap();
 function motion(el,frames,duration=210){if(!el||reduced.matches||typeof el.animate!=='function')return;active.get(el)?.cancel();active.set(el,el.animate(frames,{duration,easing:'cubic-bezier(.2,.75,.25,1)'}));}
 const enter=[{opacity:.65,transform:'translateY(4px)'},{opacity:1,transform:'translateY(0)'}];
 function watch(el,update){if(!('MutationObserver' in window))return;let previous=el.textContent.trim();new MutationObserver(()=>{const next=el.textContent.trim();if(next===previous)return;previous=next;update(next);}).observe(el,{childList:true,characterData:true,subtree:true});}
 document.querySelectorAll('[data-commerce-demo] :is([data-stock],[data-online],[data-counter])').forEach(el=>watch(el,()=>motion(el,[{transform:'translateY(3px) scale(.96)',opacity:.68},{transform:'translateY(0) scale(1)',opacity:1}])));
 document.querySelectorAll('[data-log],.form-status,[data-card-share-status]').forEach(el=>watch(el,next=>{const success=next==='Card link copied.'||next.startsWith('Copied.');el.classList.toggle('sz-status-check',success);if(next)motion(el,enter);}));
 document.querySelectorAll('.sz-expertise-item a,.sz-gallery-bottom a').forEach(a=>a.classList.add('sz-craft-link'));
 document.querySelectorAll('form.brief').forEach(form=>{
   form.addEventListener('invalid',event=>{const field=event.target;if(!field.matches('input,select,textarea')||field.dataset.szInvalidShown)return;field.dataset.szInvalidShown='1';motion(field,[{transform:'translateX(0)'},{transform:'translateX(-3px)'},{transform:'translateX(3px)'},{transform:'translateX(0)'}],180);},{capture:true});
   form.addEventListener('input',event=>{delete event.target.dataset.szInvalidShown;});
 });
 document.querySelectorAll('[data-barcode-demo]').forEach(demo=>{
   const input=demo.querySelector('[data-scan-input]'),result=demo.querySelector('[data-scan-result]'),title=result.querySelector('strong'),description=result.querySelector('span'),add=demo.querySelector('[data-add-product]'),name=demo.querySelector('[data-product-name]'),qty=demo.querySelector('[data-product-qty]'),newCode=demo.querySelector('[data-new-code]');
   const products=new Map([['012345678905',{name:'Sample tea',stock:12}]]);let pending=null;
   function show(state,heading,detail){result.dataset.state=state;title.textContent=heading;description.textContent=detail;title.classList.toggle('sz-status-check',state==='found'||state==='saved');motion(result,enter);}
   function scan(){
     const code=input.value.trim();add.hidden=true;pending=null;input.removeAttribute('aria-invalid');
     if(!/^[0-9]{6,18}$/.test(code)){input.setAttribute('aria-invalid','true');show('error','Enter a barcode','Use 6 to 18 digits, or choose one of the sample barcodes.');motion(input,[{transform:'translateX(0)'},{transform:'translateX(-3px)'},{transform:'translateX(3px)'},{transform:'translateX(0)'}],180);input.focus();return;}
     const item=products.get(code);
     if(item){show('found','Product found',item.name+' · '+item.stock+' units in sample stock. In SZARA POS you can sell it or receive more stock.');}
     else{pending=code;newCode.value=code;name.value='';qty.value='1';show('new','New product','The barcode has been entered for you. Add the product name and opening quantity.');add.hidden=false;motion(add,enter);}
   }
   demo.querySelector('[data-scan-submit]').addEventListener('click',scan);
   input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();scan();}});
   input.addEventListener('input',()=>input.removeAttribute('aria-invalid'));
   demo.querySelectorAll('[data-scan-sample]').forEach(b=>b.addEventListener('click',()=>{input.value=b.dataset.scanSample;scan();}));
   demo.querySelector('[data-scan-clear]').addEventListener('click',()=>{input.value='';input.removeAttribute('aria-invalid');pending=null;add.hidden=true;show('idle','Ready to scan','Choose a sample or type a barcode.');motion(input,[{opacity:.4},{opacity:1}],160);input.focus();});
   demo.querySelector('[data-save-product]').addEventListener('click',()=>{if(!pending)return;const n=name.value.trim(),q=Number(qty.value);if(!n||!qty.value||!Number.isInteger(q)||q<0||q>100000){show('error','Check the product details','Enter a name and a whole opening quantity between 0 and 100,000.');(!n?name:qty).focus();return;}products.set(pending,{name:n,stock:q});show('saved','Product added to sample inventory',n+' · '+q+' units. Scan the same barcode again to find it.');pending=null;add.hidden=true;});
   demo.hidden=false;
 });
 reduced.addEventListener?.('change',e=>{if(e.matches)document.querySelectorAll('[data-stock],[data-online],[data-counter],[data-log],.form-status,[data-card-share-status],[data-scan-result],[data-add-product],input,textarea,select').forEach(el=>active.get(el)?.cancel());});
})();
