/* Region-aware entry links and shared navigation; no IP or precise location is retained. */
(() => {
  if(window.__szaraRegionLoaded)return;window.__szaraRegionLoaded=true;
  const key='szara-market', session='szara-session-market';
  const read=(store,k)=>{try{return window[store].getItem(k)}catch{return null}};
  const write=(store,k,v)=>{try{window[store].setItem(k,v)}catch{}};
  const pref=()=>read('localStorage',key);
  const path=location.pathname;
  const ttPage=path==='/tt'||path.startsWith('/tt/');
  const entry=path==='/'||path==='/card/'||path==='/card';
  const shared=/^\/(work|insights|advice|about|thank-you|privacy|labs)(\/|$)/.test(path);
  const local=()=>ttPage||(read('sessionStorage',session)||pref())==='TT';
  document.addEventListener('click',e=>{
    const link=e.target.closest?.('[data-sz-region]');
    if(link){const value=link.dataset.szRegion;write('localStorage',key,value);write('sessionStorage',session,value)}
  });
  const adapt=()=>{
    if(!shared||!local())return;
    document.querySelectorAll('.szx-strap').forEach(el=>{if(/HOUSTON|NATIONWIDE|UNITED STATES/i.test(el.textContent))el.textContent='TRINIDAD & TOBAGO · DESIGN & TECHNOLOGY'});
    const map={'/':'/tt/','/web-design/':'/tt/#pricing','/small-business-websites/':'/tt/#pricing','/quick-fixes/':'/tt/#pricing','/website-maintenance/':'/tt/#pricing','/business-support/':'/tt/#pricing','/remote-tech-support/':'/tt/#pricing','/nonprofit-web-design/':'/tt/#pricing','/hoa-website-design/':'/tt/#pricing','/home-care-website-design/':'/tt/#pricing','/ecommerce/':'/tt/ecommerce/','/card/':'/tt/card/','/pay/':'/tt/#contact'};
    document.querySelectorAll('a[href]:not([data-sz-region])').forEach(a=>{
      const u=new URL(a.href,location.href);
      if(u.protocol==='tel:'&&u.pathname==='+12819498261'){a.href='tel:+18687525635';a.textContent=a.textContent.replace(/\+?1?\s*\(?281\)?[- .]?949[- .]?8261/,'+1 (868) 752-5635');return}
      if(u.origin!==location.origin||!map[u.pathname])return;
      const dest=new URL(map[u.pathname],location.origin);
      if(!dest.hash&&u.hash)dest.hash=u.hash;dest.search=u.search;a.href=dest.href;
      if(u.pathname==='/pay/')a.textContent='Payment enquiries';
    });
  };
  if(ttPage){write('sessionStorage',session,'TT');return}
  const go=()=>{if(entry)location.replace((path==='/'?'/tt/':'/tt/card/')+location.search+location.hash);else adapt()};
  if(shared&&read('sessionStorage',session)==='TT'){adapt();return}
  if(pref()==='US'){write('sessionStorage',session,'US');return}
  if(pref()==='TT'||read('sessionStorage',session)==='TT'){go();return}
  if(!entry&&!shared){if(path==='/ecommerce/')write('sessionStorage',session,'US');return;}
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),1600);
  fetch('/cdn-cgi/trace',{cache:'no-store',credentials:'same-origin',signal:controller.signal})
    .then(r=>r.ok?r.text():'').then(t=>{if(/^loc=TT\r?$/m.test(t)&&pref()!=='US'){write('sessionStorage',session,'TT');go()}})
    .catch(()=>{}).finally(()=>clearTimeout(timer));
})();
