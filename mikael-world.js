(()=>{
"use strict";
const api=(...a)=>window.MikaelHQApi(...a),$=id=>document.getElementById(id),esc=s=>String(s??"").replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]));
const STOCKS=[
 ["CEH","Chocolate Emergency Holdings"],["BOM","Bank of Micky Financial Group"],["GOBS","The Daily Gobshite Media"],["EVLY","Eventually Airways"],["POTA","Potato Industries International"],["PAIR","Premium Air Ltd"],["PAPR","Micky’s Executive Paperclips"],["BTW","Bluetooth Water Co."],["TFF","Tax Fraud Flakes Foods"],["NAPS","Department of Naps PLC"],["RDFL","RedFlagr Technologies"],["QDBV","Questionable Decisions Beverages"],["ICE","Micky Premium Ice Cubes"],["CHIP","One Chip Delivery Group"],["BAG","Invisible Handbag Holdings"],["LOAD","Eau de Loadshedding Fragrance House"],["NITE","Indoor Night Sunglasses Inc."],["ROCK","Luxury Rock Corporation"],["TUES","Tuesday Global"],["SCIG","Suspiciously Cheap Insurance Group"],["FASH","Fashionista Designer Shoes Group"]
];
const MAX_MEDIA=16*1024*1024;
const FULFILLED_KEY="mikaelhq-ent-fulfilled-v1";
let snapshot=null,timer=null,lastDeliveryMsg="";
let showAlreadyUploaded=false;
const selectedFiles=new Map();
function loadFulfilled(){try{return new Set(JSON.parse(localStorage.getItem(FULFILLED_KEY)||"[]"))}catch{return new Set()}}
const fulfilledIds=loadFulfilled();
function saveFulfilled(){try{localStorage.setItem(FULFILLED_KEY,JSON.stringify([...fulfilledIds].slice(-150)))}catch{}}

if($("worldStock"))$("worldStock").innerHTML=STOCKS.map(([t,n])=>`<option value="${t}">${t} — ${esc(n)}</option>`).join("");

function dataURL(file,forcedMime=""){
 return new Promise((res,rej)=>{
  const r=new FileReader();
  r.onload=()=>{let out=String(r.result||"");if(forcedMime&&out.startsWith("data:"))out=out.replace(/^data:[^;,]*/,"data:"+forcedMime);res(out)};
  r.onerror=()=>rej(new Error("Couldn't read that file."));
  r.readAsDataURL(file);
 });
}
function formatBytes(n){n=Number(n)||0;if(n>=1024*1024)return(n/(1024*1024)).toFixed(n>=10*1024*1024?1:2)+" MB";if(n>=1024)return(n/1024).toFixed(1)+" KB";return n+" B"}
function typeLabel(p){return p.type==="theatre"?"🎭 Theatre Show":p.type==="opera"?"🎼 The Opera":p.type==="live"?"🎤 Live Show":"🎧 Exclusive Song"}
function classify(file){
 const ext=String(file?.name||"").toLowerCase();
 const isM4A=/\.m4a$/.test(ext);
 const isAudio=isM4A||/^audio\//.test(file?.type||"")||/\.(mp3|aac|wav|ogg|flac|opus)$/.test(ext);
 const isVideo=!isM4A&&(/^video\//.test(file?.type||"")||/\.(mp4|mov|m4v|webm|avi|mkv)$/.test(ext));
 return{ext,isM4A,isAudio,isVideo};
}
function validate(p,file){
 if(!p||!file)return"Choose the matching media file first.";
 const{isAudio,isVideo}=classify(file),flexible=p.mediaType==="audio_or_video"||p.type==="live";
 if(p.mediaType==="audio"&&!isAudio)return"Exclusive Songs need an audio file.";
 if(!flexible&&p.mediaType!=="audio"&&!isVideo)return"This ticket needs a video file.";
 if(flexible&&!isAudio&&!isVideo)return"Live Shows accept an audio or video file.";
 if(file.size>MAX_MEDIA)return`This file is ${formatBytes(file.size)}. Keep remote entertainment uploads under 16 MB.`;
 return"";
}
function acceptFor(p){
 const flexible=p.mediaType==="audio_or_video"||p.type==="live";
 if(flexible)return".m4a,.mp3,.aac,.wav,.ogg,.flac,.opus,.mp4,.mov,.m4v,.webm,audio/m4a,audio/x-m4a,audio/mp4,audio/*,video/*";
 if(p.mediaType==="audio")return".m4a,.mp3,.aac,.wav,.ogg,.flac,.opus,audio/m4a,audio/x-m4a,audio/mp4,audio/*";
 return".mp4,.mov,.m4v,.webm,video/*";
}
function chooserFor(p){const flexible=p.mediaType==="audio_or_video"||p.type==="live";return flexible?"🎧🎬 Choose audio or video":p.mediaType==="audio"?"🎧 Choose audio":"🎬 Choose video"}

function render(){
 const prices=$("worldPrices"),purchases=$("worldPurchases"),status=$("worldEntStatus");if(!prices||!purchases)return;
 const stocks=snapshot?.stocks||[];
 prices.innerHTML=stocks.length?stocks.map(s=>`<div><span><b>${esc(s.ticker)}</b> ${esc(s.name)}</span><strong>${Number(s.price||0).toFixed(2).replace(/\.00$/,'')} MB ${s.frozen?'❄️':''}</strong></div>`).join(""):'<div class="worldEmpty">Open The Internet on LizzyOS once so the market can sync here.</div>';
 const portfolio=snapshot?.portfolio||{},holdings=Array.isArray(portfolio.holdings)?portfolio.holdings:[],trades=Array.isArray(portfolio.trades)?portfolio.trades:[],summary=$("worldPortfolioSummary"),hold=$('worldHoldings'),tradeEl=$('worldTrades');
 if(summary){const pnl=Number(portfolio.pnl||0);summary.innerHTML=`Portfolio <b>${Number(portfolio.value||0).toFixed(2).replace(/\.00$/,'')} MB</b> · Invested <b>${Number(portfolio.cost||0).toFixed(2).replace(/\.00$/,'')} MB</b> · P/L <b class="${pnl>=0?'worldGain':'worldLoss'}">${pnl>=0?'+':''}${pnl.toFixed(2).replace(/\.00$/,'')} MB</b>`}
 if(hold)hold.innerHTML=holdings.length?holdings.map(h=>{const pnl=Number(h.pnl||0);return `<article class="worldHolding"><div><b>${esc(h.ticker)}</b><span>${esc(h.name)}</span></div><div class="worldHoldingNumbers"><strong>${Number(h.shares||0)} share${Number(h.shares||0)===1?'':'s'}</strong><span>Avg ${Number(h.avg||0).toFixed(2).replace(/\.00$/,'')} MB · Now ${Number(h.price||0).toFixed(2).replace(/\.00$/,'')} MB</span><span>Value ${Number(h.value||0).toFixed(2).replace(/\.00$/,'')} MB · <b class="${pnl>=0?'worldGain':'worldLoss'}">${pnl>=0?'+':''}${pnl.toFixed(2).replace(/\.00$/,'')} MB (${Number(h.pnlPct||0).toFixed(1)}%)</b></span></div></article>`}).join(''):'<div class="worldEmpty">Lizzy does not own any shares yet.</div>';
 if(tradeEl)tradeEl.innerHTML=trades.length?trades.map(tr=>`<div class="worldTrade ${tr.side==='buy'?'buy':'sell'}"><div><b>${tr.side==='buy'?'🛒 BOUGHT':'💸 SOLD'} ${Number(tr.qty||0)} ${esc(tr.ticker)}</b><span>${new Date(tr.at||Date.now()).toLocaleString()}</span></div><strong>${Number(tr.total||0).toFixed(2).replace(/\.00$/,'')} MB <small>@ ${Number(tr.unitPrice||0).toFixed(2).replace(/\.00$/,'')} each</small></strong></div>`).join(''):'<div class="worldEmpty">No share purchases or sales recorded yet.</div>';
 const all=snapshot?.purchases||[];
 const pending=all.filter(p=>p.status!=="ready"&&!fulfilledIds.has(p.id));
 const ps=showAlreadyUploaded?all:pending;
 const completedCount=all.length-pending.length;
 status.textContent=lastDeliveryMsg|| (snapshot?.at?`● Synced ${new Date(snapshot.at).toLocaleString()} · Spendable ${Number(snapshot.cash||0).toFixed(2).replace(/\.00$/,'')} MB`:'○ Waiting for LizzyOS to sync');
 const restoreToggle=completedCount?`<button type="button" id="worldToggleUploaded" class="primary" style="margin:8px 0 14px 0">${showAlreadyUploaded?'Hide uploaded tickets':`Show ${completedCount} previously uploaded ticket(s) / resend missing video`}</button>`:'';
 purchases.innerHTML=restoreToggle+(ps.length?ps.slice().reverse().map(p=>{
  const selected=selectedFiles.get(p.id),accept=acceptFor(p),chooser=chooserFor(p);
  return `<article class="worldPurchase">
   <div class="worldPurchaseHead"><div><b>${typeLabel(p)}</b><span>${esc(p.title)} · ${esc(p.tier)} · ${Number(p.price||0)} MB</span></div><em class="${p.status==='ready'?'ready':'waiting'}">${p.status==='ready'?'READY':'WAITING FOR MEDIA'}</em></div>
   <p>Purchased ${new Date(p.boughtAt).toLocaleString()}</p>
   <label class="worldUpload"><input type="file" data-world-media="${esc(p.id)}" accept="${accept}"><span>${selected?'✅ '+esc(selected.name):chooser} <small>${selected?formatBytes(selected.size):'up to 16 MB'}</small></span></label>
   ${selected?`<div class="worldUploadResult"><b>✅ File selected:</b> ${esc(selected.name)} · ${formatBytes(selected.size)}<br><span>Ready to upload.</span></div>`:""}
   <button class="primary" data-world-deliver="${esc(p.id)}" ${selected?'':'disabled'}>${selected?((fulfilledIds.has(p.id)||p.status==='ready')?'Re-send selected file to this ticket':'Upload selected file'):'Choose a file first'}</button>
   ${(fulfilledIds.has(p.id)||p.status==='ready')?'<small style="display:block;margin:5px 0 9px">Previously uploaded. Re-send only if this ticket is missing on Lizzy\'s site; it will not charge a new ticket.</small>':''}
   <div class="worldUploadResult" data-world-result="${esc(p.id)}"></div>
  </article>`;
 }).join(""):'<div class="worldEmpty">No pending entertainment deliveries. Use Show previously uploaded tickets to resend an episode if Lizzy did not receive it.</div>');
 const uploadedToggle=document.getElementById('worldToggleUploaded');
 if(uploadedToggle)uploadedToggle.onclick=()=>{showAlreadyUploaded=!showAlreadyUploaded;render()};
 purchases.querySelectorAll('[data-world-media]').forEach(input=>input.onchange=()=>{
  const id=input.dataset.worldMedia,p=(snapshot?.purchases||[]).find(x=>x.id===id),file=input.files?.[0],result=document.querySelector(`[data-world-result="${CSS.escape(id)}"]`);
  if(!file){selectedFiles.delete(id);render();return}
  const err=validate(p,file);
  if(err){selectedFiles.delete(id);if(result)result.textContent='❌ '+err;input.value='';return}
  selectedFiles.set(id,file);render();
 });
 purchases.querySelectorAll('[data-world-deliver]').forEach(b=>b.onclick=()=>deliver(b.dataset.worldDeliver));
}


async function loadNotificationControl(){
 const root=$("worldNotificationControl");if(!root)return;
 root.textContent="Loading notification status…";
 try{
  const data=await api("world_ent_hq_status"),c=data.control||{},rs=data.receipts||[],audit=data.audit;
  const ledger=audit?.ledger||[],duplicateIds=ledger.filter((x,i)=>ledger.findIndex(y=>y.id===x.id)!==i);
  const unmatched=rs.filter(p=>p.ledgerId&&!ledger.some(x=>x.id===p.ledgerId));
  root.innerHTML=`<div style="display:flex;flex-wrap:wrap;gap:8px;margin:8px 0"><button class="primary" data-notify-toggle="paused">${c.paused?"Resume":"Pause"} entertainment alerts</button><button class="primary" data-notify-toggle="genericPaused">${c.genericPaused?"Resume":"Pause"} generic alerts</button><button class="primary" data-notify-refresh>Refresh audit</button></div>
  <p>Entertainment: <b>${c.paused?"Paused":"Active"}</b> · Generic fallback: <b>${c.genericPaused?"Paused":"Active"}</b>. Other dedicated alerts and Telegram commands are unaffected. Paused alerts are not replayed.</p>
  <p>${audit?`Last reported ticket count: ${Number(audit.ticketCount)||0} · Recent entertainment debits: ${ledger.length} · Repeated ledger IDs: ${duplicateIds.length} · Recent linked tickets without a matching debit in this limited sample: ${unmatched.length}.`:"Awaiting updated LizzyOS ledger snapshot."} No automatic balance adjustments.</p>
  <div style="max-height:360px;overflow:auto">${rs.map(p=>`<div style="padding:8px 0;border-bottom:1px solid #8885"><b>${esc(p.title)} · ${esc(p.tier)} · ${Number(p.price)||0} MB</b><br><small>${esc(new Date(p.boughtAt).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg"}))} SAST · ${esc(p.delivery.replaceAll("_"," "))} · ${esc(p.id)}</small></div>`).join("")||"<p>No synced tickets yet.</p>"}</div>
  <details><summary>Recent entertainment debits</summary>${ledger.map(x=>`<p>${esc(x.description)} · ${Number(x.amount)||0} MB · balance ${Number(x.balanceAfter)||0} MB<br><small>${esc(new Date(x.at).toLocaleString())} · ${esc(x.id)}</small></p>`).join("")||"<p>No debit records in the snapshot.</p>"}</details>`;
  root.querySelectorAll("[data-notify-toggle]").forEach(btn=>btn.onclick=async()=>{btn.disabled=true;try{const key=btn.dataset.notifyToggle;await api("world_ent_hq_control",{[key]:!c[key]});await loadNotificationControl()}catch(e){root.textContent="Control update failed: "+e.message}});
  root.querySelector("[data-notify-refresh]").onclick=loadNotificationControl;
 }catch(e){root.textContent="Notification control unavailable: "+e.message;}
}

async function load(){
 if(!window.MikaelHQApi)return;
 loadNotificationControl();
 try{const d=await api('world_snapshot_get');snapshot=d.snapshot||null;render()}catch(e){if($("worldEntStatus"))$("worldEntStatus").textContent=e.message}
 clearInterval(timer);
 timer=setInterval(async()=>{if(!document.getElementById('world')?.classList.contains('hidden'))try{const d=await api('world_snapshot_get');snapshot=d.snapshot||snapshot;render()}catch{}},8000);
}
async function marketCommand(scope,action){
 const result=$("worldMarketResult"),ticker=$("worldStock")?.value,percent=Math.max(1,Math.min(80,Number($("worldPercent")?.value)||12)),headline=$("worldHeadline")?.value.trim()||"",sentiment=$("worldSentiment")?.value||"neutral";
 if(result)result.textContent='Sending market command…';
 try{await api('world_hq_push',{command:{kind:'market',scope,ticker,action,percent,headline,sentiment}});if(result)result.textContent=`✅ Queued ${scope==='market'?'whole-market':ticker} ${action.replace(/_/g,' ')}. Lizzy will see the public price/news effect after her Internet syncs.`;setTimeout(load,2500)}catch(e){if(result)result.textContent='❌ '+e.message}
}
async function deliver(id){
 const p=(snapshot?.purchases||[]).find(x=>x.id===id),file=selectedFiles.get(id),result=document.querySelector(`[data-world-result="${CSS.escape(id)}"]`);
 if(!p||!file){if(result)result.textContent='Choose the matching media file first.';return}
 const err=validate(p,file);if(err){if(result)result.textContent='❌ '+err;return}
 const{isM4A,isAudio}=classify(file);
 if(result)result.textContent=`Reading ${file.name} (${formatBytes(file.size)})…`;
 try{
  const normalizedMime=isM4A?'audio/mp4':(file.type||(isAudio?'audio/mpeg':'video/mp4'));
  const media=await dataURL(file,normalizedMime);
  if(result)result.textContent=`Uploading ${file.name}…`;
  await api('world_media_put',{purchaseId:id,media:{data:media,mediaType:isAudio?'audio':'video',mime:normalizedMime,name:file.name,size:file.size}});
  selectedFiles.delete(id);
  fulfilledIds.add(id);saveFulfilled();
  lastDeliveryMsg=`✅ ${p.title} sent to Lizzy. Request removed from HQ.`;
  render();
  setTimeout(()=>{lastDeliveryMsg='';load()},2500);
 }catch(e){if(result)result.textContent='❌ '+e.message}
}

$("worldRefresh")?.addEventListener('click',load);
$("worldApplyStock")?.addEventListener('click',()=>marketCommand('stock',$("worldAction").value));
document.querySelectorAll('[data-world-global]').forEach(b=>b.onclick=()=>marketCommand('market',b.dataset.worldGlobal));
window.MikaelWorldHQ={load};
})();
