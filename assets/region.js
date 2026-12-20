/* Country-based market selection: Trinidad & Tobago only; international default is US.
   Direct localized URLs remain accessible for indexing and deliberate review. */
(() => {
  if(window.__szaraRegionLoaded)return;window.__szaraRegionLoaded=true;
  const session='szara-session-market',override='szara-us-preview';
  const read=k=>{try{return sessionStorage.getItem(k)}catch{return null}};
  const write=(k,v)=>{try{sessionStorage.setItem(k,v)}catch{}};
  document.querySelectorAll('.szx-strap').forEach(el=>{if(/HOUSTON.*NATIONWIDE/i.test(el.textContent))el.textContent='HOUSTON, TEXAS · DESIGN & TECHNOLOGY | US & WORLDWIDE';});
  const path=location.pathname;
  const ttPage=path==='/tt'||path.startsWith('/tt/');
  const entries={'/web-design/':'/tt/web-design/','/web-design':'/tt/web-design/','/':'/tt/','/card/':'/tt/card/','/card':'/tt/card/','/ecommerce/':'/tt/ecommerce/','/ecommerce':'/tt/ecommerce/','/pos/':'/tt/pos/','/pos':'/tt/pos/'};
  const shared=/^\/(work|insights|advice|about|thank-you|privacy|labs)(\/|$)/.test(path);
  const preview=new URLSearchParams(location.search).get('market')==='US';
  if(preview)write(override,'1');
  document.addEventListener('click',e=>{
    const link=e.target.closest?.('[data-sz-region]');
    if(!link)return;
    if(link.dataset.szRegion==='US'){
      write(override,'1');write(session,'US');
      const dest=new URL(link.href,location.href);dest.searchParams.set('market','US');link.href=dest.href;
    }else{write(override,'0');}
  });
  const adapt=()=>{
    if(!shared)return;
    document.querySelectorAll('.szx-strap').forEach(el=>{if(/HOUSTON|WORLDWIDE|NATIONWIDE|UNITED STATES/i.test(el.textContent))el.textContent='TRINIDAD & TOBAGO · DESIGN & TECHNOLOGY'});
    const map={'/':'/tt/','/web-design/':'/tt/web-design/','/small-business-websites/':'/tt/#pricing','/quick-fixes/':'/tt/#pricing','/website-maintenance/':'/tt/#pricing','/business-support/':'/tt/#pricing','/remote-tech-support/':'/tt/#pricing','/nonprofit-web-design/':'/tt/#pricing','/hoa-website-design/':'/tt/#pricing','/home-care-website-design/':'/tt/#pricing','/ecommerce/':'/tt/ecommerce/','/pos/':'/tt/pos/','/card/':'/tt/card/','/pay/':'/tt/#contact'};
    document.querySelectorAll('a[href]:not([data-sz-region])').forEach(a=>{
      const u=new URL(a.href,location.href);
      if(u.protocol==='tel:'&&u.pathname==='+12819498261'){a.href='tel:+18687525635';a.textContent=a.textContent.replace(/\+?1?\s*\(?281\)?[- .]?949[- .]?8261/,'+1 (868) 752-5635');return}
      if(u.origin!==location.origin||!map[u.pathname])return;
      const dest=new URL(map[u.pathname],location.origin);
      if(!dest.hash&&u.hash)dest.hash=u.hash;dest.search=u.search;a.href=dest.href;
      if(u.pathname==='/pay/')a.textContent='Payment enquiries';
    });
  };
  if(ttPage){write(session,'TT');write(override,'0');return;}
  if(!entries[path]&&!shared){write(session,'US');return;}
  // Check current country, not an old saved market from a previous trip.
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),1600);
  write(session,'US');
  fetch('/cdn-cgi/trace',{cache:'no-store',credentials:'same-origin',signal:controller.signal})
    .then(r=>r.ok?r.text():'').then(t=>{
      if(!/^loc=TT\r?$/m.test(t)||preview||read(override)==='1')return;
      write(session,'TT');
      if(entries[path])location.replace(entries[path]+location.search+location.hash);else adapt();
    }).catch(()=>{}).finally(()=>clearTimeout(timer));
})();
