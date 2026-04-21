// ═══════════════════════════════════════════════════════════════════════
// QuickCart — Store Bridge (store-bridge.js)
// Handles: loading config from Firebase on page load,
//          receiving live updates from page-editor.html via postMessage,
//          and sending click/hover events back to the editor.
// Requires: firebase.js loaded first
// ═══════════════════════════════════════════════════════════════════════

// ── APPLY PAGE CONFIG ────────────────────────────────────────────────
// Called both on initial load (from Firebase) and on live updates
// (from page-editor via postMessage applyConfig action)
function applyPageConfig(cfg) {
  if(!cfg) return;
  var root = document.documentElement;

  // ── COLORS ──────────────────────────────────────────────────────
  if(cfg.colors){
    var c=cfg.colors;
    if(c.bg)    root.style.setProperty('--bg',   c.bg);
    if(c.text){ root.style.setProperty('--text', c.text); root.style.setProperty('--black',c.text); }
    if(c.card)  root.style.setProperty('--card', c.card);
    if(c.accent){ root.style.setProperty('--accent',c.accent); root.style.setProperty('--accent2',c.accent); }
    if(c.border) root.style.setProperty('--border',c.border);
    if(c.priceColor) root.style.setProperty('--price-color',c.priceColor);
    if(c.discColor)  root.style.setProperty('--green',c.discColor);
    if(c.nav){ var navEl=document.querySelector('.nav'); if(navEl) navEl.style.background=c.nav; }
    if(c.heroBg){
      root.style.setProperty('--hero-bg',c.heroBg);
      var heroSection=document.querySelector('.hero'); if(heroSection) heroSection.style.background=c.heroBg;
    }
    if(c.heroText){
      root.style.setProperty('--hero-text',c.heroText);
      var heroSection2=document.querySelector('.hero'); if(heroSection2) heroSection2.style.color=c.heroText;
    }
    if(c.footerBg){
      root.style.setProperty('--footer-bg',c.footerBg);
      var footerSection=document.querySelector('footer,.footer'); if(footerSection) footerSection.style.background=c.footerBg;
    }
    if(c.tickerBg){
      root.style.setProperty('--ticker-bg',c.tickerBg);
      var tickerSection=document.querySelector('.ticker'); if(tickerSection) tickerSection.style.background=c.tickerBg;
    }
  }

  // ── LOGO ────────────────────────────────────────────────────────
  if(cfg.logoImage){
    var logoEl=document.getElementById('site-logo');
    if(logoEl) logoEl.innerHTML='<img src="'+cfg.logoImage+'" alt="Logo" style="height:36px;max-width:160px;object-fit:contain;">';
  } else if(cfg.logo){
    var lt=document.querySelector('.logo-text');
    if(lt){
      var accent=(cfg.logoAccent||'CART').toUpperCase();
      var base=(cfg.logo||'QUICKCART').toUpperCase().replace(accent,'');
      lt.innerHTML=base+'<em>'+accent+'</em>';
    }
  }

  // ── FONTS ────────────────────────────────────────────────────────
  var _bodyFont    = (cfg.fonts&&cfg.fonts.bodyFont)    || cfg.bodyFont;
  var _headingFont = (cfg.fonts&&cfg.fonts.headingFont) || cfg.headingFont;
  var _fontSize    = (cfg.fonts&&cfg.fonts.fontSize)    || cfg.fontSize;
  if(_bodyFont) document.body.style.fontFamily=_bodyFont;
  if(_headingFont){
    var hs=document.getElementById('qc-heading-font')||document.createElement('style');
    hs.id='qc-heading-font';
    hs.textContent='.hero-h,.logo-text{font-family:'+_headingFont+'!important;}';
    if(!document.getElementById('qc-heading-font')) document.head.appendChild(hs);
  }
  if(_fontSize) document.body.style.fontSize=_fontSize;

  // ── HERO ─────────────────────────────────────────────────────────
  if(cfg.heroHeadline){
    var hh=document.querySelector('.hero-h');
    if(hh) hh.innerHTML=cfg.heroHeadline.split('|').join('<br>');
  }
  if(cfg.heroPara){ var hp=document.querySelector('.hero-p'); if(hp) hp.textContent=cfg.heroPara; }
  if(cfg.heroCta1){ var cta1=document.querySelector('.cta-solid');   if(cta1) cta1.textContent=cfg.heroCta1; }
  if(cfg.heroCta2){ var cta2=document.querySelector('.cta-outline'); if(cta2) cta2.textContent=cfg.heroCta2; }
  if(cfg.heroEyebrow){
    var eyebrows=document.querySelectorAll('.hero-eyebrow span');
    if(!eyebrows.length) eyebrows=document.querySelectorAll('.hero-eyebrow');
    eyebrows.forEach(function(el){el.textContent=cfg.heroEyebrow;});
  }
  if(cfg.heroDeco){
    var decos=document.querySelectorAll('.hero-deco,[data-deco]');
    decos.forEach(function(el){el.textContent=cfg.heroDeco;});
  }
  if(cfg.heroStats&&Array.isArray(cfg.heroStats)){
    cfg.heroStats.forEach(function(s,i){
      var valEl=document.querySelector('[data-hs-val="'+(i+1)+'"]');
      var lblEl=document.querySelector('[data-hs-lbl="'+(i+1)+'"]');
      if(valEl&&s.val) valEl.textContent=s.val;
      if(lblEl&&s.lbl) lblEl.textContent=s.lbl;
    });
  }
  if(cfg.tagline){
    document.querySelectorAll('[data-tagline],.site-tagline').forEach(function(el){el.textContent=cfg.tagline;});
  }

  // ── TICKER ───────────────────────────────────────────────────────
  if(cfg.ticker){
    var tt=document.querySelector('.ticker-track');
    if(tt){
      var items=cfg.ticker.split(',').map(function(t){return t.trim();}).filter(Boolean);
      if(items.length) tt.innerHTML=items.concat(items).map(function(t){return '<span class="t-item">'+t+'</span>';}).join('');
    }
  }

  // ── PROMO / SUBSCRIBE BAR ────────────────────────────────────────
  if(cfg.promo){
    document.querySelectorAll('.promo-text,[data-promo-text]').forEach(function(el){el.textContent=cfg.promo;});
  }
  if(cfg.promoCta){
    document.querySelectorAll('.promo-cta-btn,[data-promo-cta]').forEach(function(el){el.textContent=cfg.promoCta;});
  }
  if(cfg.promoBg){
    var pb=document.querySelector('.promo-bar,[data-promo-bg]');
    if(pb) pb.style.background=cfg.promoBg;
  }
  if(cfg.promoColor){
    var pb2=document.querySelector('.promo-bar,[data-promo-bg]');
    if(pb2) pb2.style.color=cfg.promoColor;
  }
  if(cfg.subBarText){
    document.querySelectorAll('.subbar-text,.promo-text,[data-promo-text],[data-subbar-text]').forEach(function(el){el.textContent=cfg.subBarText;});
  }
  if(cfg.subBarCta){
    document.querySelectorAll('.promo-cta-btn,[data-promo-cta],[data-subbar-cta]').forEach(function(el){el.textContent=cfg.subBarCta;});
  }
  if(cfg.subBarBg){
    var sb=document.querySelector('.promo-bar,.subbar');
    if(sb) sb.style.background=cfg.subBarBg;
  }
  if(cfg.subBarColor){
    var sb2=document.querySelector('.promo-bar,.subbar');
    if(sb2) sb2.style.color=cfg.subBarColor;
  }

  // ── NAV LINKS ────────────────────────────────────────────────────
  if(cfg.navLinks&&Array.isArray(cfg.navLinks)){
    var nlEls=document.querySelectorAll('.nav-links .nl');
    cfg.navLinks.forEach(function(label,i){ if(nlEls[i]) nlEls[i].textContent=label; });
  }

  // ── CATEGORIES ───────────────────────────────────────────────────
  if(cfg.catLabels&&Array.isArray(cfg.catLabels)){
    var catBtns=document.querySelectorAll('.cat-btn:not([data-cat="all"]),.cat-tab:not([data-cat="all"])');
    cfg.catLabels.forEach(function(label,i){ if(catBtns[i]) catBtns[i].textContent=label; });
  }
  if(cfg.catsTitle){
    document.querySelectorAll('.cats-title,[data-cats-title]').forEach(function(el){el.textContent=cfg.catsTitle;});
  }

  // ── SECTION TITLES ────────────────────────────────────────────────
  if(cfg.sec1Title||cfg.sec2Title||cfg.sec3Title){
    var sTitles=document.querySelectorAll('.sec-title');
    if(cfg.sec1Title&&sTitles[0]) sTitles[0].textContent=cfg.sec1Title;
    if(cfg.sec2Title&&sTitles[1]) sTitles[1].textContent=cfg.sec2Title;
    if(cfg.sec3Title&&sTitles[2]) sTitles[2].textContent=cfg.sec3Title;
  }
  if(cfg.secMore){
    document.querySelectorAll('.sec-more,.see-more,.view-all').forEach(function(el){el.textContent=cfg.secMore;});
  }

  // ── FOOTER ───────────────────────────────────────────────────────
  if(cfg.footerCopy1){
    var fc=document.querySelectorAll('.footer-copy,.footer-copyright');
    if(fc[0]) fc[0].textContent=cfg.footerCopy1;
  }
  if(cfg.footerCopy2){
    var fp=document.querySelectorAll('.footer-privacy');
    if(fp[0]) fp[0].textContent=cfg.footerCopy2;
  }
  if(cfg.footerDesc){
    document.querySelectorAll('.footer-desc,.f-desc').forEach(function(el){el.textContent=cfg.footerDesc;});
  }
  if(cfg.fc1Title||cfg.fc2Title||cfg.fc3Title){
    var fCols=document.querySelectorAll('.footer-col-title');
    if(cfg.fc1Title&&fCols[0]) fCols[0].textContent=cfg.fc1Title;
    if(cfg.fc2Title&&fCols[1]) fCols[1].textContent=cfg.fc2Title;
    if(cfg.fc3Title&&fCols[2]) fCols[2].textContent=cfg.fc3Title;
  }

  // ── SOCIAL LINKS ─────────────────────────────────────────────────
  if(cfg.waLink) document.querySelectorAll('[href*="wa.me"],[href*="whatsapp"]').forEach(function(el){el.href='https://wa.me/'+cfg.waLink.replace(/[^0-9]/g,'');});
  if(cfg.igLink) document.querySelectorAll('[href*="instagram"]').forEach(function(el){el.href=cfg.igLink;});
  if(cfg.twLink) document.querySelectorAll('[href*="twitter"],[href*="x.com"]').forEach(function(el){el.href=cfg.twLink;});
  if(cfg.fbLink) document.querySelectorAll('[href*="facebook"]').forEach(function(el){el.href=cfg.fbLink;});

  // ── LAYOUT ───────────────────────────────────────────────────────
  if(cfg.cardsPerRow){
    var cs=document.getElementById('qc-cards-col')||document.createElement('style');
    cs.id='qc-cards-col';
    cs.textContent='.dgrid{grid-template-columns:repeat('+cfg.cardsPerRow+',1fr)!important;}';
    if(!document.getElementById('qc-cards-col')) document.head.appendChild(cs);
  }

  // ── SECTIONS SHOW/HIDE ────────────────────────────────────────────
  if(cfg.sections){
    var s=cfg.sections;
    function showHide(sels,show){
      sels.forEach(function(sel){ document.querySelectorAll(sel).forEach(function(el){ el.style.display=show?'':'none'; }); });
    }
    if(s.subbar  !==undefined) showHide(['.promo-bar','.subbar'],          s.subbar);
    if(s.ticker  !==undefined) showHide(['.ticker'],                        s.ticker);
    if(s.hero    !==undefined) showHide(['.hero'],                          s.hero);
    if(s.cats    !==undefined) showHide(['.cats'],                          s.cats);
    if(s.promo   !==undefined) showHide(['.promo-bar'],                     s.promo);
    if(s.nl      !==undefined) showHide(['.newsletter','.nl-section'],      s.nl);
    if(s.footer  !==undefined) showHide(['footer','.footer'],               s.footer);
  }

  // ── SEO ──────────────────────────────────────────────────────────
  if(cfg.seoTitle) document.title=cfg.seoTitle;
  if(cfg.seoDesc){ var md=document.querySelector('meta[name="description"]'); if(md) md.setAttribute('content',cfg.seoDesc); }
  if(cfg.faviconEmoji){
    var link=document.querySelector("link[rel='icon']")||document.createElement('link');
    link.rel='icon';
    link.href='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>'+cfg.faviconEmoji+'</text></svg>';
    if(!document.querySelector("link[rel='icon']")) document.head.appendChild(link);
  }

  // ── CUSTOM CSS ────────────────────────────────────────────────────
  if(cfg.customCss){
    var cssEl=document.getElementById('qc-custom-css')||document.createElement('style');
    cssEl.id='qc-custom-css'; cssEl.textContent=cfg.customCss;
    if(!document.getElementById('qc-custom-css')) document.head.appendChild(cssEl);
  }

  window._pageConfig=cfg;
}

// ── CLICK-TO-EDIT BRIDGE ─────────────────────────────────────────────
(function(){
  var _editMode=false, _lastHover=null;

  var EDITS=[
    {sel:'.hero-h',                       key:'hero-h',       label:'Hero Headline'},
    {sel:'.hero-eyebrow span',            key:'hero-eyebrow', label:'Hero Eyebrow'},
    {sel:'.hero-p',                       key:'hero-p',       label:'Hero Paragraph'},
    {sel:'.cta-solid',                    key:'cta-solid',    label:'Primary CTA'},
    {sel:'.cta-outline',                  key:'cta-outline',  label:'Secondary CTA'},
    {sel:'.hero-deco',                    key:'hero-deco',    label:'Hero Deco Text'},
    {sel:'.logo-text',                    key:'logo-text',    label:'Logo Text'},
    {sel:'.ticker',                       key:'ticker',       label:'Ticker Bar'},
    {sel:'.promo-bar',                    key:'promo-bar',    label:'Promo Banner'},
    {sel:'.promo-text,[data-promo-text]', key:'promo-bar',    label:'Promo Text'},
    {sel:'.footer-copy',                  key:'footer-copy',  label:'Footer Copyright'},
    {sel:'.footer-desc,.f-desc',          key:'footer-desc',  label:'Footer Description'},
    {sel:'.sec-title',                    key:'sec1-title',   label:'Section Title'},
    {sel:'.cats-title,[data-cats-title]', key:'cats-title',   label:'Categories Title'},
  ];

  function msg(obj){ try{ window.parent.postMessage(obj,'*'); }catch(e){} }

  function findDef(el){
    for(var i=0;i<EDITS.length;i++){
      try{
        var nodes=document.querySelectorAll(EDITS[i].sel);
        for(var j=0;j<nodes.length;j++){
          if(nodes[j]===el||nodes[j].contains(el)||el.contains(nodes[j])) return EDITS[i];
        }
      }catch(e){}
    }
    return null;
  }

  function getRect(el){
    var r=el.getBoundingClientRect();
    return {top:r.top+window.scrollY,left:r.left+window.scrollX,width:r.width,height:r.height};
  }

  var _stylesInjected=false;
  function injectStyles(){
    if(_stylesInjected) return; _stylesInjected=true;
    var s=document.createElement('style');
    s.textContent='[data-qc-h]{outline:2px dashed rgba(255,77,0,.7)!important;background:rgba(255,77,0,.05)!important;cursor:pointer!important;}[data-qc-s]{outline:2px solid #ff4d00!important;box-shadow:0 0 0 4px rgba(255,77,0,.18)!important;}';
    document.head.appendChild(s);
  }

  function enableEdit(){ _editMode=true; injectStyles(); document.body.setAttribute('data-editor','1'); }
  function disableEdit(){
    _editMode=false; document.body.removeAttribute('data-editor');
    document.querySelectorAll('[data-qc-h]').forEach(function(el){el.removeAttribute('data-qc-h');});
    document.querySelectorAll('[data-qc-s]').forEach(function(el){el.removeAttribute('data-qc-s');});
    _lastHover=null;
  }

  document.addEventListener('mousemove',function(e){
    if(!_editMode) return;
    var el=e.target, def=null;
    for(var d=0;d<5&&el&&el!==document.body;d++){ def=findDef(el); if(def) break; el=el.parentElement; }
    if(_lastHover&&_lastHover!==el){ _lastHover.removeAttribute('data-qc-h'); msg({action:'elementLeft'}); _lastHover=null; }
    if(def&&el&&!el.hasAttribute('data-qc-h')){
      el.setAttribute('data-qc-h','1'); _lastHover=el;
      msg({action:'elementHovered',key:def.key,label:def.label,rect:getRect(el)});
    }
  });

  document.addEventListener('click',function(e){
    if(!_editMode) return;
    var el=e.target, def=null;
    for(var d=0;d<5&&el&&el!==document.body;d++){ def=findDef(el); if(def) break; el=el.parentElement; }
    if(!def){ document.querySelectorAll('[data-qc-s]').forEach(function(x){x.removeAttribute('data-qc-s');}); return; }
    e.preventDefault(); e.stopPropagation();
    document.querySelectorAll('[data-qc-s]').forEach(function(x){x.removeAttribute('data-qc-s');});
    el.setAttribute('data-qc-s','1');
    msg({action:'elementClicked',key:def.key,label:def.label,rect:getRect(el)});
  },true);

  document.addEventListener('mouseleave',function(){
    if(_lastHover){ _lastHover.removeAttribute('data-qc-h'); _lastHover=null; }
    msg({action:'elementLeft'});
  });

  function highlight(key){
    var def=EDITS.find(function(d){return d.key===key;});
    if(!def) return;
    var el=document.querySelector(def.sel); if(!el) return;
    el.scrollIntoView({behavior:'smooth',block:'center'});
    el.setAttribute('data-qc-s','1');
    setTimeout(function(){el.removeAttribute('data-qc-s');},2500);
  }

  // ── MAIN MESSAGE LISTENER ─────────────────────────────────────────
  window.addEventListener('message',function(e){
    if(!e.data) return;
    var d=e.data;
    if(d.action==='applyConfig'&&d.cfg)    applyPageConfig(d.cfg);
    if(d.action==='enableEditMode')         enableEdit();
    if(d.action==='disableEditMode')        disableEdit();
    if(d.action==='highlightElement')       highlight(d.key);
    if(d.action==='setStyle'&&d.key){
      var def=EDITS.find(function(x){return x.key===d.key;});
      if(def) document.querySelectorAll(def.sel).forEach(function(el){el.style[d.prop]=d.val;});
    }
    if(d.action==='scrollToSection'){
      var el=document.getElementById(d.id)||document.querySelector('.'+d.id+'-section,.'+d.id);
      if(el) el.scrollIntoView({behavior:'smooth',block:'start'});
    }
  });

  // ── FIRE READY — retry 3 times so race condition can't happen ─────
  function signalReady(){ try{ window.parent.postMessage({action:'ready'},'*'); }catch(e){} }
  if(document.readyState==='complete'||document.readyState==='interactive'){
    signalReady(); setTimeout(signalReady,350); setTimeout(signalReady,900);
  } else {
    window.addEventListener('DOMContentLoaded',function(){
      signalReady(); setTimeout(signalReady,350); setTimeout(signalReady,900);
    });
  }

})();

// ── LOAD CONFIG FROM FIREBASE ON NORMAL PAGE LOAD ────────────────────
(function loadPageConfig(){
  if(window.location.search.indexOf('editor=1')!==-1) return; // editor pushes its own config
  var ns = (typeof QC !== 'undefined') ? QC.getStoreNS() : 'https://sneakerai-c96f0-default-rtdb.firebaseio.com';
  fetch(ns+'/settings/page_config.json')
    .then(function(r){ return r.ok?r.json():null; })
    .then(function(cfg){ applyPageConfig(cfg); })
    .catch(function(){});
})();
