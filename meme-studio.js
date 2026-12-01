/* Declarative media recipes: no model-generated HTML, URLs, CSS or executable code. */
(function(){
'use strict';
const escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const str=(x,n)=>typeof x==='string'?x.slice(0,n):'';
const own=(o,k)=>typeof k==='string'&&Object.prototype.hasOwnProperty.call(o||{},k);
const source=(a,k)=>{const path=own(a.media,k)?a.media[k]:own(a.avatars,k)?a.avatars[k]:'';return typeof path==='string'&&/^assets\/[a-zA-Z0-9_./-]+\.(?:webp|png|jpe?g|gif)$/i.test(path)&&!path.includes('..')?path:''};
const types=['roster','comparison','reaction','poster','chart'];
const allowed=(r,a)=>{if(!r||typeof r!=='object'||!types.includes(r.kind)||!Array.isArray(r.items)||r.items.length<1||r.items.length>24)return false;return r.items.every(x=>x&&typeof x==='object'&&source(a,x.art)&&typeof x.caption==='string'&&x.caption.length<=180&&(r.kind!=='chart'||typeof x.value==='number'&&Number.isFinite(x.value)&&x.value>=0&&x.value<=1e9))};
function render(r,a){
 if(!allowed(r,a))return '';
 const title=str(r.title,160),footer=str(r.footer,220),kind=r.kind;
 const items=r.items;
 const max=kind==='chart'?Math.max(1,...items.map(x=>x.value)):1;
 const img=x=>'<img loading="lazy" decoding="async" src="'+escape(source(a,x.art))+'" alt="'+escape(str(x.art,100))+'">';
 const tiles=items.map(x=>{
 const cap=escape(str(x.caption,180)),label=escape(str(x.label,70));
 if(kind==='chart')return '<div class="nm-chart-row">'+img(x)+'<div><b>'+cap+'</b><div class="nm-track"><span style="width:'+Math.round(x.value/max*100)+'%"></span></div></div><strong>'+escape(String(x.value))+'</strong></div>';
 return '<div class="nm-tile">'+img(x)+'<div class="nm-text">'+(label?'<small>'+label+'</small>':'')+'<strong>'+cap+'</strong></div></div>';
 }).join('');
 return '<figure class="nm-meme nm-'+kind+'">'+(title?'<figcaption>'+escape(title)+'</figcaption>':'')+'<div class="nm-items">'+tiles+'</div>'+(footer?'<div class="nm-footer">'+escape(footer)+'</div>':'')+'<div class="nm-credit">Fictional fan edit · '+(kind==='chart'?'Satirical illustration, not benchmark data':'NEXUS community artwork')+'</div></figure>';
}
window.NexusMemeStudio={render,valid:allowed};
const style=document.createElement('style');
style.textContent='.nm-meme{margin:12px 0;background:#151518;color:#fff;border:1px solid #35353c;border-radius:10px;overflow:hidden;font-family:system-ui,sans-serif}.nm-meme figcaption{font-weight:900;text-align:center;line-height:1.15;padding:14px;font-size:clamp(18px,4vw,32px);overflow-wrap:anywhere}.nm-items{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:3px}.nm-roster .nm-items{grid-template-columns:repeat(4,minmax(0,1fr))}.nm-tile{position:relative;aspect-ratio:1/1;min-width:0;overflow:hidden;background:#34303e}.nm-tile img{width:100%;height:100%;object-fit:cover;display:block}.nm-text{position:absolute;bottom:0;left:0;right:0;padding:20px 6px 7px;background:linear-gradient(transparent,rgba(0,0,0,.95));text-align:center;overflow-wrap:anywhere}.nm-text strong{display:block;font-size:clamp(12px,2.6vw,23px);line-height:1.1;font-weight:950;text-shadow:2px 2px 0 #000,-1px -1px 0 #000}.nm-text small{display:block;font-size:11px;color:#ddd}.nm-poster .nm-items{grid-template-columns:1fr}.nm-poster .nm-tile{aspect-ratio:4/3}.nm-reaction .nm-items{grid-template-columns:1fr}.nm-reaction .nm-tile{display:grid;grid-template-columns:32% 1fr;aspect-ratio:auto;align-items:center;min-height:110px;background:#eee;color:#151518}.nm-reaction .nm-tile img{aspect-ratio:1;object-fit:cover}.nm-reaction .nm-text{position:static;background:none;color:#111;padding:10px}.nm-reaction .nm-text strong{text-shadow:none}.nm-reaction .nm-text small{color:#555}.nm-footer{padding:12px;font-weight:800;text-align:center;overflow-wrap:anywhere}.nm-credit{padding:6px 10px;font-size:10px;color:#bcbcc5;text-align:center}.nm-chart .nm-items{display:block;padding:12px}.nm-chart-row{display:grid;grid-template-columns:45px minmax(0,1fr) auto;gap:9px;align-items:center;margin:12px 0}.nm-chart-row img{width:45px;height:45px;object-fit:cover;border-radius:5px}.nm-chart-row b{font-size:13px}.nm-track{height:12px;background:#393943;border-radius:2px;overflow:hidden;margin-top:6px}.nm-track span{display:block;height:100%;background:#d6ab58}.nm-chart-row strong{font-variant-numeric:tabular-nums;font-size:14px}@media(max-width:480px){.nm-roster .nm-items{grid-template-columns:repeat(3,minmax(0,1fr))}.nm-text small{font-size:10px}}';
document.head.appendChild(style);
})();
