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
let exampleLevel=false
let kit=new URLSearchParams(location.search).get('kit')==='health'?'health':'base'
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
}

// Один корень и не более двух дочерних позиций у каждого участника.
const root={id:0,children:[null,null]}
let counts=[-1,-1],moving,targets=[],lastDrawing=''
function arrange(left,right,compact=false){
  counts=[left,right]
  let id=0
  counts.forEach((size,side)=>{
    const nodes=Array.from({length:size},()=>({id:++id,children:[null,null]}))
    root.children[side]=nodes[0]||null
    for(let i=1;i<size;i++){
      const parent=nodes[compact?Math.floor((i-1)/2):i-1]
      parent.children[compact?(i-1)%2:side]=nodes[i]
    }
  })
  lastDrawing=''
}
function walk(node,fn){
  if(!node)return
  fn(node)
  node.children.forEach(child=>walk(child,fn))
}
function measure(node){
  if(!node)return 0
  node.height=1+Math.max(...node.children.map(measure))
  node.span=Math.max(1,node.children.reduce((sum,c)=>sum+(c?.span||0),0))
  return node.height
}
function drawMap(levels){
  const key=counts.join('-')+'-'+levels
  if(lastDrawing===key)return
  lastDrawing=key
  const map=get('binary-map')
  map.replaceChildren()
  const half=Math.max(2,...root.children.map(n=>n?.span||0))
  const width=half*2+1
  map.style.minWidth=(width*46)+'px'
  map.style.height=(root.height*58)+'px'
  const ns='http://www.w3.org/2000/svg'
  const svg=document.createElementNS(ns,'svg')
  svg.setAttribute('aria-hidden','true')
  map.append(svg)
  function put(n,x,d,px){
    if(!n)return
    const y=d*58+29
    if(d){
      const line=document.createElementNS(ns,'line')
      for(const [k,v] of Object.entries({x1:px+'%',x2:x+'%',y1:y-58,y2:y}))line.setAttribute(k,v)
      svg.append(line)
    }
    const b=document.createElement(d?'button':'span')
    b.style.left=x+'%'
    b.style.top=y+'px'
    b.textContent=d?n.id:'Вы'
    if(d){
      b.dataset.node=n.id
      b.setAttribute('aria-label','Участник '+n.id+', '+(x<50?'слева':'справа')+', уровень '+d+'. Переместить')
      b.onclick=()=>openMove(n)
    }
    map.append(b)
    if(!d){
      const shared=Math.min(...n.children.map(c=>c?.height||0))
      for(let i=1;i<root.height;i++){
        const label=document.createElement('small')
        label.style.top=(i*58+29)+'px'
        label.textContent=i+(i<=levels?' ✓':'')
        label.className=i<=levels?'credited':i<=shared?'paired':''
        label.setAttribute('aria-label','Уровень '+i+(i<=levels?' учтён':''))
        map.append(label)
      }
      n.children.forEach((c,j)=>put(c,50+(j?1:-1)*((half+1)/2)*100/width,1,50))
    }else{
      let start=x-n.span*50/width
      n.children.forEach(c=>{
        if(c){put(c,start+c.span*50/width,d+1,x);start+=c.span*100/width}
      })
    }
  }
  put(root,50,0)
}
function openMove(node){
  moving=node
  targets=[]
  const select=get('destination')
  select.replaceChildren()
  let origin,weight=0
  walk(node,()=>weight++)
  root.children.forEach((branch,i)=>walk(branch,n=>{if(n===node)origin=i}))
  function slots(parent,side,depth){
    if(parent===node)return
    parent.children.forEach((child,index)=>{
      const group=side??index
      if(child)slots(child,group,depth+1)
      else if(counts[group]+weight<=100||group===origin){
        const label=(group?'Правая':'Левая')+' группа · ур. '+depth+(parent.id?' · под №'+parent.id+(index?' справа':' слева'):' · под вами')
        select.add(new Option(label,String(targets.length)))
        targets.push({parent,index})
      }
    })
  }
  slots(root,null,1)
  get('move-title').textContent='Участник №'+node.id
  get('move-context').textContent=targets.length?'Выберите новое место для всей ветки.':'Нет свободного места вне этой ветки.'
  select.disabled=get('apply-move').disabled=!targets.length
  get('move').showModal()
}
get('cancel-move').onclick=()=>get('move').close()
function placementChanged(){
  counts=root.children.map((branch,i)=>{
    let size=0
    walk(branch,()=>size++)
    get(i?'east':'west').value=size
    return size
  })
  lastDrawing=''
  samples.daily=0
  exampleLevel=false
  get('levels').value=0
  render()
}
get('apply-move').onclick=()=>{
  const {parent,index}=targets[get('destination').selectedIndex]
  walk(root,n=>{
    const i=n.children.indexOf(moving)
    if(i>=0)n.children[i]=null
  })
  parent.children[index]=moving
  get('move').close()
  placementChanged()
  document.querySelector('[data-node="'+moving.id+'"]').focus()
}
get('compact-tree').onclick=()=>{
  arrange(...counts,true)
  placementChanged()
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
  if(left!==counts[0]||right!==counts[1])arrange(left,right)
  measure(root)
  const maxDepth=Math.min(...root.children.map(c=>c?.height||0))
  const levels=amount('levels',errors,maxDepth,true)
  drawMap(levels)
  get('placement').textContent='Уровней с покупками с обеих сторон — '+maxDepth+'. Галочкой отмечены учтённые в примере уровни.'
  get('compact-tree').hidden=Math.max(left,right)<3
  get('depth').max=maxDepth
  get('depth').value=levels
  get('depth').disabled=!maxDepth
  get('depth-value').textContent=levels+' из '+maxDepth
  get('level-count').textContent=get('levels').getAttribute('aria-invalid')==='true'?'?':'· '+levels
  invited.disabled=left+right===0
  get('invited-value').textContent=count+' из '+(left+right)
  get('referral').textContent=rank()>=3?'В примерах вы пригласили всех. Если часть людей пригласили другие партнёры, уменьшите число ползунком. За ваши приглашения считаем 5%.':'Бонус за приглашения доступен с пакета «Платина».'
  drawSide('west',left,pv,left<right)
  drawSide('east',right,pv,right<left)
  get('team-info').textContent=!small?'Для бонуса нужны покупки в обеих группах.':
    (left===right?'Группы равны. Берём одну из них.':'Меньше баллов '+(left<right?'слева.':'справа.'))+' Считаем '+percent+'% от '+fmt(small*pv)+' PV.'
  const levelInfo=exampleLevel
    ? 'В примере '+(levels===1?'закрыт 1 уровень.':levels<5?'закрыты '+levels+' уровня.':'закрыто '+levels+' уровней.')
    : levels?'Закрыто уровней — '+levels+'.':'Бонус за уровни не включён.'
  get('level-note').textContent=exampleLevel
    ? 'Предположим, на каждом уровне по одному покупателю слева и справа. За каждую такую пару компания засчитала один уровень. В своём расчёте укажите только подтверждённые уровни.'
    : 'На схеме учитываются только показанные покупки. Укажите число подтверждённых уровней. После перестановки отметьте их заново.'
  return {values:teamVolumes({left,right,invited:count,levels},rank()),
    summary:'Слева — '+left+', справа — '+right+'. По вашему приглашению — '+count+' из '+(left+right)+'. '+levelInfo}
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
function platinumChoice(){
  if(rank()!==3)return ''
  if(kit==='health')return 'Набор «Здоровье» с маслом криля за 35 000 ₽.'
  const gift=get('gift')
  return 'Стартовый набор за 28 900 ₽'+(gift.value?' — '+gift.selectedOptions[0].textContent:'')+'.'
}
function render(){
  const upper=rank()>=3
  const {pv,percent}=packages[rank()]
  get('platinum').hidden=rank()!==3
  get('base-pack').hidden=kit!=='base'
  get('health-pack').hidden=kit!=='health'
  all('[data-kit-price]').forEach(b=>pressed(b,b.dataset.kitPrice===kit))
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
  get('period-title').textContent=daily()?(simple&&exampleLevel?'Пример бонусов за день':'Бонусы за день'):'Бонусы за покупки за месяц'
  get('mode-help').textContent=simple
    ? daily()?'В примере каждый покупатель выбрал пакет на '+fmt(pv)+' баллов (PV). Для разных объёмов выберите «Для партнёра».'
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
  get('without-levels').hidden=true
  get('scenario').textContent=errors.length?'':simple?summary:
    edited[mode]&&visited[mode]?'Расчёт по вашим данным в режиме партнёра.':''
  get('discuss').disabled=!!errors.length
  const bars=all('.breakdown i')
  document.querySelector('.breakdown').hidden=!!errors.length
  if(errors.length){get('quick-total').textContent=get('total').textContent='—';return}
  const {total,lines,notes,limits}=calculateRewards(mode,rank(),values)
  const levelBonus=lines.find(line=>line.kind==='levels')
  if(levelBonus?.cents){
    get('without-levels').hidden=false
    get('without-levels').textContent='Без бонуса за уровни — '+cash(total-levelBonus.cents)+'.'
  }
  const shown=lines.filter(l=>!simple||l.cents||l.label.startsWith('За команду')||l.label.startsWith('За свои')||l.label.startsWith('За повторные'))
  const explain=text=>{const p=document.createElement('p');p.textContent=text;get('math').append(p)}
  if(simple&&daily()&&exampleLevel)explain('В этом примере на каждом уровне по одному новому покупателю слева и справа. При другом расположении людей число закрытых уровней может отличаться.')
  if(simple&&daily()&&values.pairs)explain('За один закрытый уровень по вашему пакету — '+packages[rank()].level+' у. е. Если уровень не засчитали, укажите 0 в поле «Закрыто за день».')
  if(simple)explain(daily()?'Умножаем число покупателей в каждой группе на '+fmt(pv)+' PV. Предполагаем, что в этом месяце за уровни ещё ничего не начислили. Купоны не учитываем.':'В примере считаем только свои покупки и подходящие повторные покупки по ставке 4%.')
  notes.forEach(explain)
  bars.forEach((bar,i)=>bar.style.width=(total&&shown[i]?shown[i].cents*100/total:0)+'%')
  shown.forEach(({label,cents,formula,detail})=>{
    const dt=document.createElement('dt'),dd=document.createElement('dd')
    dt.textContent=label
    if(detail){
      const reason=document.createElement('small')
      reason.textContent=detail
      dt.append(reason)
    }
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
    platinumChoice(),simple&&daily()?'Все выбрали такой же пакет.':'',summary,...shown.map(l=>l.label+' — '+cash(l.cents)),...limits,
    'Подходят ли мне эти бонусы?'].filter(Boolean).join('\n')
}
all('[data-mode]').forEach(b=>b.onclick=()=>{mode=b.dataset.mode;render()})
all('[data-view]').forEach(b=>b.onclick=()=>{simple=b.dataset.view==='simple';render()})
get('tier').onchange=render
get('gift').onchange=render
all('[data-kit-price]').forEach(b=>b.onclick=()=>{kit=b.dataset.kitPrice;render()})
get('transfer').onclick=()=>{visited[mode]=true;edited[mode]=false;render()}
inputs.forEach(field=>get(field.dataset.field).oninput=()=>{edited[mode]=true;render()})
all('#simple input').forEach(el=>el.oninput=()=>{
  // Не переносим закрытый уровень из демонстрации на другую структуру команды.
  if(el.id==='depth'){get('levels').value=el.value;exampleLevel=false}
  if(el.id==='levels')exampleLevel=false
  if(el.id==='west'||el.id==='east'){exampleLevel=false;get('levels').value=0}
  samples[mode]=0
  render()
})
all('[data-step]').forEach(b=>b.onclick=()=>{
  const input=get(b.getAttribute('aria-controls'))
  input.value=Math.max(0,Math.min(100,(Number(input.value)||0)+Number(b.dataset.step)))
  input.oninput()
})
function clearExampleLevel(){
  if(exampleLevel)get('levels').value=0
  exampleLevel=false
}
function sample(n){
  samples[mode]=n
  if(daily()){
    const team=dayExamples[n]
    arrange(team.left,team.right)
    get('west').value=team.left
    get('east').value=team.right
    get('invited').max=team.left+team.right
    get('invited').value=team.invited
    exampleLevel=team.levels>0
    get('levels').value=team.levels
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
    if(daily())clearExampleLevel()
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
  if(daily()){
    // Обе кнопки примера загружают одну и ту же команду в оба режима.
    edited.daily=false
    visited.daily=true
    sample(2)
    return
  }
  edited.monthly=true
  render()
  populate({personal:120,first:200,second:120,third:500,fourth:500})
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
sample(2)
