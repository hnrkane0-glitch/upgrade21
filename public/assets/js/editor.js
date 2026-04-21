// ═══════════════════════════════════════════════════════════════════════
// QuickCart Page Editor v4.1 — editor.js
// Requires: firebase.js loaded first
// Architecture: Left panel controls + iframe preview with postMessage bridge
// ═══════════════════════════════════════════════════════════════════════

var _cfg = {};
var _dirty = false;
var _hist = []; var _hi = -1;
var _zoom = 100;
var _dev = 'desktop';
var _mode = 'edit';
var _panelOpen = true;
var _iframeReady = false;
var _ftEl = null;
var _ftRect = null;

// ── LAYERS ──────────────────────────────────────────────────────────
var LAYERS = [
  {id:'subbar',     name:'Subscribe Bar',  ico:'📢', vis:true},
  {id:'ticker',     name:'Ticker Bar',     ico:'📡', vis:true},
  {id:'nav',        name:'Navigation',     ico:'🧭', vis:true},
  {id:'hero',       name:'Hero Banner',    ico:'🦸', vis:true},
  {id:'cats',       name:'Category Grid',  ico:'📦', vis:true},
  {id:'products',   name:'Products Grid',  ico:'🛒', vis:true},
  {id:'promo',      name:'Promo Banner',   ico:'📣', vis:true},
  {id:'stores',     name:'Partner Stores', ico:'🏪', vis:true},
  {id:'newsletter', name:'Newsletter',     ico:'📧', vis:true},
  {id:'footer',     name:'Footer',         ico:'🦶', vis:true},
];

var QUICK_EDITS = [
  {key:'hero-h',       label:'Hero Title'},
  {key:'hero-eyebrow', label:'Hero Badge'},
  {key:'hero-p',       label:'Hero Text'},
  {key:'cta-solid',    label:'CTA Button 1'},
  {key:'cta-outline',  label:'CTA Button 2'},
  {key:'logo-text',    label:'Logo Text'},
  {key:'ticker',       label:'Ticker Bar'},
  {key:'footer-bot',   label:'Footer Text'},
  {key:'subbar',       label:'Subscribe Bar'},
  {key:'nav-links',    label:'Nav Links'},
];

// ── LAYERS PANEL ────────────────────────────────────────────────────
function renderLayers() {
  var list = document.getElementById('layers-list');
  list.innerHTML = LAYERS.map(function(l) {
    return '<div class="layer'+(l.vis?'':' hid')+'" draggable="true" data-lid="'+l.id+'" onclick="selectLayer(\''+l.id+'\')">'
      +'<span class="l-drag">⠿</span>'
      +'<span class="l-ico">'+l.ico+'</span>'
      +'<span class="l-name">'+l.name+'</span>'
      +'<button class="l-vis" onclick="togLayer(event,\''+l.id+'\')" title="Toggle">'+(l.vis?'👁':'○')+'</button>'
      +'</div>';
  }).join('');
  var qb = document.getElementById('quick-edit-btns');
  qb.innerHTML = QUICK_EDITS.map(function(q) {
    return '<button onclick="quickJumpEdit(\''+q.key+'\')" style="padding:5px 6px;background:#1a1a1a;border:1px solid #222;color:#555;font-size:9px;font-weight:700;cursor:pointer;text-align:left;letter-spacing:.04em;text-transform:uppercase;transition:.12s;" onmouseover="this.style.color=\'#fff\';this.style.borderColor=\'#ff4d00\'" onmouseout="this.style.color=\'#555\';this.style.borderColor=\'#222\'">'+q.label+'</button>';
  }).join('');
  setupLayerDnD();
}

function selectLayer(id) {
  document.querySelectorAll('.layer').forEach(function(el){el.classList.remove('sel');});
  var el = document.querySelector('[data-lid="'+id+'"]');
  if(el) el.classList.add('sel');
  postFrame({action:'scrollToSection', id:id});
  setStatus('Viewing: '+id+' section');
}

function togLayer(e, id) {
  e.stopPropagation();
  var l = LAYERS.find(function(x){return x.id===id;});
  if(!l) return;
  l.vis = !l.vis;
  if(!_cfg.sections) _cfg.sections = {};
  _cfg.sections[id] = l.vis;
  var tog = document.getElementById('s-'+id);
  if(tog) tog.checked = l.vis;
  renderLayers(); applyToFrame(); markDirty();
}

function setupLayerDnD() {
  var items = document.querySelectorAll('.layer');
  var src = null;
  items.forEach(function(item) {
    item.addEventListener('dragstart', function(){ src=this; this.style.opacity='.3'; });
    item.addEventListener('dragend',   function(){ this.style.opacity='1'; src=null; });
    item.addEventListener('dragover',  function(e){ e.preventDefault(); this.style.background='#1e1400'; });
    item.addEventListener('dragleave', function(){ this.style.background=''; });
    item.addEventListener('drop', function(e) {
      e.preventDefault(); this.style.background='';
      if(!src||src===this) return;
      var ids = LAYERS.map(function(l){return l.id;});
      var si=ids.indexOf(src.dataset.lid), ti=ids.indexOf(this.dataset.lid);
      if(si<0||ti<0) return;
      LAYERS.splice(ti,0,LAYERS.splice(si,1)[0]);
      renderLayers(); markDirty();
    });
  });
}

function quickJumpEdit(key) {
  postFrame({action:'highlightElement', key:key});
  setStatus('Highlighting: '+key);
}

// ── TABS & ACCORDIONS ───────────────────────────────────────────────
function switchTab(name, btn) {
  ['elements','design','content','seo'].forEach(function(t){
    document.getElementById('tab-'+t).style.display = t===name?'block':'none';
  });
  document.querySelectorAll('.ptab').forEach(function(b){b.classList.remove('on');});
  if(btn) btn.classList.add('on');
}

function togPg(hd) {
  var body = hd.nextElementSibling;
  var open = body.classList.contains('open');
  body.classList.toggle('open', !open);
  hd.classList.toggle('open', !open);
}

// ── DEVICE ──────────────────────────────────────────────────────────
function setDevice(d) {
  _dev = d;
  document.querySelectorAll('.dev-btn').forEach(function(b){b.classList.remove('on');});
  document.getElementById('d-'+{desktop:'desk',tablet:'tab',mobile:'mob'}[d]).classList.add('on');
  var iframe = document.getElementById('preview-iframe');
  var w = {desktop:'100%',tablet:'768px',mobile:'390px'}[d];
  var h = {desktop:'900px',tablet:'1024px',mobile:'844px'}[d];
  iframe.style.width = w; iframe.style.height = h;
  document.getElementById('dev-label').textContent = d.charAt(0).toUpperCase()+d.slice(1);
  postFrame({action:'setDevice', device:d});
}

// ── EDIT/PREVIEW MODE ───────────────────────────────────────────────
function setMode(m) {
  _mode = m;
  document.getElementById('m-edit').classList.toggle('on', m==='edit');
  document.getElementById('m-preview').classList.toggle('on', m==='preview');
  postFrame({action: m==='edit' ? 'enableEditMode' : 'disableEditMode'});
  document.getElementById('edit-hint').textContent = m==='edit'
    ? 'Click any element in the preview to edit it inline'
    : 'Preview mode — changes disabled';
}

// ── ZOOM ────────────────────────────────────────────────────────────
function adjZoom(delta) {
  if(delta===0){ _zoom=100; }
  else { _zoom = Math.min(150, Math.max(40, _zoom+delta)); }
  var iframe = document.getElementById('preview-iframe');
  iframe.style.transform = 'scale('+(_zoom/100)+')';
  iframe.style.transformOrigin = 'top center';
  document.getElementById('zm-lbl').textContent = _zoom+'%';
}

// ── COLOR PRESETS ───────────────────────────────────────────────────
var PRESETS = {
  dark:   {bg:'#0d0d0d',text:'#ffffff',nav:'#0a0a0a',accent:'#ff4d00',card:'#1a1a1a',border:'#2a2a2a',heroBg:'#0a0a0a',heroText:'#ffffff',footerBg:'#060606',tickerBg:'#060606'},
  light:  {bg:'#fafaf8',text:'#0a0a0a',nav:'#ffffff',accent:'#ff4d00',card:'#ffffff',border:'#e8e6e0',heroBg:'#0a0a0a',heroText:'#ffffff',footerBg:'#0a0a0a',tickerBg:'#0a0a0a'},
  navy:   {bg:'#0a1628',text:'#e8eaf6',nav:'#0a1628',accent:'#4a90e2',card:'#0f2040',border:'#1e3a5f',heroBg:'#050e1a',heroText:'#e8eaf6',footerBg:'#050e1a',tickerBg:'#050e1a'},
  sunset: {bg:'#1a0a00',text:'#fff3e0',nav:'#1a0a00',accent:'#ff6b2b',card:'#2a1500',border:'#3d2000',heroBg:'#0d0500',heroText:'#fff3e0',footerBg:'#0d0500',tickerBg:'#0a0400'},
  forest: {bg:'#f0f4f0',text:'#1a2e1a',nav:'#0d2b0d',accent:'#2d6a2d',card:'#ffffff',border:'#c8d8c8',heroBg:'#0d2b0d',heroText:'#f0f4f0',footerBg:'#0a1a0a',tickerBg:'#0a1a0a'},
  purple: {bg:'#1a0a2e',text:'#f3e5f5',nav:'#12001e',accent:'#a855f7',card:'#250a40',border:'#4a1a6a',heroBg:'#0d0018',heroText:'#f3e5f5',footerBg:'#0d0018',tickerBg:'#0a0012'},
  gold:   {bg:'#0d0800',text:'#fff8e1',nav:'#0d0800',accent:'#f4c542',card:'#1a1200',border:'#2a2000',heroBg:'#050400',heroText:'#fff8e1',footerBg:'#050400',tickerBg:'#040300'},
  rose:   {bg:'#fff5f5',text:'#3d0000',nav:'#1a0000',accent:'#e53935',card:'#ffffff',border:'#ffd0d0',heroBg:'#1a0000',heroText:'#fff5f5',footerBg:'#1a0000',tickerBg:'#120000'},
};
var COL_INPUTS = {bg:'c-bg',text:'c-text',nav:'c-nav',accent:'c-accent',card:'c-card',border:'c-border',heroBg:'c-hero',heroText:'c-herotext',footerBg:'c-footer',tickerBg:'c-ticker'};
var COL_VALS   = {bg:'cv-bg',text:'cv-text',nav:'cv-nav',accent:'cv-accent',card:'cv-card',border:'cv-border',heroBg:'cv-hero',heroText:'cv-herotext',footerBg:'cv-footer',tickerBg:'cv-ticker'};

function doPreset(name, el) {
  document.querySelectorAll('.preset').forEach(function(p){p.classList.remove('on');});
  if(el) el.classList.add('on');
  var p = PRESETS[name]; if(!p) return;
  if(!_cfg.colors) _cfg.colors = {};
  Object.assign(_cfg.colors, p);
  Object.entries(COL_INPUTS).forEach(function(e){ var inp=document.getElementById(e[1]); if(inp&&p[e[0]]) inp.value=p[e[0]]; });
  Object.entries(COL_VALS).forEach(function(e){ var el2=document.getElementById(e[1]); if(el2&&p[e[0]]) el2.textContent=p[e[0]]; });
  applyToFrame(); markDirty();
}

function setColor(key, inp) {
  var val = inp.value;
  if(!_cfg.colors) _cfg.colors = {};
  _cfg.colors[key] = val;
  var cvId = COL_VALS[key];
  if(cvId){ var cv=document.getElementById(cvId); if(cv) cv.textContent=val; }
  applyToFrame(); markDirty();
}

// ── FONTS ────────────────────────────────────────────────────────────
function setCfgFont(key, val) {
  if(!_cfg.fonts) _cfg.fonts = {};
  _cfg.fonts[key] = val;
  applyToFrame(); markDirty();
}
function setCfg(key, val) { _cfg[key]=val; applyToFrame(); markDirty(); }

// ── CONTENT UPDATERS ─────────────────────────────────────────────────
function updateBrand() {
  _cfg.logo        = document.getElementById('b-name').value||'QuickCart';
  _cfg.logoAccent  = document.getElementById('b-accent').value||'CART';
  _cfg.tagline     = document.getElementById('b-tagline').value;
  _cfg.logoImage   = document.getElementById('b-logo').value;
  _cfg.faviconEmoji= document.getElementById('b-fav').value;
  applyToFrame(); markDirty();
}
function updateSubBar() {
  _cfg.subBarText  = document.getElementById('sb-text').value;
  _cfg.subBarCta   = document.getElementById('sb-cta').value;
  _cfg.subBarBg    = document.getElementById('sb-bg').value;
  _cfg.subBarColor = document.getElementById('sb-color').value;
  document.getElementById('cv-sb-bg').textContent    = _cfg.subBarBg;
  document.getElementById('cv-sb-color').textContent = _cfg.subBarColor;
  applyToFrame(); markDirty();
}
function updateNav() {
  _cfg.navLinks = [
    document.getElementById('nav1').value,
    document.getElementById('nav2').value,
    document.getElementById('nav3').value,
    document.getElementById('nav4').value,
    document.getElementById('nav5').value,
    document.getElementById('nav6').value,
  ].filter(Boolean);
  _cfg.navCta1 = document.getElementById('nav-cta1').value;
  _cfg.navCta2 = document.getElementById('nav-cta2').value;
  applyToFrame(); markDirty();
}
function updateHero() {
  _cfg.heroHeadline = document.getElementById('h-title').value;
  _cfg.heroEyebrow  = document.getElementById('h-eye').value;
  _cfg.heroPara     = document.getElementById('h-sub').value;
  _cfg.heroCta1     = document.getElementById('h-cta1').value;
  _cfg.heroCta2     = document.getElementById('h-cta2').value;
  _cfg.heroDeco     = document.getElementById('h-deco').value;
  applyToFrame(); markDirty();
}
function updateHeroStats() {
  _cfg.heroStats = [
    {val:document.getElementById('hs1-val').value, lbl:document.getElementById('hs1-lbl').value},
    {val:document.getElementById('hs2-val').value, lbl:document.getElementById('hs2-lbl').value},
    {val:document.getElementById('hs3-val').value, lbl:document.getElementById('hs3-lbl').value},
  ];
  applyToFrame(); markDirty();
}
function updateTicker() {
  var raw = document.getElementById('t-items').value;
  _cfg.ticker = raw.split('\n').map(function(s){return s.trim();}).filter(Boolean).join(',');
  applyToFrame(); markDirty();
}
function updatePromo() {
  _cfg.promo      = document.getElementById('promo-txt').value;
  _cfg.promoCta   = document.getElementById('promo-cta').value;
  _cfg.promoBg    = document.getElementById('promo-bg').value;
  _cfg.promoColor = document.getElementById('promo-col').value;
  document.getElementById('cv-promo').textContent    = _cfg.promoBg;
  document.getElementById('cv-promoCol').textContent = _cfg.promoColor;
  var pp = document.getElementById('promo-preview');
  pp.textContent   = _cfg.promo||'Banner preview';
  pp.style.background = _cfg.promoBg||'#ff4d00';
  pp.style.color   = _cfg.promoColor||'#fff';
  applyToFrame(); markDirty();
}
function updateCats() {
  var inps = document.querySelectorAll('#cat-list .cat-inp');
  var cats = [];
  inps.forEach(function(inp){ if(inp.value.trim()) cats.push(inp.value.trim()); });
  _cfg.catLabels = cats;
  var title = document.getElementById('cats-title').value;
  if(title) _cfg.catsTitle = title;
  applyToFrame(); markDirty();
}
function addCatField() {
  var list = document.getElementById('cat-list');
  var div = document.createElement('div'); div.className='f';
  var n = list.querySelectorAll('.cat-inp').length+1;
  div.innerHTML='<label>Cat '+n+'</label><input type="text" class="cat-inp" placeholder="📷 New Category" oninput="updateCats()">';
  list.appendChild(div);
}
function updateSectionTitles() {
  _cfg.sec1Title = document.getElementById('sec1-title').value;
  _cfg.sec2Title = document.getElementById('sec2-title').value;
  _cfg.sec3Title = document.getElementById('sec3-title').value;
  _cfg.secMore   = document.getElementById('sec-more').value;
  applyToFrame(); markDirty();
}
function updateFooter() {
  _cfg.footerDesc  = document.getElementById('f-desc').value;
  _cfg.footerCopy1 = document.getElementById('f-copy1').value;
  _cfg.footerCopy2 = document.getElementById('f-copy2').value;
  _cfg.fc1Title    = document.getElementById('fc1-title').value;
  _cfg.fc2Title    = document.getElementById('fc2-title').value;
  _cfg.fc3Title    = document.getElementById('fc3-title').value;
  applyToFrame(); markDirty();
}
function toggleSection(id, vis) {
  if(!_cfg.sections) _cfg.sections = {};
  _cfg.sections[id] = vis;
  var l = LAYERS.find(function(x){return x.id===id;});
  if(l){ l.vis=vis; renderLayers(); }
  applyToFrame(); markDirty();
}
function applyCustomCSS() {
  _cfg.customCss = document.getElementById('s-css').value;
  applyToFrame(); markDirty();
}
function updSeo() {
  var t = document.getElementById('seo-title').value;
  var d = document.getElementById('seo-desc').value;
  document.getElementById('seo-pt').textContent = t||'Your Store — QuickCart';
  document.getElementById('seo-pd').textContent = d||'Description…';
}

// ── FLOATING TOOLBAR ─────────────────────────────────────────────────
function showFloatToolbar(elKey, rect, label) {
  _ftEl = elKey; _ftRect = rect;
  var tb = document.getElementById('float-toolbar');
  document.getElementById('ft-section-name').textContent = label || elKey;
  var iframe = document.getElementById('preview-iframe');
  var iframeRect = iframe.getBoundingClientRect();
  var scale = _zoom/100;
  var top  = iframeRect.top  + (rect.top  * scale) - 45;
  var left = iframeRect.left + (rect.left * scale);
  top  = Math.max(54,  Math.min(top,  window.innerHeight-120));
  left = Math.max(280, Math.min(left, window.innerWidth-400));
  tb.style.top = top+'px'; tb.style.left = left+'px';
  tb.style.position = 'fixed';
  tb.classList.add('show');
  document.getElementById('st-element').textContent = 'Editing: '+label;
}
function closeFloatToolbar() {
  document.getElementById('float-toolbar').classList.remove('show');
  document.getElementById('st-element').textContent = 'No element selected';
  document.getElementById('sel-box').style.display='none';
  _ftEl = null;
}
function commitEdit() { postFrame({action:'commitEdit', key:_ftEl}); closeFloatToolbar(); markDirty(); }
function ftExec(cmd)           { postFrame({action:'execCmd',      cmd:cmd,   key:_ftEl}); }
function ftFontSize(v)         { if(v) postFrame({action:'setStyle', key:_ftEl, prop:'fontSize',      val:v}); }
function ftFontFamily(v)       { if(v) postFrame({action:'setStyle', key:_ftEl, prop:'fontFamily',    val:v}); }
function ftTextColor(v)        { postFrame({action:'setStyle', key:_ftEl, prop:'color',        val:v}); }
function ftBgColor(v)          { postFrame({action:'setStyle', key:_ftEl, prop:'background',   val:v}); }
function ftLetterSpacing(delta){ postFrame({action:'adjustStyle',key:_ftEl, prop:'letterSpacing',delta:delta}); }

// ── IFRAME COMMUNICATION ─────────────────────────────────────────────
function applyToFrame() {
  postFrame({action:'applyConfig', cfg:buildFullCfg()});
}
function buildFullCfg() {
  var full = JSON.parse(JSON.stringify(_cfg));
  full.customCss  = document.getElementById('s-css').value;
  full.seoTitle   = document.getElementById('seo-title').value;
  full.seoDesc    = document.getElementById('seo-desc').value;
  full.seoOg      = document.getElementById('seo-og').value;
  full.waLink     = document.getElementById('s-wa').value;
  full.igLink     = document.getElementById('s-ig').value;
  full.twLink     = document.getElementById('s-tw').value;
  full.fbLink     = document.getElementById('s-fb').value;
  full.tkLink     = document.getElementById('s-tk').value;
  full.gaId       = document.getElementById('s-ga').value;
  full.fbPixel    = document.getElementById('s-fbpx').value;
  return full;
}
function postFrame(msg) {
  try { document.getElementById('preview-iframe').contentWindow.postMessage(msg,'*'); } catch(e){}
}

// ── HOVER / SELECTION BOXES ──────────────────────────────────────────
function showHoverBox(rect, label) {
  var iframe = document.getElementById('preview-iframe');
  var ir = iframe.getBoundingClientRect();
  var scale = _zoom/100;
  var hb = document.getElementById('hover-box');
  var hl = document.getElementById('hover-label');
  hb.style.cssText += ';display:block;left:'+(ir.left+rect.left*scale)+'px;top:'+(ir.top+rect.top*scale)+'px;width:'+(rect.width*scale)+'px;height:'+(rect.height*scale)+'px;';
  hl.style.cssText += ';display:block;left:'+(ir.left+rect.left*scale)+'px;top:'+(ir.top+rect.top*scale-18)+'px;';
  hl.textContent = label;
}
function showSelectionBox(rect) {
  var iframe = document.getElementById('preview-iframe');
  var ir = iframe.getBoundingClientRect();
  var scale = _zoom/100;
  var sb = document.getElementById('sel-box');
  sb.style.cssText += ';display:block;left:'+(ir.left+rect.left*scale)+'px;top:'+(ir.top+rect.top*scale)+'px;width:'+(rect.width*scale)+'px;height:'+(rect.height*scale)+'px;';
}

// ── FIELD JUMP MAP ───────────────────────────────────────────────────
function jumpToField(key) {
  var map = {
    'hero-h':       {tab:'content',field:'h-title'},
    'hero-eyebrow': {tab:'content',field:'h-eye'},
    'hero-p':       {tab:'content',field:'h-sub'},
    'cta-solid':    {tab:'content',field:'h-cta1'},
    'cta-outline':  {tab:'content',field:'h-cta2'},
    'hero-deco':    {tab:'content',field:'h-deco'},
    'logo-text':    {tab:'content',field:'b-name'},
    'ticker':       {tab:'content',field:'t-items'},
    'subbar':       {tab:'content',field:'sb-text'},
    'nav-link-0':   {tab:'content',field:'nav1'},
    'nav-link-1':   {tab:'content',field:'nav2'},
    'nav-link-2':   {tab:'content',field:'nav3'},
    'promo-bar':    {tab:'content',field:'promo-txt'},
    'footer-copy':  {tab:'content',field:'f-copy1'},
    'footer-desc':  {tab:'content',field:'f-desc'},
    'cats-title':   {tab:'content',field:'cats-title'},
    'sec1-title':   {tab:'content',field:'sec1-title'},
  };
  var target = map[key]; if(!target) return;
  var tabBtns = document.querySelectorAll('.ptab');
  var tabNames = ['elements','design','content','seo'];
  switchTab(target.tab, tabBtns[tabNames.indexOf(target.tab)]);
  setTimeout(function(){
    var fEl = document.getElementById(target.field);
    if(fEl){
      fEl.scrollIntoView({behavior:'smooth', block:'center'});
      fEl.style.borderColor='#ff4d00';
      fEl.focus();
      setTimeout(function(){fEl.style.borderColor='';}, 2000);
    }
  }, 100);
}

// ── DIRTY / UNDO / REDO ──────────────────────────────────────────────
function markDirty() {
  _dirty = true;
  document.getElementById('unsaved-badge').style.display='inline-block';
  document.getElementById('st-saved').textContent='● Unsaved changes';
  document.getElementById('st-saved').className='si o';
  _hist = _hist.slice(0,_hi+1);
  _hist.push(JSON.parse(JSON.stringify(_cfg)));
  if(_hist.length>50) _hist.shift();
  _hi = _hist.length-1;
}
function doUndo() {
  if(_hi>0){ _hi--; _cfg=JSON.parse(JSON.stringify(_hist[_hi])); populate(); applyToFrame(); QC.toast('Undone'); }
}
function doRedo() {
  if(_hi<_hist.length-1){ _hi++; _cfg=JSON.parse(JSON.stringify(_hist[_hi])); populate(); applyToFrame(); QC.toast('Redone'); }
}

// ── SAVE & PUBLISH ───────────────────────────────────────────────────
async function savePublish() {
  var btn = document.getElementById('save-btn');
  btn.textContent='⏳ Saving…'; btn.disabled=true;
  var full = buildFullCfg();
  full.savedAt = new Date().toISOString();
  _cfg = full;
  try {
    await QC.put(QC.getCfgUrl(), full);
    _dirty = false;
    document.getElementById('unsaved-badge').style.display='none';
    document.getElementById('st-saved').textContent='✓ Saved '+new Date().toLocaleTimeString('en-NG');
    document.getElementById('st-saved').className='si g';
    QC.toast('✅ Published! Changes are live on your store.');
    applyToFrame();
  } catch(err) {
    QC.toast('❌ Save failed — check connection');
  }
  btn.textContent='💾 Save & Publish'; btn.disabled=false;
}

// ── LOAD CONFIG ──────────────────────────────────────────────────────
async function loadConfig() {
  try {
    var cfg = await QC.get(QC.getCfgUrl());
    if(!cfg) return;
    _cfg = cfg;
    _hist = [JSON.parse(JSON.stringify(_cfg))]; _hi=0;
    populate();
    QC.toast('Config loaded ✓');
  } catch(e) { QC.toast('Starting with defaults'); }
}

// ── POPULATE PANEL FROM CONFIG ───────────────────────────────────────
function populate() {
  var c = _cfg;
  if(c.colors) {
    Object.entries(COL_INPUTS).forEach(function(e){
      var val=c.colors[e[0]]; if(!val) return;
      var inp=document.getElementById(e[1]); if(inp) inp.value=val;
      var cvId=COL_VALS[e[0]]; if(cvId){ var cv=document.getElementById(cvId); if(cv) cv.textContent=val; }
    });
  }
  if(c.fonts){
    if(c.fonts.headingFont){var fh=document.getElementById('f-heading');if(fh)fh.value=c.fonts.headingFont;}
    if(c.fonts.bodyFont)   {var fb=document.getElementById('f-body');  if(fb)fb.value=c.fonts.bodyFont;}
    if(c.fonts.fontSize)   {var fs=document.getElementById('f-size');  if(fs)fs.value=c.fonts.fontSize;}
  }
  var fmap={
    logo:'b-name',logoAccent:'b-accent',tagline:'b-tagline',logoImage:'b-logo',faviconEmoji:'b-fav',
    subBarText:'sb-text',subBarCta:'sb-cta',
    heroHeadline:'h-title',heroEyebrow:'h-eye',heroPara:'h-sub',heroCta1:'h-cta1',heroCta2:'h-cta2',heroDeco:'h-deco',
    promo:'promo-txt',promoCta:'promo-cta',
    footerDesc:'f-desc',footerCopy1:'f-copy1',footerCopy2:'f-copy2',
    fc1Title:'fc1-title',fc2Title:'fc2-title',fc3Title:'fc3-title',
    catsTitle:'cats-title',
    sec1Title:'sec1-title',sec2Title:'sec2-title',sec3Title:'sec3-title',secMore:'sec-more',
    waLink:'s-wa',igLink:'s-ig',twLink:'s-tw',fbLink:'s-fb',tkLink:'s-tk',
    gaId:'s-ga',fbPixel:'s-fbpx',customCss:'s-css',
    seoTitle:'seo-title',seoDesc:'seo-desc',seoOg:'seo-og',
    cardsPerRow:'l-cols',cardStyle:'l-card',
  };
  Object.entries(fmap).forEach(function(e){
    if(c[e[0]]!==undefined){ var el=document.getElementById(e[1]); if(el) el.value=c[e[0]]; }
  });
  if(c.ticker){ var ti=document.getElementById('t-items'); if(ti) ti.value=c.ticker.split(',').map(function(s){return s.trim();}).join('\n'); }
  if(c.navLinks){ c.navLinks.forEach(function(v,i){ var el=document.getElementById('nav'+(i+1)); if(el)el.value=v; }); }
  if(c.heroStats){ c.heroStats.forEach(function(s,i){ var iv=document.getElementById('hs'+(i+1)+'-val');var il=document.getElementById('hs'+(i+1)+'-lbl'); if(iv)iv.value=s.val||''; if(il)il.value=s.lbl||''; }); }
  if(c.catLabels){ var inps=document.querySelectorAll('#cat-list .cat-inp'); c.catLabels.forEach(function(v,i){ if(inps[i])inps[i].value=v; }); }
  if(c.promoBg){ var pb=document.getElementById('promo-bg');if(pb)pb.value=c.promoBg; var pbc=document.getElementById('cv-promo');if(pbc)pbc.textContent=c.promoBg; }
  if(c.promoColor){ var pc=document.getElementById('promo-col');if(pc)pc.value=c.promoColor; }
  if(c.subBarBg){ var sbb=document.getElementById('sb-bg');if(sbb)sbb.value=c.subBarBg; }
  if(c.subBarColor){ var sbc=document.getElementById('sb-color');if(sbc)sbc.value=c.subBarColor; }
  if(c.sections){
    ['ticker','hero','subbar','cats','promo','nl','footer'].forEach(function(id){
      var tog=document.getElementById('s-'+id); if(tog) tog.checked=c.sections[id]!==false;
      var l=LAYERS.find(function(x){return x.id===id;}); if(l) l.vis=c.sections[id]!==false;
    });
    renderLayers();
  }
  updSeo();
  updatePromo();
}

// ── LOAD PREVIEW ─────────────────────────────────────────────────────
function loadPreview() {
  var iframe = document.getElementById('preview-iframe');
  var user = QCAuth.getUser();
  var userParam = (user && user !== 'admin') ? '&store='+encodeURIComponent(user) : '';
  iframe.src = '/store.html?editor=1'+userParam+'&t='+Date.now();
  document.getElementById('url-bar').value = 'store.html — Live Preview';
}

// ── HELPERS ──────────────────────────────────────────────────────────
function setStatus(msg) { document.getElementById('st-element').textContent = msg; }

function openLive() {
  var user = QCAuth.getUser();
  window.open((!user||user==='admin') ? '/store.html' : '/store.html?store='+encodeURIComponent(user), '_blank');
}
function goBack()  { window.location.href = '/admin/'; }

function exportCfg() {
  var b = new Blob([JSON.stringify(buildFullCfg(),null,2)],{type:'application/json'});
  var a = document.createElement('a'); a.href=URL.createObjectURL(b); a.download='page-config.json'; a.click();
}
function doImport(inp) {
  var file=inp.files[0]; if(!file) return;
  var r=new FileReader();
  r.onload=function(e){ try{_cfg=JSON.parse(e.target.result);populate();applyToFrame();markDirty();QC.toast('Config imported!');}catch(err){QC.toast('Invalid JSON');} };
  r.readAsText(file);
}
function resetCfg() {
  if(!confirm('Reset all settings to defaults?')) return;
  _cfg={}; populate(); applyToFrame(); markDirty(); QC.toast('Reset to defaults');
}
function toggleMobilePanel() {
  _panelOpen = !_panelOpen;
  document.getElementById('panels').classList.toggle('mob-open', _panelOpen);
  document.getElementById('mob-toggle').textContent = _panelOpen ? '✕' : '⚙️';
}

// ── KEYBOARD SHORTCUTS ───────────────────────────────────────────────
document.addEventListener('keydown', function(e){
  if((e.ctrlKey||e.metaKey)&&e.key==='z'&&!e.shiftKey){ e.preventDefault(); doUndo(); }
  if((e.ctrlKey||e.metaKey)&&(e.key==='y'||(e.key==='z'&&e.shiftKey))){ e.preventDefault(); doRedo(); }
  if((e.ctrlKey||e.metaKey)&&e.key==='s'){ e.preventDefault(); savePublish(); }
  if(e.key==='Escape'){ closeFloatToolbar(); }
});

// ── RESIZE HANDLE ────────────────────────────────────────────────────
(function(){
  var panels  = document.getElementById('panels');
  var preview = document.getElementById('preview');
  var rh = document.createElement('div');
  rh.style.cssText='position:absolute;right:-3px;top:0;bottom:0;width:6px;cursor:col-resize;z-index:1001;';
  rh.addEventListener('mouseenter',function(){this.style.background='#ff4d00';});
  rh.addEventListener('mouseleave',function(){if(!dragging)this.style.background='';});
  panels.appendChild(rh);
  var dragging=false,sx=0,sw=0;
  rh.addEventListener('mousedown',function(e){dragging=true;sx=e.clientX;sw=panels.offsetWidth;rh.style.background='#ff4d00';e.preventDefault();});
  document.addEventListener('mousemove',function(e){
    if(!dragging) return;
    var w=Math.min(500,Math.max(220,sw+(e.clientX-sx)));
    panels.style.width=w+'px'; preview.style.left=w+'px';
  });
  document.addEventListener('mouseup',function(){dragging=false;rh.style.background='';});
})();

// ── INIT ─────────────────────────────────────────────────────────────
// Message listener set up FIRST — before anything async — so we never
// miss the 'ready' signal from the store iframe.
window.addEventListener('message', function(e) {
  if(!e.data) return;
  var d = e.data;
  if(d.action==='ready') {
    _iframeReady = true;
    setTimeout(function(){ applyToFrame(); if(_mode==='edit') postFrame({action:'enableEditMode'}); }, 150);
  }
  if(d.action==='elementClicked') {
    showFloatToolbar(d.key, d.rect, d.label);
    if(d.rect) showSelectionBox(d.rect);
    jumpToField(d.key);
  }
  if(d.action==='elementHovered') { if(d.rect) showHoverBox(d.rect, d.label); }
  if(d.action==='elementLeft') {
    document.getElementById('hover-box').style.display='none';
    document.getElementById('hover-label').style.display='none';
  }
  if(d.action==='configRequest') { applyToFrame(); }
  if(d.action==='textChanged') {
    if(!_cfg.inlineText) _cfg.inlineText={};
    _cfg.inlineText[d.key]=d.value; markDirty();
  }
});

// iframe onload fallback — fires if 'ready' was missed
document.addEventListener('DOMContentLoaded', function(){
  var iframe = document.getElementById('preview-iframe');
  if(iframe) {
    iframe.addEventListener('load', function(){
      setTimeout(function(){ applyToFrame(); if(_mode==='edit') postFrame({action:'enableEditMode'}); }, 400);
    });
  }

  // Wire up accordion open states
  document.querySelectorAll('.pg-hd.open').forEach(function(hd){ hd.nextElementSibling.classList.add('open'); });

  // Set logged-in user in status bar
  var user = QCAuth ? QCAuth.getUser() : null;
  var stUser = document.getElementById('st-user');
  if(stUser) stUser.textContent = user || 'admin';

  renderLayers();
  loadConfig().then(function(){ loadPreview(); });
  setDevice('desktop');
  setMode('edit');
});
