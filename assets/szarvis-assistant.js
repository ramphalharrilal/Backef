/* With Szara SZARVIS walking voice assistant — live v1.0
 * Vanilla JS, no dependencies. Crawls only publicly linked same-origin pages.
 * Client-side public-page text matching. No API keys or third-party tracking.
 */
(() => {
  'use strict';
  if (window.__withSzaraWalkerInstalled) return;
  window.__withSzaraWalkerInstalled = true;

  const cfg = Object.assign({
    name: 'SZARVIS',
    autoExplore: false,
    maxPages: 7,
    aiEndpoint: '/api/szarvis', // Cloudflare Worker API route; falls back to on-page answers until activated
    contactEmail: 'hello@withszara.com',
    accent: '#b9e2ef',
    accent2: '#306b85',
    voiceLocale: 'en-GB',
    speechRate: 0.92
  }, window.WithSzaraAssistantConfig || {});
  const stop = new Set('a an and are at be can could do does for from how i in is it me my of on or our the there this to we what when where which who why with would you your website websites site please tell about'.split(' '));
  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
  const clamp = (n,a,b) => Math.min(b,Math.max(a,n));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTT = () => { if(location.pathname.startsWith('/tt/'))return true; if(!/^\/(work|insights|advice|about)(\/|$)/.test(location.pathname))return false; try{return (sessionStorage.getItem('szara-session-market')||localStorage.getItem('szara-market'))==='TT'}catch{return false} };
  const allowedLink = url => {
    try {
      const u = new URL(url, location.href);
      if(u.pathname.startsWith('/tt/')&&!isTT())return false;
      if(isTT()&&/^\/(web-design|quick-fixes|website-maintenance|business-support|remote-tech-support|ecommerce|pay|card)(\/|$)/.test(u.pathname))return false;
      return u.origin === location.origin && /https?:/.test(u.protocol) && !u.search && !u.hash &&
       !/\.(pdf|jpg|jpeg|png|webp|gif|svg|zip|docx?|xlsx?|css|js)$/i.test(u.pathname) &&
       !/(login|admin|checkout|cart|wp-admin|api|account|logout|privacy|terms)/i.test(u.pathname);
    } catch { return false; }
  };

  const style = document.createElement('style');
  style.textContent = `
    .wsz-root{--wsz-pink:${cfg.accent};--wsz-blue:${cfg.accent2};--wsz-ink:#15394a;--wsz-line:#d9e4e7;font-family:Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:var(--wsz-ink);z-index:2147482000;position:relative}
    .wsz-root *{box-sizing:border-box}
    .wsz-spotlight{position:fixed;inset:0 auto auto 0;border:2px dashed var(--wsz-blue);background:rgba(76,145,255,.075);box-shadow:0 0 0 5px rgba(76,145,255,.06);pointer-events:none;z-index:2147481800;opacity:0;transition:opacity .22s,top .35s,left .35s,width .35s,height .35s;border-radius:3px}
    .wsz-spotlight.wsz-on{opacity:1;animation:wsz-pulse 1.1s ease infinite alternate}
    .wsz-character{--wsz-scale:1;position:fixed;cursor:pointer;top:calc(100vh - 165px);left:36px;width:72px;height:100px;z-index:2147481900;pointer-events:auto;transform:scale(var(--wsz-scale));transform-origin:bottom center;will-change:left,top;visibility:visible;opacity:1;filter:drop-shadow(0 5px 8px rgba(24,22,33,.23))}
    .wsz-character.wsz-flip{transform:scaleX(-1) scale(var(--wsz-scale))}
    .wsz-character > *{pointer-events:none}.wsz-shadow{position:absolute;left:19px;bottom:0;width:36px;height:7px;background:#17223935;border-radius:100%;filter:blur(2px)}
    .wsz-head{position:absolute;left:22px;top:9px;width:32px;height:33px;background:#eef9ff;border:3px solid #202e42;border-radius:43% 43% 45% 45%;z-index:4}
    .wsz-ear{position:absolute;left:17px;top:21px;width:7px;height:11px;background:var(--wsz-pink);border:2px solid #26212e;border-radius:4px}
    .wsz-head:before,.wsz-head:after{content:"";position:absolute;top:13px;width:4px;height:6px;border-radius:5px;background:#67e6ff;box-shadow:0 0 6px #67e6ff}
    .wsz-head:before{left:8px}.wsz-head:after{right:8px}
    .wsz-hat{position:absolute;z-index:5;top:4px;left:29px;width:20px;height:9px;background:var(--wsz-pink);border:2px solid #26212e;border-radius:12px 12px 1px 1px;transform:rotate(-10deg)}
    .wsz-body{position:absolute;left:29px;top:43px;width:20px;height:27px;border:3px solid #26212e;background:var(--wsz-blue);border-radius:5px 5px 4px 4px;z-index:3}
    .wsz-body:after{content:'S';position:absolute;left:3px;top:1px;font-size:12px;font-weight:900;color:#fff}
    .wsz-arm,.wsz-leg{position:absolute;z-index:2;width:4px;background:#25212a;border-radius:4px;transform-origin:top center}
    .wsz-arm{height:28px;top:46px}.wsz-arm.l{left:30px;transform:rotate(35deg)}.wsz-arm.r{left:47px;transform:rotate(-38deg)}
    .wsz-leg{height:28px;top:67px}.wsz-leg.l{left:33px;transform:rotate(16deg)}.wsz-leg.r{left:46px;transform:rotate(-18deg)}
    .wsz-foot{position:absolute;bottom:-2px;left:-6px;width:13px;height:5px;background:#25212a;border-radius:8px}
    .wsz-character.wsz-walking .wsz-leg.l{animation:wsz-leg-l .30s ease-in-out infinite alternate}.wsz-character.wsz-walking .wsz-leg.r{animation:wsz-leg-r .30s ease-in-out infinite alternate}
    .wsz-character.wsz-walking .wsz-arm.l{animation:wsz-arm-l .30s ease-in-out infinite alternate}.wsz-character.wsz-walking .wsz-arm.r{animation:wsz-arm-r .30s ease-in-out infinite alternate}
    .wsz-character.wsz-scanning .wsz-head{animation:wsz-nod .7s ease-in-out infinite alternate}\n    .wsz-character.wsz-speaking .wsz-head{animation:wsz-nod .25s ease-in-out infinite alternate}\n    .wsz-character.wsz-speaking .wsz-head:after{background:#b9e2ef;box-shadow:0 0 9px #b9e2ef}
    .wsz-lens{position:absolute;top:50px;left:53px;width:15px;height:15px;border:3px solid var(--wsz-pink);border-radius:50%;z-index:6;background:#ffffffb5}
    .wsz-lens:after{content:"";width:12px;height:3px;background:#27212f;position:absolute;top:12px;left:10px;transform:rotate(48deg);border-radius:2px}
    .wsz-char-bubble{position:absolute;bottom:101px;left:6px;min-width:138px;max-width:218px;background:#fff;border:1px solid #e1dce2;padding:9px 12px;font-size:11px;font-weight:700;line-height:1.4;box-shadow:3px 4px 0 #29222a22;border-radius:3px;white-space:normal;pointer-events:none}
    .wsz-char-bubble:after{content:"";position:absolute;bottom:-7px;left:24px;width:10px;height:10px;background:#fff;border-right:1px solid #e1dce2;border-bottom:1px solid #e1dce2;transform:rotate(45deg)}
    .wsz-floating{position:fixed;bottom:25px;right:24px;z-index:2147482000;display:flex;align-items:center;gap:9px;border:1px solid #26212e;background:#102438;color:#fff;padding:12px 15px;cursor:pointer;box-shadow:3px 3px 0 var(--wsz-pink);border-radius:2px;font:700 13px/1.2 inherit;transition:transform .15s}
    .wsz-floating:hover{transform:translateY(-2px)}.wsz-dot{width:8px;height:8px;border-radius:50%;background:#81e2b1;box-shadow:0 0 0 3px #81e2b122;display:inline-block}
    .wsz-panel{position:fixed;bottom:82px;right:24px;z-index:2147482001;width:min(372px,calc(100vw - 28px));height:min(545px,calc(100dvh - 112px));display:flex;flex-direction:column;background:#fff;border:1px solid #29222f;box-shadow:9px 10px 0 #26212e22;border-radius:3px;overflow:hidden;font-size:13px}
    .wsz-panel[hidden]{display:none}.wsz-panel-head{display:flex;align-items:center;gap:11px;background:#102438;color:#fff;padding:13px 13px 12px}
    .wsz-panel-icon{height:34px;width:34px;display:grid;place-items:center;border:1px solid #fff6;background:var(--wsz-pink);border-radius:2px;font-size:19px}
    .wsz-panel-title{font-size:14px;font-weight:850;margin-bottom:4px}.wsz-panel-sub{font-size:10px;color:#e4d9e3;letter-spacing:.04em}
    .wsz-close{margin-left:auto;font-size:22px;background:transparent;border:0;color:#fff;cursor:pointer;padding:1px 5px}
    .wsz-activity{font:600 10px/1.4 ui-monospace,SFMono-Regular,monospace;padding:8px 13px;background:#f8f2fa;border-bottom:1px solid #eae1ed;color:#5c4260;display:flex;align-items:center;gap:8px}
    .wsz-transcript{padding:15px 13px;flex:1;overflow:auto;background:#fdfbfc;display:flex;flex-direction:column;gap:11px}
    .wsz-msg{padding:10px 12px;max-width:92%;line-height:1.55;white-space:pre-wrap;border:1px solid #e5dfe6;border-radius:3px;align-self:flex-start;background:#fff}
    .wsz-msg.wsz-user{align-self:flex-end;background:#eaf1ff;border-color:#c8d8f5}
    .wsz-suggestions{padding:6px 13px 11px;display:flex;flex-wrap:wrap;gap:6px;background:#fdfbfc}
    .wsz-chip{background:#fff;border:1px solid #d4cbd7;color:#3e3646;padding:7px 9px;font:600 11px/1.1 inherit;border-radius:2px;cursor:pointer}
    .wsz-chip:hover{border-color:var(--wsz-pink);background:#f5f9f9}
    .wsz-compose{display:flex;gap:6px;padding:10px;background:#fff;border-top:1px solid #eee8ee}
    .wsz-input{flex:1;min-width:0;border:1px solid #d7d0d9;padding:11px 10px;font:12px/1.3 inherit;background:#fff;color:#15394a;border-radius:2px}
    .wsz-send{padding:0 13px;border:0;background:var(--wsz-pink);font:800 12px/1 inherit;color:#15394a;border-radius:2px;cursor:pointer}
    .wsz-note{font-size:9px;color:#526b76;padding:0 13px 9px;background:#fff}
    .wsz-link{margin-top:8px;display:inline-block;font-size:11px;color:#2365bc;font-weight:800;text-decoration:underline;text-underline-offset:2px}
    .wsz-controls{margin-left:auto;display:flex;align-items:center;gap:6px}
    .wsz-control{border:1px solid #ffffff70;border-radius:3px;background:transparent;color:#f1faff;padding:6px 8px;cursor:pointer;font-size:11px;font-weight:700;min-width:44px;min-height:42px}
    .wsz-control[aria-pressed="true"]{background:#154356;color:#a4faff;border-color:#68e7ed}
    .wsz-control:disabled{opacity:.4;cursor:not-allowed}
    .wsz-close{margin-left:3px}
    .wsz-character.wsz-scanning:after{content:"";position:absolute;width:86px;height:2px;left:51px;top:55px;z-index:1;background:linear-gradient(90deg,#68e8f5,#68e8f500);box-shadow:0 0 10px #6be9ec;transform:rotate(-7deg);animation:wsz-scanray .35s ease infinite alternate;pointer-events:none}
    @keyframes wsz-scanray{from{transform:rotate(-22deg)}to{transform:rotate(23deg)}}
    .wsz-root button:focus-visible,.wsz-root input:focus-visible,.wsz-character:focus-visible{outline:3px solid var(--wsz-blue);outline-offset:2px}
    @keyframes wsz-leg-l{from{transform:rotate(35deg)}to{transform:rotate(-38deg)}}@keyframes wsz-leg-r{from{transform:rotate(-33deg)}to{transform:rotate(36deg)}}
    @keyframes wsz-arm-l{from{transform:rotate(-35deg)}to{transform:rotate(38deg)}}@keyframes wsz-arm-r{from{transform:rotate(35deg)}to{transform:rotate(-39deg)}}
    @keyframes wsz-nod{from{transform:rotate(-6deg)}to{transform:rotate(9deg)}}@keyframes wsz-pulse{from{box-shadow:0 0 0 2px #4c91ff12}to{box-shadow:0 0 0 10px #4c91ff12}}
    @media(max-width:640px){.wsz-character{--wsz-scale:.82}.wsz-char-bubble{max-width:152px;font-size:10px}.wsz-floating{bottom:18px;right:15px}.wsz-panel{right:14px;bottom:75px;width:calc(100vw - 28px);height:min(510px,calc(100dvh - 98px))}}
    @media(prefers-reduced-motion:reduce){.wsz-character *,.wsz-spotlight{animation:none!important;transition:none!important}}
  `;
  style.textContent += "\n.wsz-character,.wsz-spotlight{display:none!important}.wsz-floating{bottom:12px;right:12px;border-radius:999px;padding:10px 12px;box-shadow:0 4px 12px #0002;font-size:12px}.wsz-panel{bottom:76px;right:16px;border-radius:12px;box-shadow:0 14px 40px #0003}@media(max-width:640px){.wsz-root .wsz-floating{max-width:calc(100vw - 30px)}.wsz-root .wsz-panel{height:min(495px,calc(100dvh - 105px))}.wsz-root .wsz-msg{max-width:95%}.wsz-root .wsz-char-bubble{max-width:138px}}";
  style.textContent += "\n.wsz-root .wsz-floating{width:46px!important;height:46px!important;min-width:46px!important;min-height:46px!important;padding:0!important;display:grid!important;place-items:center!important;right:12px!important;bottom:12px!important;border-radius:50%!important;box-shadow:0 3px 12px #0002!important;font-size:23px!important;line-height:1!important;transform:none!important}.wsz-root .wsz-floating .wsz-chat-icon{display:grid!important;place-items:center!important;color:#fff}.wsz-root .wsz-floating .wsz-chat-icon svg{display:block;width:23px;height:23px}.wsz-root .wsz-floating:hover{transform:none!important}.wsz-root .wsz-panel{bottom:68px!important;right:12px!important;max-width:calc(100vw - 24px)!important}@media(max-width:640px){.wsz-root .wsz-floating{right:10px!important;bottom:10px!important}.wsz-root .wsz-panel{right:10px!important;bottom:65px!important}}";
  document.head.appendChild(style);

  const root = document.createElement('div');
  root.className = 'wsz-root';
  root.setAttribute('aria-label','With Szara walking website assistant');
  root.innerHTML = `
    <div class="wsz-spotlight" aria-hidden="true"></div>
    <div class="wsz-character" role="button" tabindex="0" aria-label="Tap SZARVIS to talk">
      <div class="wsz-char-bubble">TAP ME TO TALK 🔊</div>
      <div class="wsz-shadow"></div><div class="wsz-ear"></div><div class="wsz-hat"></div><div class="wsz-head"></div><div class="wsz-body"></div>
      <div class="wsz-arm l"></div><div class="wsz-arm r"></div><div class="wsz-leg l"><i class="wsz-foot"></i></div><div class="wsz-leg r"><i class="wsz-foot"></i></div><div class="wsz-lens"></div>
    </div>
    <button class="wsz-floating" type="button" aria-expanded="false" aria-label="Chat with SZARVIS"><span class="wsz-chat-icon" aria-hidden="true"><svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H5l1.8-3.1A7.5 7.5 0 1 1 20 11.5Z"/><path d="M9 11.5h.01M12.5 11.5h.01M16 11.5h.01"/></svg></span></button>
    <section class="wsz-panel" role="dialog" aria-label="SZARVIS website assistant" hidden>
      <header class="wsz-panel-head"><span class="wsz-panel-icon">✳</span><div><div class="wsz-panel-title">SZARVIS</div><div class="wsz-panel-sub">SZARA SITE GUIDE · TAP 🔊 TO HEAR ME</div></div><div class="wsz-controls"><button class="wsz-control wsz-voice" type="button" aria-label="Hear SZARVIS (tap to enable)" title="Hear SZARVIS (tap to enable)" aria-pressed="false">🔇</button><button class="wsz-control wsz-mic" type="button" aria-label="Ask by voice" title="Ask by voice">🎙</button><button class="wsz-close" type="button" aria-label="Close assistant">×</button></div></header>
      <div class="wsz-activity"><span class="wsz-dot"></span><span class="wsz-status">Getting oriented…</span></div>
      <div class="wsz-transcript" aria-live="polite"></div>
      <div class="wsz-suggestions"><button type="button" class="wsz-chip" data-ask="What services do you offer?">Services</button><button type="button" class="wsz-chip" data-ask="Do you offer website maintenance?">Maintenance</button><button type="button" class="wsz-chip" data-ask="How do I start a project?">Start a project</button></div>
      <form class="wsz-compose"><input class="wsz-input" aria-label="Ask a question" placeholder="Ask me about With Szara…" maxlength="240" required><button class="wsz-send" type="submit">Ask →</button></form>
      <div class="wsz-note">Automated site guide. For a quote or project-specific advice, contact Harry directly.</div>
    </section>`;
  document.body.appendChild(root);
  const $ = s => root.querySelector(s);
  const walker = $('.wsz-character'), bubble = $('.wsz-char-bubble'), light = $('.wsz-spotlight');
  const panel = $('.wsz-panel'), launcher = $('.wsz-floating'), status = $('.wsz-status');
  const transcript = $('.wsz-transcript'), input = $('.wsz-input');
  const voiceButton = $('.wsz-voice'), micButton = $('.wsz-mic');
  let voiceEnabled = false;
  const speechSupported = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if(!speechSupported){ voiceButton.disabled = true; voiceButton.title='Speech playback unavailable in this browser'; }
  if(!Recognition){ micButton.disabled = true; micButton.title='Microphone speech recognition unavailable in this browser'; }
  // Voice is initiated by an actual user tap, as required on iOS and Android.
  // Small phrases and a fresh utterance queue avoid long-utterance bugs in mobile Safari.
  let spokenQueue = [], speakingToken = 0, cachedVoice = null, currentUtterance = null;
  function selectVoice(){
    if(!speechSupported)return null;
    const vs = window.speechSynthesis.getVoices();
    cachedVoice = vs.find(v => v.lang.toLowerCase()==='en-gb' &&
      /daniel|george|oliver|arthur|serena|british/i.test(v.name)) ||
      vs.find(v => v.lang.toLowerCase()==='en-gb') ||
      vs.find(v => v.lang.toLowerCase().startsWith('en')) || null;
    return cachedVoice;
  }
  if(speechSupported)window.speechSynthesis.addEventListener?.('voiceschanged',selectVoice);
  function stopTalking(){
    spokenQueue=[];currentUtterance=null;speakingToken++;
    walker.classList.remove('wsz-speaking');
    if(speechSupported)window.speechSynthesis.cancel();
  }
  function speakReply(t){
    if(!voiceEnabled || !speechSupported || document.visibilityState==='hidden')return;
    stopTalking();
    const clean=String(t).replace(/https?:\/\/\S+/g,'').replace(/[\r\n]+/g,' ').replace(/\s+/g,' ').trim().slice(0,1100);
    // Group words into approximately 120-character utterances; preserve word boundaries.
    const words=clean.split(' '), parts=[];let piece='';
    for(const word of words){
      if((piece+' '+word).trim().length>135 && piece){parts.push(piece);piece=word;}
      else piece=(piece+' '+word).trim();
    }
    if(piece)parts.push(piece);
    spokenQueue=parts;
    const token=++speakingToken;
    function next(){
      if(token!==speakingToken || !voiceEnabled || !spokenQueue.length){
        walker.classList.remove('wsz-speaking');return;
      }
      const u = new SpeechSynthesisUtterance(spokenQueue.shift());
      currentUtterance=u; // Prevent premature garbage collection of iOS utterances
      u.lang=cfg.voiceLocale;u.rate=cfg.speechRate;u.pitch=.95;u.volume=1;
      u.voice=selectVoice();
      u.onstart=()=>{walker.classList.add('wsz-speaking');setStatus('SZARVIS is speaking…');};
      u.onend=()=>{if(token===speakingToken){currentUtterance=null;next();}};
      u.onerror=()=>{walker.classList.remove('wsz-speaking');if(token===speakingToken)setStatus('Audio unavailable here. You can still read my reply.');};
      try{window.speechSynthesis.speak(u)}catch{walker.classList.remove('wsz-speaking');}
    }
    next();
  }
  voiceButton.addEventListener('click',()=>{
    voiceEnabled=!voiceEnabled;
    voiceButton.setAttribute('aria-pressed',String(voiceEnabled));
    voiceButton.textContent=voiceEnabled?'🔊':'🔇';
    voiceButton.title=voiceEnabled?'Mute SZARVIS':'Hear SZARVIS (tap to enable)';
    voiceButton.setAttribute('aria-label',voiceButton.title);
    if(voiceEnabled){
      selectVoice();
      setStatus('Voice enabled · tap any question to hear the answer');
      speakReply('Hello there. I am SZARVIS, your With Szara assistant. How can I help you today?');
    }else{stopTalking();setStatus('Voice muted · tap the speaker to hear replies');}
  });
  document.addEventListener('visibilitychange',()=>{
    if(document.visibilityState==='hidden')stopTalking();
  });
  if(Recognition) micButton.addEventListener('click',()=>{
    const r = new Recognition(); r.lang = 'en-US'; r.interimResults = false; r.maxAlternatives = 1;
    micButton.disabled = true; setStatus('Listening for your question…');
    r.onresult = e=>{ const q=e.results?.[0]?.[0]?.transcript || ''; input.value=q; if(q.trim())answer(q); };
    r.onerror = ()=>setStatus('Voice input did not work. You can type your question.');
    r.onend = ()=>{micButton.disabled=false};
    try{r.start()}catch{micButton.disabled=false;setStatus('Voice input unavailable; use the keyboard.');}
  });
  let moving = false, active = null, hits = [], nodes = [], documents = [], inQuestion = false, loop = true;
  const chatHistory=[];
  let aiAvailable=false;
  const modeLabel=$('.wsz-panel-sub');
  async function checkAI(){
    if(!cfg.aiEndpoint)return;
    try{
      const res=await fetch(cfg.aiEndpoint,{method:'GET',signal:AbortSignal.timeout(4000),cache:'no-store'});
      const state=res.ok?await res.json():null;
      aiAvailable=state?.ready===true;
    }catch{aiAvailable=false;}
    modeLabel.textContent='SITE GUIDE · TAP 🔊 FOR VOICE';
  }
  let at = { x: Math.min(30, innerWidth*.05), y: innerHeight - 165 };
  function setStatus(s){status.textContent=s;}
  function say(s){bubble.textContent=s;}
  function collectNodes(){
    const select = Array.from(document.querySelectorAll('[data-szara-spot], main h1, main h2, main h3, article h2'));
    const chosen=[];
    for(const el of select){
      if(el.closest('.wsz-root') || chosen.some(n=>n.contains(el)))continue;
      if(el.getClientRects().length===0)continue;
      if(el.textContent.trim().length < 4)continue;
      chosen.push(el);if(chosen.length>=16)break;
    }
    nodes=chosen;
  }
  function posOf(el){
    const r=el.getBoundingClientRect();
    return {x: clamp(r.left+Math.min(r.width/2,120)-33,12,innerWidth-85),y:clamp(r.top+Math.min(r.height,140)/2+5,112,innerHeight-126)};
  }
  function visible(el){const r=el.getBoundingClientRect();return r.height>0&&r.bottom>110&&r.top<innerHeight-140&&r.right>0&&r.left<innerWidth;}
  function glow(el){
    if(!el)return;
    let r=el.getBoundingClientRect();if(r.width===0||r.height===0)return;
    light.style.cssText=`left:${Math.max(r.left-7,0)}px;top:${Math.max(r.top-6,0)}px;width:${Math.min(r.width+14,innerWidth)}px;height:${Math.min(r.height+12,innerHeight)}px;`;
    light.classList.add('wsz-on');
  }
  // The bot never teleports or disappears between targets. Every journey is
  // interpolated on screen with requestAnimationFrame and real walking cycles.
  walker.style.left=at.x+'px';
  walker.style.top=at.y+'px';
  async function walkTo(el, word, scroll=false){
    if(!el||moving||document.visibilityState==='hidden')return;
    moving=true;active=el;
    try{
      if(scroll && !visible(el)){
        el.scrollIntoView({behavior:reduceMotion?'instant':'smooth',block:'center'});
        await sleep(reduceMotion?50:760);
      }
      light.classList.remove('wsz-on');
      say(word||'On my way…');setStatus('Walking to a page section…');
      const origin={x:at.x,y:at.y};
      const dest=posOf(el);
      const dx=dest.x-origin.x, dy=dest.y-origin.y;
      const distance=Math.hypot(dx,dy);
      if(distance>8 && !reduceMotion){
        walker.classList.remove('wsz-scanning');
        walker.classList.toggle('wsz-flip',dx<0);
        walker.classList.add('wsz-walking');
        const duration=clamp(distance*5.6,900,4200);
        await new Promise(resolve=>{
          let startTime=null;
          const step=now=>{
            if(startTime===null)startTime=now;
            const t=clamp((now-startTime)/duration,0,1);
            const eased=t*t*(3-2*t);
            // Adjust to page scrolling while keeping the character in view.
            const target=posOf(el);
            const arc=Math.min(20,distance*.06)*Math.sin(Math.PI*t);
            at={
              x:clamp(origin.x+(target.x-origin.x)*eased,12,innerWidth-85),
              y:clamp(origin.y+(target.y-origin.y)*eased-arc,112,innerHeight-126)
            };
            walker.style.left=at.x.toFixed(1)+'px';
            walker.style.top=at.y.toFixed(1)+'px';
            if(t<1)requestAnimationFrame(step);else resolve();
          };
          requestAnimationFrame(step);
        });
      }else{
        at=dest;walker.style.left=at.x+'px';walker.style.top=at.y+'px';
      }
      walker.classList.remove('wsz-walking','wsz-flip');
      walker.classList.add('wsz-scanning');
      glow(el);
      say('Scanning: '+(el.getAttribute('data-szara-spot')||el.innerText||'this section').trim().slice(0,58));
      setStatus('Reading this section…');
      await sleep(reduceMotion?200:1100);
      walker.classList.remove('wsz-scanning');
      light.classList.remove('wsz-on');
      say('Ask me what I found!');
    }finally{moving=false;}
  }
  function extract(doc,url){
    const main=doc.querySelector('main')||doc.body;
    if(!main)return null;
    const copy=main.cloneNode(true);
    copy.querySelectorAll('script,style,svg,nav,footer,form,iframe,dialog,button,.wsz-root,[aria-hidden="true"]').forEach(n=>n.remove());
    const text=(copy.innerText||copy.textContent||'').replace(/\s+/g,' ').trim().slice(0,17000);
    const title=(doc.querySelector('title')?.textContent||doc.querySelector('h1')?.textContent||url).trim();
    const segments=Array.from(copy.querySelectorAll('h1,h2,h3,p,li'))
      .map(n=>n.textContent.replace(/\s+/g,' ').trim()).filter(s=>s.length>24&&s.length<520).slice(0,90);
    return {url,title,text,segments};
  }
  async function crawl(){
    collectNodes();documents=[];
    const cur=extract(document,location.href);if(cur)documents.push(cur);
    setStatus('Indexed this page · discovering links…');
    const links=Array.from(document.querySelectorAll('a[href]'))
      .map(a=>({url:new URL(a.href,location.href).href,label:a.textContent.trim()}))
      .filter(a=>allowedLink(a.url)&&a.url!==location.href)
      .sort((a,b)=>Number(/services|about|work|portfolio|project|contact|hosting|maintenance|pricing/i.test(b.label+b.url))-Number(/services|about|work|portfolio|project|contact|hosting|maintenance|pricing/i.test(a.label+a.url)));
    const selected=[...new Set(links.map(x=>x.url))].slice(0,Math.max(0,cfg.maxPages-1));
    for(const url of selected){
      try{
        const response=await fetch(url,{credentials:'same-origin',headers:{'Accept':'text/html'},signal:AbortSignal.timeout(4500)});
        if(!response.ok || !(response.headers.get('content-type')||'').includes('text/html'))continue;
        const html=await response.text();
        const doc=new DOMParser().parseFromString(html,'text/html');
        const item=extract(doc,url);
        if(item&&item.text.length>60)documents.push(item);
      }catch(e){ /* A blocked page is skipped, never retried in a loop. */ }
      setStatus(`Indexed ${documents.length} page${documents.length===1?'':'s'} · exploring…`);
      await sleep(220);
    }
    setStatus(`Ready · ${documents.length} page${documents.length===1?'':'s'} indexed`);
  }
  function appendMessage(text,user=false,source=''){
    const item=document.createElement('div');item.className='wsz-msg'+(user?' wsz-user':'');item.textContent=text;
    if(source && allowedLink(source)){
      const a=document.createElement('a');a.href=source;a.className='wsz-link';a.textContent='View this page ↗';item.append(a);
    }
    transcript.append(item);transcript.scrollTop=transcript.scrollHeight;
  }
  function respondLocally(question){
    const tokens=(question.toLowerCase().match(/[a-z0-9]+/g)||[]).filter(w=>w.length>2&&!stop.has(w));
    if(/(hello|hi|hey)\b/i.test(question)&&tokens.length<2) return {answer:'Hello! I’m SZARVIS. I can explore this website and show you where to find information about our work. What would you like to know?',source:''};
    if(isTT()&&/\b(price|prices|pricing|cost|monthly|package|subscription|contact|call|phone|whatsapp)\b|how much/i.test(question)){
      if(/contact|call|phone|whatsapp/i.test(question))return {answer:'Call or WhatsApp +1 (868) 752-5635, or email hello@withszara.com.',source:new URL('/tt/',location.origin).href};
      if(/e.commerce|online store|pos|retail/i.test(question))return {answer:'Trinidad online stores start at TT$9,500; professional stores start at TT$15,000. Existing POS integration starts at TT$35,000, subject to review and vendor access.',source:new URL('/tt/ecommerce/',location.origin).href};
      if(/repair|rescue/i.test(question))return {answer:'Website Rescue starts at TT$1,250. Scope is confirmed before work begins.',source:new URL('/tt/',location.origin).href};
      if(/care|maintenan/i.test(question))return {answer:'Essential SiteCare starts at TT$450/month. See Trinidad pricing for the other plans.',source:new URL('/tt/',location.origin).href};
      if(/tech support|computer/i.test(question))return {answer:'Remote IT support starts at TT$350/hour.',source:new URL('/tt/',location.origin).href};
      return {answer:'Trinidad landing pages start at TT$4,500; small business websites at TT$7,500. See our Trinidad pricing or request a written quote for your requirements.',source:new URL('/tt/',location.origin).href};
    }
    if(/\b(price|prices|pricing|cost|monthly|package|subscription)\b|how much/i.test(question)){
      if(/e.commerce|online store|pos|retail/i.test(question))return {answer:'US e-commerce projects are quoted in USD after we review your products, payment setup, delivery and integration requirements.',source:new URL('/ecommerce/',location.origin).href};
      if(/website rescue|website repair|broken (form|link)|website fix/i.test(question)){return {answer:'Website Rescue starts at $199 for a defined website issue. We review access and scope before confirming a quote.',source:new URL('/quick-fixes/',location.origin).href};}
      if(/booking|enquiry setup|contact form setup/i.test(question)){return {answer:'Enquiry and Booking Setup starts at $349 for a standard agreed workflow. Extra integrations and third-party fees are scoped separately.',source:new URL('/quick-fixes/',location.origin).href};}
      if(/insight|audit|assessment/i.test(question)){return {answer:'SZARA Insight starts at $299 for up to five pages, $799 for up to 25 pages, and from $2,499 for custom assessments up to 100 pages. Remediation is separate.',source:new URL('/quick-fixes/#insight',location.origin).href};}
      if(/tech support|computer|remote|troubleshoot|quick fix|consultation/i.test(question)){
        return {answer:'Remote tech support starts with a free 10-minute phone consultation. A 30-minute Quick Fix is $35, or up to 60 minutes is $59. Extra time needs your approval. Tell SZARA the problem first so we can confirm whether remote support is suitable.',source:new URL('/remote-tech-support/',location.origin).href};
      }
      if(/business support|admin|virtual|inbox|follow.up|tracker|spreadsheet/i.test(question)){
        return {answer:'Monthly business support starts at $250 for up to 8 hours. There are also $450 and $700 plans for more ongoing support. The exact responsibilities and working arrangements are agreed before starting.',source:new URL('/business-support/',location.origin).href};
      }
      if(/care|maintenan|hosting|updates/i.test(question)){
        return {answer:'SiteCare starts at $79 per month for 30 minutes of support, $149 for 90 minutes, and $299 for three hours. Existing websites require a review. Hosting and domains are quoted separately unless a written proposal includes them.',source:new URL('/website-maintenance/',location.origin).href};
      }
      return {answer:'Website design starts at $999 for one page, $1,799 for up to five pages, and $2,999 for advanced websites. Optional SiteCare starts at $79 per month. Scope and additional costs are agreed in writing.',source:new URL('/web-design/#pricing',location.origin).href};
    }
    if(/contact|email|reach|book|start a project|consultation|quote/i.test(question)){
      const c=documents.find(d=>/contact|get in touch|project|quote/i.test(d.title+' '+d.text));
      return {answer: cfg.contactEmail ? `To get started, use the Start a project enquiry form on the website, or email ${cfg.contactEmail} with details of your project. We'll initially respond within two business days.` : 'The best next step is to use the Contact section on With Szara’s website to describe your project. I can highlight where to get started.',source:c?.url||''};
    }
    const scored=[];
    for(const doc of documents){
      for(const raw of doc.segments){
        const lo=raw.toLowerCase();
        const weight=tokens.reduce((s,t)=>s+(lo.includes(t)?(lo.match(new RegExp(t,'g'))||[]).length:0),0);
        if(weight>0)scored.push({weight:weight+Math.min(tokens.filter(t=>lo.includes(t)).length,3),text:raw,doc});
      }
    }
    scored.sort((a,b)=>b.weight-a.weight);
    if(scored.length){
      const best=scored[0];
      let excerpt=best.text.replace(/\s+/g,' ').slice(0,300);
      return {answer:`Here's what I found on the website:\n\n“${excerpt}${best.text.length>300?'…':''}”\n\nYou can open the source page for more detail.`,source:best.doc.url,text:best.text};
    }
    return {answer: cfg.contactEmail ? `I haven't found a reliable answer to that on the pages I've scanned. You can email ${cfg.contactEmail} for help.` : 'I haven’t found a reliable answer on the pages I scanned, so I won’t guess. Please use the website’s Contact section to ask With Szara directly.',source:''};
  }
  function findWalkTarget(question){
    const words=(question.toLowerCase().match(/[a-z0-9]+/g)||[]).filter(w=>w.length>3&&!stop.has(w));
    let best=null,score=0;
    for(const n of nodes){
      const t=n.textContent.toLowerCase().slice(0,1100);
      let s=words.reduce((a,w)=>a+(t.includes(w)?1:0),0);
      if(/contact|quote|start|project/.test(question.toLowerCase())&&/contact|start|project/.test(t))s+=2;
      if(s>score){score=s;best=n;}
    }
    return best;
  }
  async function answer(question){
    if(inQuestion||!question.trim())return;
    inQuestion=true;appendMessage(question.trim(),true);input.value='';setStatus('Looking through website content…');
    const target=findWalkTarget(question);
    // Keep SZARVIS stationary: no page scrolling or character movement.
    let result;
    if(cfg.aiEndpoint && aiAvailable && !isTT()){
      try{
        const response=await fetch(cfg.aiEndpoint,{
          method:'POST',headers:{'Content-Type':'application/json'},
          signal:AbortSignal.timeout(11000),
          body:JSON.stringify({question:question.trim().slice(0,420),site:location.origin,
            history:chatHistory.slice(-6),
            documents:documents.slice(0,7).map(d=>({url:d.url,title:d.title,text:d.text.slice(0,1250)}))})
        });
        if(!response.ok)throw Error('Assistant unavailable');
        const data=await response.json();
        if(typeof data.answer!=='string')throw Error('Invalid assistant response');
        result={answer:data.answer,source:allowedLink(data.source||'')?data.source:''};
      }catch{aiAvailable=false;const offline=respondLocally(question);result={answer:'I could not reach the AI service. Here is what I found on the website:\n\n'+offline.answer,source:offline.source};modeLabel.textContent='SITE GUIDE · TAP 🔊 FOR VOICE';}
    }else{result=respondLocally(question);}
    appendMessage(result.answer,false,result.source);
    chatHistory.push({role:'user',content:question.trim().slice(0,420)},{role:'assistant',content:result.answer.slice(0,750)});
    if(chatHistory.length>12)chatHistory.splice(0,chatHistory.length-12);
    speakReply(result.answer);
    setStatus(`Ready · ${documents.length} page${documents.length===1?'':'s'} indexed`);
    say('Found something for you!');inQuestion=false;
  }
  function toggle(open){
    panel.hidden=!open;launcher.setAttribute('aria-expanded',String(open));launcher.textContent=open?'Close assistant ✕':'●  Ask '+cfg.name+' ↗';
    if(!open){launcher.focus();} if(open){checkAI();input.focus();if(transcript.children.length===0)appendMessage(`Hi! I'm ${cfg.name}. I can walk through this website, scan its sections and help you find answers. What are you looking for?`);}
  }
  // A tap on the character is a direct audio gesture: opens chat and starts voice.
  function talkToWalker(){
    toggle(true);
    if(speechSupported){
      if(!voiceEnabled)voiceButton.click();
      else speakReply('I am right here. Ask me about websites, our projects, or how to get started.');
    }
  }
  walker.addEventListener('click',talkToWalker);
  walker.addEventListener('keydown',e=>{
    if(e.key==='Enter'||e.key===' '){e.preventDefault();talkToWalker();}
  });
  launcher.addEventListener('click',()=>toggle(panel.hidden));
  $('.wsz-close').addEventListener('click',()=>{toggle(false);stopTalking()});
  $('.wsz-panel-title').textContent=cfg.name;
  launcher.setAttribute('aria-label','Open '+cfg.name+' assistant');
  $('.wsz-compose').addEventListener('submit',e=>{e.preventDefault();answer(input.value)});
  root.querySelectorAll('[data-ask]').forEach(el=>el.addEventListener('click',()=>answer(el.dataset.ask)));
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){toggle(false);stopTalking()}});
  window.addEventListener('resize',()=>{at={x:clamp(at.x,12,innerWidth-85),y:clamp(at.y,110,innerHeight-126)};walker.style.left=at.x+'px';walker.style.top=at.y+'px';if(active)glow(active)});
  async function explore(){
    await sleep(1100);
    while(loop){
      if(!inQuestion && !moving && document.visibilityState!=='hidden'){
        const opts=nodes.filter(visible);
        if(opts.length){const different=opts.filter(n=>n!==active);const choices=different.length?different:opts;const target=choices[Math.floor(Math.random()*choices.length)];await walkTo(target,'Exploring your website…');}
      }
      await sleep(reduceMotion?5000:3900);
    }
  }
  crawl().then(()=>{if(cfg.autoExplore)explore()});
  window.WithSzaraWalker={open:()=>toggle(true),ask:answer,refresh:crawl,stop:()=>{loop=false;}};
})();
