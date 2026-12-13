(()=>{
'use strict';
const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const num=v=>Number.isFinite(Number(v))?Number(v):0, fmt=money, arr=k=>Array.isArray(state[k])?state[k]:[];
const prefs=()=>state.studioPrefs||{}, setPref=(k,v)=>{state.studioPrefs={...prefs(),[k]:v};save();applyPrefs()};
const dateLabel=d=>new Date(d+'T12:00:00').toLocaleDateString('pt-PT',{day:'numeric',month:'short',year:'numeric'});
const monthLabel=m=>new Date(m+'-01T12:00:00').toLocaleDateString('pt-PT',{month:'long',year:'numeric'});
const monthShift=(m,n)=>{let [y,k]=m.split('-').map(Number),d=new Date(y,k-1+n,1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')};
const sec=(title,body)=>'<section><h2>'+title+'</h2>'+body+'</section>';
const line=(a,b)=>'<div class="line"><div>'+a+'</div><div>'+b+'</div></div>';
const meter=p=>'<div class="bar"><i style="width:'+Math.min(100,Math.max(0,p))+'%"></i></div>';
const opt=(a,selected)=>a.map(v=>'<option '+(v===selected?'selected':'')+'>'+esc(v)+'</option>').join('');
const pages={pulse:['Panorama anual','◈'],vault:['Arquivo de talões','▤'],plan:['Planeador financeiro','◷'],lists:['Listas de compras','☷'],studio:['Personalização','◉']};
const drawer=document.querySelector('.drawerlinks');
for(const [id,[title,icon]] of Object.entries(pages)){
 const page=document.createElement('div');page.id=id;page.className='page hidden';$('settings').after(page);
 const button=document.createElement('button');button.dataset.page=id;button.innerHTML='<span class="studio-icon">'+icon+'</span><span>'+title+'</span>';drawer.append(button);
}
const toast=document.createElement('div');toast.id='studioToast';toast.hidden=true;toast.setAttribute('role','status');document.body.append(toast);
let timer;function notify(t){toast.textContent=t;toast.hidden=false;clearTimeout(timer);timer=setTimeout(()=>toast.hidden=true,2600)}
function applyPrefs(){
 const p=prefs();document.documentElement.dataset.palette=['forest','ocean','graphite','amber'].includes(p.palette)?p.palette:'forest';
 document.documentElement.classList.toggle('studio-private',!!p.private);document.documentElement.classList.toggle('studio-compact',!!p.compact);
 document.querySelector('meta[name=theme-color]').content=getComputedStyle(document.documentElement).getPropertyValue('--bg').trim()||'#101311';
 const b=$('studioPrivacy');if(b){b.textContent=p.private?'◉':'◌';b.setAttribute('aria-pressed',String(!!p.private));}
}
const eye=document.createElement('button');eye.id='studioPrivacy';eye.className='iconbtn';eye.type='button';eye.title='Ocultar valores no início';eye.setAttribute('aria-label','Ocultar ou mostrar valores do início');document.querySelector('header .brand').after(eye);eye.onclick=()=>setPref('private',!prefs().private);
const currentPage=()=>document.querySelector('.page:not(.hidden)')?.id;
let vaultQuery='',vaultScope='all',year=Number(month().slice(0,4)),planIncome='',planCosts='',planBuffer='',planDays='',listFilter='all';
function stats(m){const b=state.budgets[m]||defaults(),v=sum(state.expenses.filter(x=>x.date?.startsWith(m)).map(x=>x.amount)),f=sum(b.fixed),i=num(b.salary)+num(b.other);return {m,i,f,v,spent:f+v,left:i-f-v}}
function pulse(){
 const months=Array.from({length:12},(_,i)=>stats(year+'-'+String(i+1).padStart(2,'0'))),known=months.filter(x=>state.budgets[x.m]||state.expenses.some(e=>e.date?.startsWith(x.m)));
 const income=sum(known.map(x=>x.i)),spent=sum(known.map(x=>x.spent)),max=Math.max(1,...months.flatMap(x=>[x.i,x.spent]));
 const chart=months.map((x,i)=>'<div class="studio-chart-col"><div class="studio-chart-bars"><i style="height:'+100*x.i/max+'%"></i><i style="height:'+100*x.spent/max+'%"></i></div><small>'+['J','F','M','A','M','J','J','A','S','O','N','D'][i]+'</small></div>').join('');
 const groups=cats.map(c=>[c,sum(state.expenses.filter(x=>x.date?.startsWith(String(year)+'-')&&x.cat===c).map(x=>x.amount))]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]);
 $('pulse').innerHTML=sec('Panorama anual','<div class="studio-year"><button class="secondary" data-studio-year="-1">‹</button><strong>'+year+'</strong><button class="secondary" data-studio-year="1">›</button></div><small>'+known.length+' meses com registos · valores estimados</small><div class="big '+(income-spent<0?'red':'green')+'">'+fmt(income-spent)+'</div><div class="grid"><div><small>Rendimentos</small><h2>'+fmt(income)+'</h2></div><div><small>Compromissos e gastos</small><h2>'+fmt(spent)+'</h2></div></div><div class="studio-chart">'+chart+'</div><small>■ Rendimentos &nbsp; <span class="studio-exp-legend">■</span> Despesas</small>')+sec('Despesas variáveis por categoria',groups.map(([c,n])=>line(esc(c),'<b>'+fmt(n)+'</b>')+meter(n/Math.max(1,sum(groups.map(x=>x[1])))*100)).join('')||'<p class="muted">Sem despesas neste ano.</p>')+sec('Explorar meses',known.slice().reverse().map(x=>'<button class="studio-month secondary" data-studio-month="'+x.m+'"><span>'+esc(monthLabel(x.m))+'</span><b>'+fmt(x.left)+'</b> ›</button>').join('')||'<p class="muted">Sem meses registados.</p>');
}
function validPhoto(x){return typeof x?.receipt?.photo==='string'&&/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(x.receipt.photo)}
function vaultItems(){return state.expenses.filter(x=>validPhoto(x)&& (vaultScope==='all'||x.date.startsWith(month()))&&(!vaultQuery||(x.desc+' '+x.cat+' '+x.date).toLocaleLowerCase('pt-PT').includes(vaultQuery.toLocaleLowerCase('pt-PT')))).sort((a,b)=>b.date.localeCompare(a.date))}
function vaultResults(){const rows=vaultItems();$('studioVaultResults').innerHTML='<small>'+rows.length+' talões · '+fmt(sum(rows.map(x=>x.amount)))+'</small><div class="studio-vault-grid">'+rows.map(x=>'<button class="studio-receipt secondary" data-studio-receipt="'+esc(x.id)+'"><img loading="lazy" decoding="async" alt="Talão" src="'+x.receipt.photo+'"><span>'+esc(x.desc)+'</span><small>'+esc(dateLabel(x.date))+'</small><b>'+fmt(x.amount)+'</b></button>').join('')+'</div>'+(!rows.length?'<p class="muted">Nenhum talão encontrado.</p>':'')}
function vault(){ $('vault').innerHTML=sec('Arquivo de talões','<input id="studioVaultQuery" type="search" placeholder="Pesquisar loja ou data" value="'+esc(vaultQuery)+'"><select id="studioVaultScope"><option value="all" '+(vaultScope==='all'?'selected':'')+'>Todos os meses</option><option value="month" '+(vaultScope==='month'?'selected':'')+'>Mês selecionado</option></select><div id="studioVaultResults"></div>');$('studioVaultQuery').oninput=e=>{vaultQuery=e.target.value;vaultResults()};$('studioVaultScope').onchange=e=>{vaultScope=e.target.value;vaultResults()};vaultResults()}
const dialog=document.createElement('dialog');dialog.id='studioReceiptDialog';dialog.innerHTML='<div class="studio-dialog-head"><button class="secondary" data-studio-close>← Voltar</button><button class="secondary" data-studio-zoom>Ampliar</button></div><h2 id="studioReceiptTitle"></h2><p id="studioReceiptMeta" class="muted"></p><div class="studio-photo-wrap"><img id="studioReceiptImage" alt="Fotografia do talão"></div><button id="studioReceiptSave" class="secondary">Guardar fotografia</button>';document.body.append(dialog);
let chosenReceipt=null;function openReceipt(x){if(!validPhoto(x))return;chosenReceipt=x;$('studioReceiptTitle').textContent=x.desc;$('studioReceiptMeta').textContent=dateLabel(x.date)+' · '+fmt(x.amount);$('studioReceiptImage').src=x.receipt.photo;$('studioReceiptImage').classList.remove('zoomed');dialog.querySelector('[data-studio-zoom]').textContent='Ampliar';if(!dialog.open)dialog.showModal()}
dialog.addEventListener('close',()=>{$('studioReceiptImage').removeAttribute('src');chosenReceipt=null});
$('studioReceiptSave').onclick=()=>{if(!chosenReceipt)return;let a=document.createElement('a');a.href=chosenReceipt.receipt.photo;a.download='talao-'+chosenReceipt.date+'.'+(chosenReceipt.receipt.photo.match(/^data:image\/(\w+)/)?.[1]||'jpeg');a.click()};
function planCalc(){
 let i=num($('studioPlanIncome').value),c=num($('studioPlanCosts').value),b=num($('studioPlanBuffer').value),d=Math.max(1,num($('studioPlanDays').value));planIncome=$('studioPlanIncome').value;planCosts=$('studioPlanCosts').value;planBuffer=$('studioPlanBuffer').value;planDays=$('studioPlanDays').value;
 let left=i-c-b;$('studioPlanResult').innerHTML='<small>Disponível após compromissos e reserva</small><div class="big '+(left<0?'red':'green')+'">'+fmt(left)+'</div>'+line('Limite diário indicativo','<b>'+fmt(Math.max(0,left)/d)+'</b>')+(left<0?'<p class="red">Faltam '+fmt(-left)+' para cobrir o plano.</p>':'')+'<small>Simulação manual, sem movimentos bancários automáticos.</small>';
}
function plan(){
 const s=stats(month()),b=budget(),next=monthShift(month(),1),d=new Date(Number(month().slice(0,4)),Number(month().slice(5)),0).getDate(),days=month()===today().slice(0,7)?Math.max(1,d-Number(today().slice(8))+1):d;
 $('plan').innerHTML=sec('Plano para o resto do mês','<p class="muted">Ajusta os valores para testar cenários. Não altera o orçamento.</p><label>Montante disponível antes dos pagamentos (€)</label><input id="studioPlanIncome" type="number" step=".01" value="'+esc(planIncome||Math.max(0,s.i-s.v).toFixed(2))+'"><label>Pagamentos por liquidar (€)</label><input id="studioPlanCosts" type="number" min="0" step=".01" value="'+esc(planCosts||s.f.toFixed(2))+'"><label>Reserva de poupança (€)</label><input id="studioPlanBuffer" type="number" min="0" step=".01" value="'+esc(planBuffer||num(b.goal).toFixed(2))+'"><label>Dias restantes</label><input id="studioPlanDays" type="number" min="1" max="366" value="'+esc(planDays||days)+'"><div id="studioPlanResult"></div>')+sec('Preparar o mês seguinte','<p class="muted">Copia apenas os valores do orçamento selecionado. Não duplica despesas, talões nem eventos.</p><button data-studio-copy>Preparar '+esc(monthLabel(next))+'</button>')+sec('Desafio de poupança','<label>Meta (€)</label><input id="studioChallenge" type="number" min="0" value="500"><label>Semanas</label><input id="studioWeeks" type="number" min="1" max="260" value="12"><div id="studioChallengeResult"></div>');
 for(const id of ['studioPlanIncome','studioPlanCosts','studioPlanBuffer','studioPlanDays'])$(id).oninput=planCalc;planCalc();
 const calc=()=>{$('studioChallengeResult').innerHTML=line('Por semana','<b>'+fmt(Math.max(0,num($('studioChallenge').value))/Math.max(1,num($('studioWeeks').value)))+'</b>')};$('studioChallenge').oninput=$('studioWeeks').oninput=calc;calc();
}
function lists(){
 const a=arr('studioShopping'),shown=a.filter(x=>listFilter==='all'||(listFilter==='done'?x.done:!x.done));
 $('lists').innerHTML=sec('Lista de compras','<div class="studio-list-summary"><div class="big">'+fmt(sum(a.filter(x=>!x.done).map(x=>x.price*x.qty)))+'</div><small>Estimativa dos itens pendentes · '+a.filter(x=>x.done).length+'/'+a.length+' concluídos</small>'+meter(a.length?100*a.filter(x=>x.done).length/a.length:0)+'</div><form id="studioListForm"><label>Produto</label><input name="name" required maxlength="100" placeholder="Ex.: Leite"><div class="grid"><div><label>Quantidade</label><input name="qty" type="number" min=".01" step=".01" required value="1"></div><div><label>Preço unitário estimado (€)</label><input name="price" type="number" min="0" step=".01" value="0" required></div></div><button>Adicionar à lista</button></form>')+sec('Os teus produtos','<select id="studioListFilter"><option value="all">Todos</option><option value="pending">Pendentes</option><option value="done">Concluídos</option></select>'+shown.map(x=>'<div class="studio-shopping-row"><label><input type="checkbox" data-studio-toggle="'+esc(x.id)+'" '+(x.done?'checked':'')+'><span class="'+(x.done?'studio-done':'')+'">'+esc(x.name)+'<small>'+num(x.qty)+' × '+fmt(x.price)+'</small></span></label><b>'+fmt(x.qty*x.price)+'</b><button class="secondary" data-studio-remove="'+esc(x.id)+'" aria-label="Eliminar produto">×</button></div>').join('')+(!shown.length?'<p class="muted">Ainda não há produtos nesta vista.</p>':'')+'<button class="secondary" data-studio-clear>Limpar concluídos</button><p class="muted">A lista não cria despesas automaticamente.</p>');
 $('studioListFilter').value=listFilter;$('studioListFilter').onchange=e=>{listFilter=e.target.value;lists()};$('studioListForm').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target),name=String(f.get('name')).trim(),qty=num(f.get('qty')),price=num(f.get('price'));if(!name||qty<=0||price<0)return;state.studioShopping=[...arr('studioShopping'),{id:uid(),name,qty,price,done:false}];save();lists();notify('Produto adicionado')};
}
function studio(){
 const p=prefs();$('studio').innerHTML=sec('O teu espaço','<div class="studio-palettes">'+[['forest','Floresta','#b9e8aa'],['ocean','Oceano','#9dd6f1'],['graphite','Grafite','#e4e6ed'],['amber','Âmbar','#f4c989']].map(([id,label,color])=>'<button class="secondary studio-palette" data-studio-palette="'+id+'" aria-pressed="'+String((p.palette||'forest')===id)+'"><i style="background:'+color+'"></i>'+label+'</button>').join('')+'</div><label class="studio-switch"><input type="checkbox" id="studioCompact" '+(p.compact?'checked':'')+'> Layout compacto</label><label class="studio-switch"><input type="checkbox" id="studioHide" '+(p.private?'checked':'')+'> Ocultar valores no início</label>')+sec('Armazenamento local','<div class="big">'+(new Blob([JSON.stringify(state)]).size/1024/1024).toFixed(2)+' MB</div><small>Tamanho aproximado dos dados, incluindo fotografias. O limite do navegador pode variar.</small><button class="secondary" onclick="backup()">Exportar cópia de segurança</button>');
 $('studioCompact').onchange=e=>setPref('compact',e.target.checked);$('studioHide').onchange=e=>setPref('private',e.target.checked)
}
function home(){
 const s=stats(month()),prev=stats(monthShift(month(),-1)),b=budget(),ex=expenses(),days=new Date(Number(month().slice(0,4)),Number(month().slice(5)),0).getDate(),daily=Array(days).fill(0);
 for(const x of ex){const i=Number(x.date.slice(8))-1;if(i>=0&&i<days)daily[i]+=num(x.amount)}
 let total=0,points=daily.map((v,i)=>{total+=v;return [i,total]}),max=Math.max(1,total),poly=points.map(([i,v])=>(8+i*304/Math.max(1,days-1)).toFixed(1)+','+(88-76*v/max).toFixed(1)).join(' ');
 const old=$('studioHome');if(old)old.remove();const block=document.createElement('div');block.id='studioHome';block.innerHTML='<section class="studio-hero-extra"><div class="studio-eyebrow">RITMO DO MÊS</div><div class="studio-trend"><div><small>Gastos variáveis acumulados</small><div class="big">'+fmt(s.v)+'</div></div><span class="studio-pill">'+ex.length+' movimentos</span></div><svg viewBox="0 0 320 100" role="img" aria-label="Evolução acumulada das despesas variáveis"><defs><linearGradient id="studioArea" x2="0" y2="1"><stop stop-color="var(--accent)" stop-opacity=".24"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></linearGradient></defs><path d="M8 88 L'+poly.replaceAll(' ',' L')+' L312 88 Z" fill="url(#studioArea)"/><polyline points="'+poly+'" fill="none" stroke="var(--accent)" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/></svg><div class="studio-chart-caption"><small>Dia 1</small><small>Dia '+days+'</small></div>'+((state.budgets[prev.m]||state.expenses.some(x=>x.date.startsWith(prev.m)))?line('Diferença face ao mês anterior','<b>'+fmt(s.v-prev.v)+'</b>'):'')+'</section><div class="studio-shortcuts">'+[['calendar','▦','Calendário'],['vault','▤','Talões'],['plan','◷','Planeador'],['lists','☷','Compras']].map(([id,ico,label])=>'<button class="secondary" data-studio-page="'+id+'"><span>'+ico+'</span>'+label+'</button>').join('')+'</div>';
 $('home').firstElementChild?.after(block);applyPrefs();
}
function drawPage(p){if(p==='pulse')pulse();if(p==='vault')vault();if(p==='plan')plan();if(p==='lists')lists();if(p==='studio')studio()}
const oldRender=render;render=function(){oldRender();home();drawPage(currentPage())};
const oldShow=show;show=function(p){oldShow(p);drawPage(p);if(p==='home')home()};
window.addEventListener('popstate',()=>drawPage(currentPage()));
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.studioPage)show(d.studioPage);
 if(d.studioYear){year=Math.max(1900,Math.min(2100,year+Number(d.studioYear)));pulse()}
 if(d.studioMonth){$('month').value=d.studioMonth;$('month').dispatchEvent(new Event('change'));show('home')}
 if(d.studioReceipt)openReceipt(state.expenses.find(x=>x.id===d.studioReceipt));
 if('studioClose' in d)dialog.close();
 if('studioZoom' in d){b.textContent=$('studioReceiptImage').classList.toggle('zoomed')?'Reduzir':'Ampliar'}
 if('studioCopy' in d){const next=monthShift(month(),1);if(state.budgets[next]&&!confirm('Já existe um orçamento no mês seguinte. Substituir apenas esse orçamento?'))return;state.budgets[next]=JSON.parse(JSON.stringify(budget()));save();$('month').value=next;$('month').dispatchEvent(new Event('change'));show('budget');notify('Orçamento copiado')}
 if(d.studioRemove){state.studioShopping=arr('studioShopping').filter(x=>x.id!==d.studioRemove);save();lists()}
 if('studioClear' in d&&arr('studioShopping').some(x=>x.done)&&confirm('Remover os produtos concluídos?')){state.studioShopping=arr('studioShopping').filter(x=>!x.done);save();lists()}
 if(d.studioPalette){setPref('palette',d.studioPalette);studio()}
});
document.addEventListener('change',e=>{const id=e.target.dataset.studioToggle;if(id){const x=arr('studioShopping').find(x=>x.id===id);if(x){x.done=e.target.checked;save();lists()}}});
home();applyPrefs();try{const p=sessionStorage.getItem('fintrack-page');if(pages[p])show(p)}catch{}
})();