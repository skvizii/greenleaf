'use strict'
const get = id => document.getElementById(id)
const burger = document.querySelector('.burger')
function menu(open) {
  get('menu').classList.toggle('open',open)
  burger.setAttribute('aria-expanded',String(open))
}
burger.onclick = () => menu(!get('menu').classList.contains('open'))
document.addEventListener('click',event=>{if(!burger.contains(event.target)) menu(false)})
document.addEventListener('keydown',event=>{
  if(event.key==='Escape' && get('menu').classList.contains('open')){menu(false);burger.focus()}
})
const video = get('lesson')
function adaptText(){
  document.body.classList.toggle('large',parseFloat(getComputedStyle(document.documentElement).fontSize)>21)
}
adaptText()
new ResizeObserver(adaptText).observe(document.documentElement)
const watch=get('watch')
video.controls=false
watch.hidden=false
video.onerror = () => {get('video-error').hidden = false;watch.hidden=true}
function playLesson(time){
  get('chapters').open = false
  get('video-error').hidden = true
  video.controls = true
  watch.hidden = true
  if(time!==undefined)video.currentTime=time
  video.play().catch(e=>{if(e.name!=='AbortError') get('video-error').hidden=false})
  video.focus({preventScroll:true})
  if(time!==undefined)video.scrollIntoView({block:'center'})
}
watch.onclick=()=>playLesson()
for(const button of document.querySelectorAll('[data-time]')){
  button.onclick = () => playLesson(Number(button.dataset.time))
}
document.addEventListener('click',e=>{if(!get('chapters').contains(e.target))get('chapters').open=false})
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && get('chapters').open){
    get('chapters').open=false
    get('chapters').querySelector('summary').focus()
  }
})

const fmt=n=>n.toLocaleString('ru-RU',{maximumFractionDigits:4})
const cash=cents=>(cents/100).toLocaleString('ru-RU',{minimumFractionDigits:cents%100?2:0})+' ₽'
const all=selector=>[...document.querySelectorAll(selector)]
const inputs=all('[data-field]')
const samples={daily:2,monthly:2}
const visited={daily:true,monthly:false}
const edited={daily:false,monthly:false}
const pressed=(button,on)=>button.setAttribute('aria-pressed',String(on))
let mode='daily',simple=true,draft=''
const daily=()=>mode==='daily'
const rank=()=>Number(get('tier').value)
const people=n=>n+(n%10===1&&n%100!==11?' человек':n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?' человека':' человек')
function amount(id,errors,max=99999999,integer=false){
  const el=get(id)
  const n=readAmount(el.value,integer?'pairs':id)
  const bad=!Number.isFinite(n)||n>max||el.validity.badInput
  el.setAttribute('aria-invalid',String(bad))
  if(bad){
    errors.push(el.labels[0].textContent.trim().replace(/\s*(PV|шт\.|у\. е\.)$/,'')+' — '+(integer||id==='pairs'?'целое число':'число с точностью до сотых')+' от 0 до '+fmt(id==='used'?13200:max)+'.')
    return 0
  }
  return n
}
function drawSide(id,count,pv,smaller){
  get(id+'-box').classList.toggle('smaller',smaller)
  get(id+'-pv').textContent=fmt(count*pv)+' PV'
  const box=get(id+'-people')
  if(box.dataset.count===String(count))return
  box.dataset.count=count
  box.replaceChildren()
  for(let i=0;i<Math.min(count,5);i++){
    const person=document.createElement('i')
    box.append(person)
  }
  if(count>5)box.append('+'+(count-5))
}
function simpleData(errors){
  const {pv,percent}=packages[rank()]
  if(!daily()){
    const n=Number(get('buyers').value)
    const average=amount('average',errors,99999)
    const personal=amount('self',errors)
    const active=get('active').checked && personal>=15
    get('active').disabled=personal<15
    get('buyers-value').textContent=people(n)
    get('eligibility').textContent=personal<15
      ? 'При личных покупках меньше 15 PV в примере считаем только возврат за свои покупки.'
      : 'В видео для статуса VIP указано 15 PV за месяц. Для других рангов порог может быть выше. Если сомневаетесь, снимите галочку.'
    return {values:{personal,first:active?Math.round(n*average*100)/100:0},
      summary:people(n)+' × '+fmt(average)+' PV. Ваши покупки — '+fmt(personal)+' PV. '+(active?'Учтены повторные покупки на уровнях с 1-го по 5-й.':'Бонус за покупки команды исключён.')}
  }
  const left=amount('west',errors,100,true),right=amount('east',errors,100,true)
  const small=Math.min(left,right)
  const invited=get('invited')
  if(!errors.length)invited.max=String(left+right)
  const count=Number(invited.value)
  const levels=amount('levels',errors,small,true)
  get('level-count').textContent=get('levels').getAttribute('aria-invalid')==='true'?'?':'· '+levels
  invited.disabled=left+right===0
  get('invited-value').textContent=count+' из '+(left+right)
  get('referral').textContent=rank()>=3?'Эти люди уже входят в группы. За их наборы отдельно считаем 5%.':'Бонус за приглашения доступен с пакета «Платина».'
  drawSide('west',left,pv,left<right)
  drawSide('east',right,pv,right<left)
  get('team-info').textContent=!small?'Для бонуса нужны покупки в обеих группах.':
    (left===right?'Группы равны. Берём одну из них.':'Меньше баллов '+(left<right?'слева.':'справа.'))+' Считаем '+percent+'% от '+fmt(small*pv)+' PV.'
  return {values:{left:left*pv,right:right*pv,direct:count*pv,pairs:levels},
    summary:'Слева — '+left+', справа — '+right+'. По вашему приглашению — '+count+' из '+(left+right)+'. '+(levels?'Закрыто уровней — '+levels+'.':'Бонус за уровни не включён.')}
}
function expertData(errors){
  const values={},parts=[]
  for(const field of inputs.filter(f=>!f.hidden)){
    const id=field.dataset.field
    values[id]=amount(id,errors)
    if(values[id])parts.push(field.firstElementChild.textContent+' — '+fmt(values[id])+' '+field.querySelector('.amount span').textContent)
  }
  return {values,summary:parts.join('. ')}
}
function populate(values){
  for(const field of inputs.filter(f=>!f.hidden)){
    const id=field.dataset.field
    get(id).value=values[id]||''
  }
}
function render(){
  const upper=rank()>=3
  const {pv,percent}=packages[rank()]
  all('[data-mode]').forEach(b=>pressed(b,b.dataset.mode===mode))
  all('[data-view]').forEach(b=>pressed(b,(b.dataset.view==='simple')===simple))
  all('[data-sample]').forEach(b=>pressed(b,Number(b.dataset.sample)===samples[mode]))
  get('examples').hidden=get('simple').hidden=!simple
  get('expert').hidden=get('example').hidden=simple
  get('transfer').hidden=!edited[mode]||!visited[mode]
  get('day-help').hidden=get('day').hidden=!daily()
  get('month-help').hidden=get('month').hidden=daily()
  get('question').textContent=daily()?'Сколько человек купили набор за день?':'Сколько человек купили снова за месяц?'
  get('hint').textContent=daily()?'Что такое баллы и группы?':'Что такое баллы и уровни?'
  get('period-title').textContent=daily()?'Бонусы за день':'Бонусы за покупки за месяц'
  get('mode-help').textContent=simple
    ? daily()?'В этом примере все выбрали такой же пакет, как вы. За каждый набор — '+fmt(pv)+' баллов (PV). Для разных пакетов выберите «Для партнёра».'
      :'Считаем свои покупки и повторные покупки команды на первых пяти уровнях. Для остальных бонусов выберите «Для партнёра».'
    : daily()?'Укажите баллы новых наборов за день. Командный бонус — '+percent+'% от меньшей группы. '+(upper?'В личных приглашениях укажите баллы за наборы тех, кого пригласили сами.':'Бонус за приглашения доступен с «Платины».')
      :'Введите только баллы, которые компания засчитала за месяц с учётом вашей активности. Распределите повторные покупки по уровням.'
  inputs.forEach((f,i)=>f.hidden=(daily()?i>=6:i<6)||(!upper&&['direct','third','fourth'].includes(f.dataset.field)))
  const errors=[]
  let data
  if(simple)visited[mode]=true
  if(simple||(!edited[mode]&&visited[mode])){
    data=simpleData(errors)
    if(!simple){
      populate(errors.length?{}:data.values)
      errors.length=0
    }
  }
  if(!simple)data=expertData(errors)
  const {values,summary}=data
  get('errors').textContent=errors.join(' ')
  if(simple&&daily()&&get('levels').getAttribute('aria-invalid')==='true')get('level-tip').open=true
  get('items').replaceChildren()
  get('math').replaceChildren()
  get('limits').textContent=''
  get('scenario').textContent=simple&&!errors.length?summary:''
  get('discuss').disabled=!!errors.length
  const bars=all('.breakdown i')
  document.querySelector('.breakdown').hidden=!!errors.length
  if(errors.length){get('quick-total').textContent=get('total').textContent='—';return}
  const {total,lines,notes,limits}=calculateRewards(mode,rank(),values)
  const shown=lines.filter(l=>!simple||l.cents||l.label.startsWith('За команду')||l.label.startsWith('За свои')||l.label.startsWith('За повторные'))
  const explain=text=>{const p=document.createElement('p');p.textContent=text;get('math').append(p)}
  if(simple)explain(daily()?'Умножаем число покупателей в каждой группе на '+fmt(pv)+' PV. Предполагаем, что в этом месяце за уровни ещё ничего не начислили. Купоны не учитываем.':'В примере считаем только свои покупки и подходящие повторные покупки по ставке 4%.')
  notes.forEach(explain)
  bars.forEach((bar,i)=>bar.style.width=(total&&shown[i]?shown[i].cents*100/total:0)+'%')
  shown.forEach(({label,cents,formula})=>{
    const dt=document.createElement('dt'),dd=document.createElement('dd')
    dt.textContent=label
    dd.textContent=cash(cents)
    get('items').append(dt,dd)
    explain(label+' — '+formula+' = '+cash(cents))
  })
  get('limits').textContent=limits.join(' ')
  const out=get('total')
  get('quick-total').textContent=cash(total)
  if(out.textContent!==cash(total)){
    out.textContent=cash(total)
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&out.animate)
      out.animate([{opacity:.78,transform:'translateY(2px)'},{opacity:1,transform:'none'}],{duration:180})
  }
  draft=['Виталий, здравствуйте! Помогите проверить мой расчёт Greenleaf.',
    'Мой пакет — '+get('tier').selectedOptions[0].textContent+'.',get('period-title').textContent+' — '+cash(total)+'.',
    simple&&daily()?'Все выбрали такой же пакет.':'',summary,...shown.map(l=>l.label+' — '+cash(l.cents)),...limits,
    'Подходят ли мне эти бонусы?'].filter(Boolean).join('\n')
}
all('[data-mode]').forEach(b=>b.onclick=()=>{mode=b.dataset.mode;render()})
all('[data-view]').forEach(b=>b.onclick=()=>{simple=b.dataset.view==='simple';render()})
get('tier').onchange=render
get('transfer').onclick=()=>{visited[mode]=true;edited[mode]=false;render()}
inputs.forEach(field=>get(field.dataset.field).oninput=()=>{edited[mode]=true;render()})
all('#simple input').forEach(el=>el.oninput=()=>{samples[mode]=0;render()})
all('[data-step]').forEach(b=>b.onclick=()=>{
  const input=get(b.getAttribute('aria-controls'))
  input.value=Math.max(0,Math.min(100,(Number(input.value)||0)+Number(b.dataset.step)))
  input.oninput()
})
function sample(n){
  samples[mode]=n
  if(daily()){
    get('west').value=get('east').value=n/2
    get('invited').max=n
    get('invited').value=Math.min(n,2)
    get('levels').value=0
  }else{
    get('buyers').value=n
    get('average').value=get('self').value=n?30:0
    get('active').checked=!!n
  }
  render()
}
all('[data-sample]').forEach(b=>b.onclick=()=>{
  const n=Number(b.dataset.sample)
  if(n)sample(n)
  else{
    samples[mode]=0
    render()
    get(daily()?'west':'buyers').focus()
  }
})
get('reset').onclick=()=>{
  if(simple)return sample(0)
  edited[mode]=true
  populate({})
  render()
}
get('example').onclick=()=>{
  get('tier').value='3'
  edited[mode]=true
  render()
  populate(daily()?{left:275,right:275,pairs:1}:{personal:120,first:200,second:120,third:500,fourth:500})
  render()
}
const message=get('message')
function links(){
  const text=encodeURIComponent(message.value)
  get('telegram').href='https://t.me/fifa1978?text='+text
  get('whatsapp').href='https://wa.me/79671080068?text='+text
  get('copy-result').textContent=''
}
message.oninput=links
get('discuss').onclick=()=>{
  message.value=draft
  links()
  get('draft').showModal()
}
get('close-draft').onclick=()=>get('draft').close()
get('copy').onclick=async()=>{
  try{
    await navigator.clipboard.writeText(message.value)
    get('copy-result').textContent='Текст скопирован.'
  }catch{
    message.select()
    get('copy-result').textContent='Текст выделен. Выберите «Копировать».'
  }
}
render()
