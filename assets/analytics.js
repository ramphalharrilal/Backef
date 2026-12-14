/* Basic consent: no Google request is made until Analytics is accepted. */
(() => {
  const id = 'G-NVRCRP0TVX';
  const key = 'szara-analytics-choice-v1';
  const pendingKey = 'szara-enquiry-return-v2';
  const age = 180 * 86400000;
  let accepted = false, loaded = false;
  function read() {
    try { const v = JSON.parse(localStorage.getItem(key)); return v && Date.now()-v.time < age && ['accepted','rejected'].includes(v.choice) ? v.choice : null; } catch { return null; }
  }
  function clearCookies() {
    for (const item of document.cookie.split(';')) {
      const name = item.trim().split('=')[0];
      if (!/^_ga(?:_|$)/.test(name)) continue;
      for (const domain of ['', location.hostname, '.'+location.hostname]) {
        document.cookie = name+'=; Max-Age=0; Path=/; SameSite=Lax'+(domain?'; Domain='+domain:'');
      }
    }
  }
  function start() {
    if (loaded || !accepted) return;
    loaded = true;
    window['ga-disable-'+id] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function(){ window.dataLayer.push(arguments); };
    gtag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    gtag('js',new Date());
    // Strip query strings, fragments and external referrer paths; never send form values.
    let referrer = '';
    try { referrer = document.referrer ? new URL(document.referrer).origin+'/' : ''; } catch {}
    gtag('config',id,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,
      page_location:location.origin+location.pathname,page_referrer:referrer,cookie_expires:15552000,cookie_update:false});
    gtag('event','page_view',{page_location:location.origin+location.pathname,page_title:document.title,page_referrer:referrer});
    // Consent-only AI referral classification: compare hostnames, never retain referrer paths or prompt text.
    try {
      const host = referrer ? new URL(referrer).hostname.toLowerCase() : '';
      const aiHosts = [['chatgpt.com','chatgpt'],['chat.openai.com','chatgpt'],['perplexity.ai','perplexity'],['gemini.google.com','gemini'],['copilot.microsoft.com','copilot'],['claude.ai','claude']];
      const match=aiHosts.find(([domain])=>host===domain||host.endsWith('.'+domain));
      const source=new URLSearchParams(location.search).get('utm_source')?.toLowerCase();
      const known=['chatgpt','perplexity','gemini','copilot','claude'];
      const aiSource=match?.[1]||(known.includes(source)?source:null);
      if(aiSource)gtag('event','ai_search_visit',{ai_source:aiSource,page_location:location.origin+location.pathname});
    }catch{}
    // A return after a valid form submission is a completion signal, not proof of email delivery.
    if (location.pathname==='/thank-you/') {
      try {
        const pending=JSON.parse(sessionStorage.getItem(pendingKey));sessionStorage.removeItem(pendingKey);
        if(pending && Date.now()-pending.time<1800000 && ['/', '/tt/', '/web-design/', '/small-business-websites/', '/quick-fixes/', '/business-support/', '/remote-tech-support/'].includes(pending.page)) {
          gtag('event','enquiry_returned',{form_page:pending.page});
          // Conversions require a successful Formspree response and prior analytics consent.
          gtag('event','generate_lead',{form_page:pending.page});
        }
      } catch {}
    }
    const tag=document.createElement('script');tag.async=true;tag.src='https://www.googletagmanager.com/gtag/js?id='+id;
    document.head.append(tag);
  }
  const panel=document.createElement('section');panel.className='analytics-choice';panel.setAttribute('aria-label','Analytics preference');
  panel.innerHTML='<h2>Privacy and analytics</h2><p>May we use Google Analytics to understand visits and contact enquiries? Advertising tracking stays off. <a href="/privacy/">Privacy details</a></p><div><button type="button" data-choice="accepted">Accept analytics</button><button type="button" data-choice="rejected">Reject analytics</button></div>';
  const preferences=document.createElement('button');preferences.type='button';preferences.className='analytics-preferences';preferences.textContent='Privacy choices';
  document.body.append(panel);
  const footerPreferences = document.querySelector('.footer .footer-bottom') || document.querySelector('.footer .wrap') || document.querySelector('footer') || document.body;
  footerPreferences.append(preferences);
  let openedFromFooter=false;
  function choose(choice) {
    const wasLoaded=loaded; accepted=choice==='accepted';
    try {localStorage.setItem(key,JSON.stringify({choice,time:Date.now()}));} catch {}
    panel.hidden=true;
    if(openedFromFooter) preferences.focus({preventScroll:true});
    openedFromFooter=false;
    if(accepted) start();
    else {
      window['ga-disable-'+id]=true;clearCookies();
      try {sessionStorage.removeItem(pendingKey);} catch {}
      // Reload removes already loaded analytics code; no denial ping is sent.
      if(wasLoaded) location.reload();
    }
  }
  panel.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>choose(b.dataset.choice)));
  preferences.addEventListener('click',()=>{openedFromFooter=true;panel.hidden=false;panel.querySelector('button').focus({preventScroll:true});});
  for(const form of document.querySelectorAll('form.brief')) form.addEventListener('szara:enquiry-accepted',()=>{
    if(accepted && form.checkValidity())try{sessionStorage.setItem(pendingKey,JSON.stringify({time:Date.now(),page:location.pathname}));}catch{}
  });
  window.addEventListener('storage',e=>{if(e.key===key)location.reload();});
  const choice=read();panel.hidden=!!choice;accepted=choice==='accepted';
  if(accepted)start();else {window['ga-disable-'+id]=true;clearCookies();}
})();

/* Shared navigation is functional, independent of analytics consent. */
if(!window.__szaraRegionLoaded&&!document.querySelector('script[src*="/assets/region.js"]')){const regionalScript=document.createElement('script');regionalScript.src='/assets/region.js?v=20261214-worldwide';document.head.append(regionalScript);}
