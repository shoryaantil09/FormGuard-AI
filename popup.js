const $=id=>document.getElementById(id);let current=null, plan=[];
$('settings').onclick=()=>chrome.runtime.openOptionsPage();
function inspectPage(){
 const visible=e=>!!(e.getClientRects().length)&&getComputedStyle(e).visibility!=='hidden';
 const all=Array.from(document.querySelectorAll('input,select,textarea'));
 const fields=all.filter(e=>visible(e)&&!['hidden','button','submit','reset','image'].includes(e.type)&&!e.disabled).slice(0,100).map(e=>{const label=(()=>{const clean=v=>(v||'').replace(/\s+/g,' ').trim().replace(/(?:\s*[*＊]\s*|\s+\(required\)\s*)+$/i,'').trim();const referenced=clean((e.getAttribute('aria-labelledby')||'').split(/\s+/).filter(Boolean).map(id=>{const node=document.getElementById(id);return node?(node.innerText||node.textContent||''):'';}).join(' '));const question=location.hostname==='docs.google.com'&&location.pathname.startsWith('/forms/')?e.closest('[role="listitem"]')?.querySelector('[role="heading"]'):null;const choices=[clean(Array.from(e.labels||[]).map(l=>l.innerText||l.textContent).join(' ')),referenced,clean(e.getAttribute('aria-label')),clean(question?.innerText||question?.textContent),clean(e.placeholder),clean(e.name),clean(e.id),e.type];return (choices.find(v=>v&&!/^(your answer|short answer|long answer|answer|text)$/i.test(v))||e.type).slice(0,100);})();return {index:all.indexOf(e),label,type:e.type,autocomplete:e.autocomplete||'',readOnly:!!e.readOnly};});
 const pattern=/\b(processing fee|registration fee|pay now|refundable fee|advance payment|act now|limited time|guaranteed|urgent|last chance|immediately)\b/gi;
 const signals=(document.body?.innerText||'').slice(0,100000).match(pattern)||[];
 return {host:location.hostname,protocol:location.protocol,origin:location.origin,path:location.pathname,fields,signals:[...new Set(signals)].join(' '),formCrossOrigin:Array.from(document.forms).some(f=>{try{return new URL(f.action||location.href).origin!==location.origin}catch{return true}})};
}
async function scan(){current=null;plan=[];$('results').hidden=true;$('preview').hidden=true;$('answer').textContent='';$('status').textContent='Scanning…';try{const [tab]=await chrome.tabs.query({active:true,currentWindow:true});const [res]=await chrome.scripting.executeScript({target:{tabId:tab.id},func:inspectPage});const data=res.result;const risk=assess(data);current={tab:tab.id,data,risk};$('level').textContent=risk.level;$('score').textContent=risk.score+'/100';$('score').style.color=risk.score>=50?'#ff9292':risk.score>=20?'#f4c778':'#77e6bd';$('bar').style.width=risk.score+'%';$('bar').style.background=$('score').style.color;$('count').textContent=data.fields.length+' visible fields';$('risks').replaceChildren();for(const msg of risk.risks.length?risk.risks.map(r=>r.message):['No configured risk patterns matched.']){const li=document.createElement('li');li.textContent=msg;$('risks').append(li)}$('fields').replaceChildren();for(const f of data.fields){const d=document.createElement('div');d.className='field';d.textContent=f.label+' · '+f.type;$('fields').append(d)}$('results').hidden=false;$('status').textContent=data.fields.length?'Scan complete.':'No visible form fields found.';}catch(e){$('status').textContent='Cannot scan this page. Open a normal website or localhost demo. '+e.message;}}
$('scan').onclick=scan;
$('fill').onclick=async()=>{if(!current)return;if(current.risk.score>=20){$('status').textContent='Autofill disabled when risk signals require review.';return;}const {profile={}}=await chrome.storage.local.get('profile');plan=current.data.fields.filter(f=>!f.readOnly&&['text','email','tel','search'].includes(f.type)).map(f=>({...f,key:classify(f)})).filter(f=>f.key&&profile[f.key]).map(f=>({...f,value:profile[f.key]}));$('previewText').textContent=plan.length?'Fill only these blank fields: '+plan.map(f=>f.label).join(', '):'No matching saved profile fields. Check settings and the detected field names.';$('apply').disabled=!plan.length;$('preview').hidden=false;};
$('apply').onclick=async()=>{if(!current||!plan.length)return;try{const [fresh]=await chrome.scripting.executeScript({target:{tabId:current.tab},func:inspectPage});if(fresh.result.origin!==current.data.origin||fresh.result.path!==current.data.path||assess(fresh.result).score>=20){$('status').textContent='Page changed or now needs review. Rescan before filling.';return;}const [r]=await chrome.scripting.executeScript({target:{tabId:current.tab},args:[plan,current.data.origin,current.data.host,current.data.path],func:(items,origin,host,path)=>{if(location.origin!==origin||location.hostname!==host||location.pathname!==path)return 0;const all=[...document.querySelectorAll('input,select,textarea')];let n=0;for(const i of items){const e=all[i.index];if(!e||e.value||e.disabled||e.readOnly||e.type!==i.type||!e.getClientRects().length||getComputedStyle(e).visibility==='hidden')continue;const label=(()=>{const clean=v=>(v||'').replace(/\s+/g,' ').trim().replace(/(?:\s*[*＊]\s*|\s+\(required\)\s*)+$/i,'').trim();const referenced=clean((e.getAttribute('aria-labelledby')||'').split(/\s+/).filter(Boolean).map(id=>{const node=document.getElementById(id);return node?(node.innerText||node.textContent||''):'';}).join(' '));const question=location.hostname==='docs.google.com'&&location.pathname.startsWith('/forms/')?e.closest('[role="listitem"]')?.querySelector('[role="heading"]'):null;const choices=[clean(Array.from(e.labels||[]).map(l=>l.innerText||l.textContent).join(' ')),referenced,clean(e.getAttribute('aria-label')),clean(question?.innerText||question?.textContent),clean(e.placeholder),clean(e.name),clean(e.id),e.type];return (choices.find(v=>v&&!/^(your answer|short answer|long answer|answer|text)$/i.test(v))||e.type).slice(0,100);})();if(label!==i.label)continue;const setter=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')?.set;if(!setter)continue;e.focus();setter.call(e,i.value);e.dispatchEvent(new Event('input',{bubbles:true,composed:true}));e.dispatchEvent(new Event('change',{bubbles:true}));e.blur();if(e.value===i.value)n++;}return n;}});$('status').textContent='Filled '+r.result+' fields. Review before submitting.';$('preview').hidden=true;plan=[];}catch(e){$('status').textContent=e.message;}};
function rankedModels(models){
 return models.filter(x=>/^models\/gemini-\d+(?:[.-]\d+)?-flash(?:-lite)?$/i.test(x.name)&&x.supportedGenerationMethods?.includes('generateContent')).sort((a,b)=>{
 const ver=x=>{const m=x.name.match(/gemini-(\d+)(?:[.-](\d+))?/i);return Number(m[1])*1000+Number(m[2]||0);};
 return ver(b)-ver(a)||Number(a.name.includes('-lite'))-Number(b.name.includes('-lite'));
 }).map(x=>x.name.replace(/^models\//,''));
}
$('ai').onclick=async()=>{
 if(!current)return;
 const {apiKey,model}=await chrome.storage.local.get(['apiKey','model']);
 if(!apiKey){$('answer').textContent='Add a Gemini API key in settings first.';return;}
 const button=$('ai');button.disabled=true;$('answer').textContent='Asking Gemini…';
 try{
 const manual=model?.trim().replace(/^models\//,'');
 if(manual&&!/^[a-zA-Z0-9._-]+$/.test(manual))throw Error('Invalid model name.');
 const categories=current.data.fields.map(f=>classify(f)||(/password|otp|pin|cvv|secret/i.test(f.label)?'sensitive credential':/bank|account|aadhaar|passport/i.test(f.label)?'sensitive identity or finance':'other field'));
 const payload={categories,risk:current.risk.risks.map(r=>r.message)};
 const body=JSON.stringify({contents:[{parts:[{text:'Explain these generic form categories and security signals in '+$('lang').value+'. Use plain text only, no Markdown. Maximum 110 words. Use three short sections: Overview, Risk signals, and What to do. Explain only the supplied categories and signals; do not infer missing details. Do not certify the site safe. Data: '+JSON.stringify(payload)}]}]});
 let candidates=manual?[manual]:[];
 try{
  const response=await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=100',{headers:{'x-goog-api-key':apiKey},signal:AbortSignal.timeout(12000)});
  if(!response.ok)throw Error('Model discovery failed: '+response.status);
  const {models=[]}=await response.json();candidates=[...new Set([...candidates,...rankedModels(models)])];
 }catch(e){if(!candidates.length)throw e;}
 if(!candidates.length)throw Error('No compatible Flash model found. Enter a model ID in settings.');
 let last='No available model.';
 const selected=candidates.slice(0,4);
 for(let i=0;i<selected.length;i++){
  const m=selected[i];
  $('answer').textContent='Asking '+m+(i?' (fallback)…':'…');
  let resp;try{resp=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+m+':generateContent',{method:'POST',headers:{'x-goog-api-key':apiKey,'Content-Type':'application/json'},body,signal:AbortSignal.timeout(20000)});}catch(e){last='Request failed for '+m;continue;}
  const result=await resp.json().catch(()=>({}));
  if(resp.ok){const answer=result.candidates?.[0]?.content?.parts?.filter(p=>!p.thought).map(p=>p.text||'').join('\n');if(answer){$('answer').textContent=answer.replace(/^#{1,6}\s+/gm,'').replace(/\*\*([^*]+)\*\*/g,'$1').replace(/^\s*[-*]\s+/gm,'• ').replace(/^\s*---\s*$/gm,'').trim()+'\n\nModel: '+m;return;}last='Model returned no text.';continue;}
  last=result.error?.message||'API error '+resp.status;
  const unavailable=resp.status===404||([400,403].includes(resp.status)&&/model.*(not available|no longer|not found|not supported|not accessible|access)/i.test(last));
  const overloaded=[500,502,503,504].includes(resp.status);
  if(!unavailable&&!overloaded&&resp.status!==429)throw Error(last);
  if(overloaded&&i+1<selected.length)await new Promise(resolve=>setTimeout(resolve,1000*2**i));
 }
 throw Error(last);
 }catch(e){$('answer').textContent='Gemini unavailable: '+e.message+'\n\nLocal analysis (not generated by AI): '+current.risk.level+'. '+(current.risk.risks.map(r=>r.message).join(' ')||'No configured risk signals matched. This does not guarantee safety.')+' Verify the organisation independently before sharing information.';}finally{button.disabled=false;}
};
