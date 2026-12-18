import './pocket.css'
import {budget,yen,initial,statement,matches,type Book,type Decision} from './pocket-state'
const root = document.querySelector<HTMLElement>('#root')!
const key = 'debt-demo:jar-v1'
let book = initial()
try {
  const stored = JSON.parse(localStorage.getItem(key) || 'null') as Book|null
  if (stored && Array.isArray(stored.entries) && stored.entries.every(e => Number.isSafeInteger(e.amount) && e.amount>0 && typeof e.name==='string' && e.day>=1 && e.day<=30) && Array.isArray(stored.decisions) && stored.decisions.length<=statement.length && stored.decisions.every(d=>['一致','追加','見送り'].includes(d))) book=stored
} catch {}
function save(){try { localStorage.setItem(key,JSON.stringify(book)) } catch {}}
const esc = (s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!))
let view='残り枠', day=12, question='', timer:number|undefined
const views=['残り枠','CSV照合','ほかの画面']
const sum=()=>book.entries.reduce((a,e)=>a+e.amount,0)
const displayDate='2026年6月12日'
root.innerHTML='<header><div class="brand"><i aria-hidden="true">¥</i> 家計手帖</div><nav aria-label="画面切替"></nav></header><main></main><footer>家計手帖　／　サンプルの家計デモ</footer>'
const main=root.querySelector('main')!
function navigate(v:string){
  clearTimeout(timer);view=v
  root.querySelector('nav')!.innerHTML=views.map(x=>`<button data-view="${x}" aria-current="${x===view?'page':'false'}">${x}</button>`).join('')
  if(v===views[0]) home()
  else if(v===views[1]) csv()
  else other()
}
const bottle=`<svg class="bottle" viewBox="0 0 248 238" role="img" aria-label="残り枠を示す瓶"><defs><clipPath id="glass"><path d="M75 42H173V52Q173 61 186 68Q200 75 200 90V199Q200 214 185 214H63Q48 214 48 199V90Q48 75 62 68Q75 61 75 52Z"/></clipPath></defs>
<ellipse cx="130" cy="220" rx="84" ry="5" fill="#d6cbab"/><path d="M75 42H173V52Q173 61 186 68Q200 75 200 90V199Q200 214 185 214H63Q48 214 48 199V90Q48 75 62 68Q75 61 75 52Z" stroke="currentColor" stroke-width="3" fill="#fffae9"/>
<g clip-path="url(#glass)"><g id="water"><path d="M43 40 Q70 31 106 40 T163 40 T206 40 V223H43Z" fill="currentColor"/><path d="M43 43 Q70 34 106 43 T163 43 T206 43" fill="none" stroke="#fff9da" stroke-width="2"/></g><path d="M59 91V178" stroke="white" stroke-width="5" stroke-linecap="round" opacity=".75"/></g>
<rect x="69" y="27" width="110" height="17" rx="4" fill="#b09a7c" stroke="currentColor" stroke-width="3"/><path d="M76 32h96m-96 5h96" stroke="#5d4737"/><path d="M163 87h26m-15 23h15m-26 22h26m-15 23h15m-26 22h26" stroke="currentColor" stroke-width="2"/></svg>`
function home(){
  main.innerHTML=`<div class="heading"><h1>今月の残り枠</h1><span class="date">${displayDate} 現在</span></div>
  <div class="spread"><section class="balance"><div class="balance-copy"><h2>あと使える金額</h2><strong id="remaining"></strong><p id="status"></p></div>${bottle}<div class="totals"><span>今月の予算 <b>${yen(budget)}</b></span><span>支出合計 <b id="spent"></b></span></div></section>
  <section class="entry"><h2>支出を入れる</h2><p>6月12日の記録</p><form><label>使いみち<select name="name"><option>食料品</option><option>昼食</option><option>日用品</option><option>交通費</option></select></label><label>金額（円）<input required type="number" min="1" max="9999999" step="1" name="amount" value="3500" inputmode="numeric"></label><button class="primary">＋　支出を記録</button></form><div id="notice" role="status"></div></section></div>
  <section class="calendar"><div class="section-head"><h2>支出カレンダー</h2><span>2026年6月</span></div><div class="calendar-body"><div><div class="days"></div><p class="legend">支出額　少 <i></i><i></i><i></i><i></i> 多</p></div><aside id="details"></aside></div></section>`
  refresh()
}
function refresh(){
  const left=budget-sum(),ratio=Math.max(0,left/budget)
  document.querySelector('#remaining')!.textContent=yen(Math.max(0,left))
  document.querySelector('#spent')!.textContent=yen(sum())
  document.querySelector('#status')!.textContent=left<0?`予算を ${yen(-left)} 超過`:`予算の ${Math.round(ratio*100)}% が残っています`
  const water=document.querySelector<SVGGElement>('#water')!
  water.style.transform=`translateY(${(1-ratio)*184}px)`
  water.style.color=ratio<=.2?'var(--accent)':'#428078'
  calendar()
}
function calendar(){
  const amounts=Array.from({length:30},(_,i)=>book.entries.reduce((s,e)=>s+(e.day===i+1?e.amount:0),0))
  main.querySelector('.days')!.innerHTML=['月','火','水','木','金','土','日'].map(d=>`<small>${d}</small>`).join('')+amounts.map((n,i)=>`<button data-day="${i+1}" data-level="${n===0?0:n<1500?1:n<4000?2:3}" aria-pressed="${i+1===day}" aria-label="6月${i+1}日、${yen(n)}">${i+1}</button>`).join('')
  main.querySelector('#details')!.innerHTML=`<h3>6月${day}日</h3><p>選択日の明細</p>`+(book.entries.filter(e=>e.day===day).map(e=>`<p class="line"><span>${esc(e.name)}</span><b>${yen(e.amount)}</b></p>`).join('')||'<p>支出の記録はありません。</p>')
}
function record(d:Decision){
  const row=statement[book.decisions.length]
  if(!row)return
  if(d==='追加')book.entries.push({...row})
  book.decisions.push(d);save();csv()
}
function csv(){
  clearTimeout(timer)
  const i=book.decisions.length,row=statement[i],auto=matches(book)
  main.innerHTML=`<div class="heading"><h1>CSV照合</h1></div><section class="workspace"><h2>明細を振り分ける</h2><p>金額だけを比べる簡易照合です。AIは使いません。</p>
  ${!book.loaded?'<button class="primary" data-load>サンプルCSVを読み込む（4件）</button>':row?`<article class="receipt" data-auto="${auto}"><h3>${row.name}</h3><p class="receipt-meta">6月${row.day}日　／　明細 ${i+1} / 4</p><strong>${yen(row.amount)}</strong><p>${auto?'記録と同額です。「一致」へ移します。':'同額の記録がありません。支出に追加しますか？'}</p></article>${auto?'':'<div class="choices"><button data-decide="見送り">← 追加しない</button><button class="primary" data-decide="追加">追加する →</button></div>'}`:'<h3 role="status">4件の仕分けが終わりました。</h3><button data-view="残り枠">残り枠を見る →</button>'}
  <div class="piles">${['見送り','一致','追加'].map(label=>`<div><b>${label}　${book.decisions.filter(d=>d===label).length}件</b>${book.decisions.flatMap((d,j)=>d===label?[`<p>${statement[j].name}<br>${yen(statement[j].amount)}</p>`]:[]).join('')}</div>`).join('')}</div></section>`
  if(book.loaded&&row&&auto)timer=window.setTimeout(()=>record('一致'),950)
}
const answers:Record<string,string>={'残り枠の見方は？':'瓶の水位は、今月の予算に対する残り枠の割合です。残りが2割以下になると水の色が変わります。','照合の基準は？':'明細1件につき同額の支出1件を照合します。同じ金額なら、店名が違っても一致に入ります。'}
function other(){
 main.innerHTML=`<div class="heading"><h1>ほかの画面</h1></div><div class="extras"><section><h2>完済までの道のり</h2><p>サンプルの返済例 · 利息なし</p><ol><li>6月　残高 30,000円</li><li>7月　15,000円返済</li><li>8月　15,000円返済・完済予定</li></ol></section><section><h2>家計の助言</h2><small>用意した固定の応答</small><p>支出が集中した日をカレンダーで選び、使いみちを見返しましょう。</p></section><section><h2>チャット</h2><small>用意した固定の応答</small><p>質問を選んでください。</p>${Object.keys(answers).map(q=>`<button data-q="${q}">${q}</button>`).join('')}<p role="status">${question?answers[question]:''}</p></section></div>`
}
root.addEventListener('click',event=>{
 const b=(event.target as HTMLElement).closest('button')
 if(!b)return
 if(b.dataset.view)navigate(b.dataset.view)
 else if(b.dataset.day){day=Number(b.dataset.day);calendar();main.querySelector<HTMLElement>(`[data-day="${day}"]`)?.focus()}
 else if(b.hasAttribute('data-load')){book.loaded=true;save();csv()}
 else if(b.dataset.decide){
   const decision=b.dataset.decide as Decision
   const card=main.querySelector<HTMLElement>('.receipt')
   if(!card || card.dataset.exit)return
   card.dataset.exit=decision
   main.querySelectorAll<HTMLButtonElement>('[data-decide]').forEach(button=>button.disabled=true)
   // Commit immediately so switching screens during the animation keeps the decision.
   if(decision==='追加')book.entries.push({...statement[book.decisions.length]})
   book.decisions.push(decision);save()
   timer=window.setTimeout(csv,matchMedia('(prefers-reduced-motion: reduce)').matches?0:190)
 }
 else if(b.dataset.q){question=b.dataset.q;main.querySelector('[role=status]')!.textContent=answers[question]}
})
root.addEventListener('submit',event=>{
 event.preventDefault()
 const form=event.target as HTMLFormElement,data=new FormData(form),amount=Number(data.get('amount'))
 if(!form.reportValidity()||!Number.isSafeInteger(amount)||amount<1)return
 book.entries.push({day:12,name:String(data.get('name')),amount});day=12;save();refresh()
 main.querySelector('#notice')!.textContent=`${yen(amount)} を記録しました。`
})
document.querySelector('#demo-reset')!.addEventListener('click',()=>{
 try{for(const k of Object.keys(localStorage))if(k.startsWith('debt-demo:'))localStorage.removeItem(k)}catch{}
 book=initial();day=12;question='';navigate(views[0])
})
navigate(views[0])
