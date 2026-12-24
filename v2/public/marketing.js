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

function adaptText(){
  document.body.classList.toggle('large',parseFloat(getComputedStyle(document.documentElement).fontSize)>21)
}
adaptText()
new ResizeObserver(adaptText).observe(document.documentElement)
const fmt=n=>n.toLocaleString('ru-RU',{maximumFractionDigits:4})
const cash=cents=>(cents/100).toLocaleString('ru-RU',{minimumFractionDigits:cents%100?2:0})+' ₽'
const all=selector=>[...document.querySelectorAll(selector)]
const inputs=all('[data-field]')
let selected=2,growth=0,simple=true,edited=false,draft=''
const buyerRank=()=>Number(get('buyer-tier').value)
const pressed=(button,on)=>button.setAttribute('aria-pressed',String(on))
const rank=()=>Number(get('tier').value)
const people=n=>n+(n%10===1&&n%100!==11?' человек':n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?' человека':' человек')
function amount(id,errors,max=99999999,integer=false){
  const el=get(id)
  const n=readAmount(el.value,integer?'pairs':id)
  const bad=!Number.isFinite(n)||n>max||el.validity.badInput
  el.setAttribute('aria-invalid',String(bad))
  if(bad){
    errors.push(el.labels[0].textContent.trim().replace(/\s*(PV|шт\.|\$)$/,'')+' — '+(integer||id==='pairs'?'целое число':'число с точностью до сотых')+' от 0 до '+fmt(max)+'.')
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
function arrange(left,right){
  counts=[left,right]
  let id=0
  counts.forEach((size,side)=>{
    const nodes=Array.from({length:size},()=>({id:++id,children:[null,null]}))
    root.children[side]=nodes[0]||null
    for(let i=1;i<size;i++){
      const parent=nodes[Math.floor((i-1)/2)]
      parent.children[(i-1)%2]=nodes[i]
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
  selected=0
  growth=0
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
  arrange(...counts)
  placementChanged()
}
function simpleData(errors){
  const {pv}=packages[buyerRank()]
  const left=amount('west',errors,100,true),right=amount('east',errors,100,true)
  const invited=get('invited')
  if(!errors.length)invited.max=String(left+right)
  const count=Number(invited.value)
  if(left!==counts[0]||right!==counts[1])arrange(left,right)
  measure(root)
  const levels=Math.min(...root.children.map(c=>c?.height||0))
  drawMap(levels)
  const paired=Math.min(left,right)
  const spare=Math.abs(left-right)*pv
  get('placement').textContent='Закрыто уровней — '+levels+'. На каждом из них есть участники в обеих ветках.'
  get('compact-tree').hidden=Math.max(left,right)<3
  get('invited-value').textContent=count+' из '+(left+right)
  invited.disabled=left+right===0
  get('referral').textContent=count===left+right?'Укажите, сколько участников вы пригласили лично.':count?'Остальных участников пригласила команда.':'Всех участников пригласила команда.'
  drawSide('west',left,pv,left<right)
  drawSide('east',right,pv,right<left)
  get('team-info').textContent='Пар для командного бонуса — '+paired+'. '+(spare?'Без пары '+fmt(spare)+' PV '+(left>right?'слева.':'справа.'):'')
  get('grow').textContent=growth===3?'Начать заново с двух человек':growth?'Добавить ещё '+people(2**(growth+1)):'Каждый приглашает двоих'
  get('growth-help').textContent=growth?'Шаг '+growth+' из 3. '+(growth===1?'Вы пригласили двоих.':'Команда пригласила ещё '+people(2**growth)+'. Вы лично пригласили только первых двоих.'):'Пример в три шага. Сначала вы приглашаете двоих, затем каждый новый участник приглашает ещё двоих.'
  return {values:teamVolumes({left,right,invited:count,levels},buyerRank()),
    summary:left+right?'Слева — '+left+', справа — '+right+'. Лично вы пригласили '+count+' из '+(left+right)+'. Закрыто уровней — '+levels+'.':'В команде пока никого нет. За саму регистрацию бонусов нет.'}
}
function expertData(errors){
  const values={},parts=[]
  for(const field of inputs){
    const id=field.dataset.field
    values[id]=amount(id,errors)
    if(values[id])parts.push(field.firstElementChild.textContent+' — '+fmt(values[id])+' '+field.querySelector('.amount span').textContent)
  }
  if(!errors.length){
    const {left,right,direct,pairs}=values
    if(Math.round(direct*100)>Math.round((left+right)*100)){
      get('direct').setAttribute('aria-invalid','true')
      errors.push('Баллы за личные приглашения не могут превышать сумму баллов двух групп.')
    }
    if(pairs>Math.floor(Math.min(left,right)/275)){
      get('pairs').setAttribute('aria-invalid','true')
      errors.push('Для каждого нового уровня нужно не менее 275 PV с каждой стороны. Проверьте объёмы и число уровней.')
    }
  }
  return {values,summary:parts.join('. ')}
}
function populate(values){
  for(const field of inputs){
    const id=field.dataset.field
    get(id).value=values[id]||''
  }
}
function render(){
  const {pv}=packages[buyerRank()]
  all('[data-view]').forEach(b=>pressed(b,(b.dataset.view==='simple')===simple))
  all('[data-sample]').forEach(b=>pressed(b,Number(b.dataset.sample)===selected))
  get('buyer-field').hidden=!simple
  get('examples').hidden=get('simple').hidden=!simple
  get('expert').hidden=get('example').hidden=simple
  get('transfer').hidden=!edited
  const canUseLesson=simple&&rank()===3&&buyerRank()===3
  get('lesson-option').hidden=!canUseLesson
  if(!canUseLesson)get('whole-rubles').checked=false
  const lesson=get('whole-rubles').checked
  get('period-title').textContent='Пример бонусов за всю команду'
  get('mode-help').textContent=simple
    ? 'У каждого участника один пакет на '+fmt(pv)+' баллов (PV). Для разных объёмов выберите «Для партнёра».'
    : 'Укажите объём каждой ветки в PV. Баллы за личные приглашения уже входят в этот объём. Считайте каждый уровень один раз.'
  const errors=[]
  let data
  if(simple||!edited){
    data=simpleData(errors)
    if(!simple)populate(errors.length?{}:data.values)
  }
  if(!simple)data=expertData(errors)
  const {values,summary}=data
  get('errors').textContent=errors.join(' ')
  get('items').replaceChildren()
  get('rate').textContent=lesson
    ? 'Как в примере Алии для «Платины». За личное приглашение — 914 ₽, за пару — 1 828 ₽, за уровень — 5 852 ₽.'
    : 'В Greenleaf 1 $ = 70 ₽. После удержания 5% остаётся 66,50 ₽. Для оценки берём 5% за личные приглашения и 5 852 ₽ за уровень на всех пакетах.'
  get('limits').textContent=''
  get('increment').hidden=true
  get('scenario').textContent=errors.length?'':simple?summary:
    edited?'Расчёт по вашим данным в режиме партнёра.':''
  get('discuss').disabled=!!errors.length
  const bars=all('.breakdown i')
  document.querySelector('.breakdown').hidden=!!errors.length
  if(errors.length){get('quick-total').textContent=get('total').textContent='—';return}
  const {total,lines,limits}=calculateRewards(rank(),values,lesson)
  if(simple&&growth){
    const previous=2**(growth-1)-1
    const before=teamVolumes({left:previous,right:previous,invited:previous?2:0,levels:growth-1},buyerRank())
    const delta=total-calculateRewards(rank(),before,lesson).total
    get('increment').hidden=false
    get('increment').textContent='На шаге '+growth+' добавилось '+cash(delta)+'.'
  }
  const shown=lines.filter(l=>l.cents)
  bars.forEach((bar,i)=>bar.style.width=(total&&shown[i]?shown[i].cents*100/total:0)+'%')
  shown.forEach(({label,cents})=>{
    const dt=document.createElement('dt'),dd=document.createElement('dd')
    dt.textContent=label
    dd.textContent=cash(cents)
    get('items').append(dt,dd)

  })
  get('limits').textContent=limits.join(' ')
  const out=get('total')
  get('quick-total').textContent=cash(total)
  if(out.textContent!==cash(total)){
    out.textContent=cash(total)
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&out.animate)
      out.animate([{opacity:.78,transform:'translateY(2px)'},{opacity:1,transform:'none'}],{duration:180})
  }
  draft=['Алия, здравствуйте! Помогите проверить мой расчёт Greenleaf.',
    'Мой пакет — '+get('tier').selectedOptions[0].textContent+'.',get('period-title').textContent+' — '+cash(total)+'.',
    simple?'Участники — '+get('buyer-tier').selectedOptions[0].textContent+'.':'',summary,get('rate').textContent,...shown.map(l=>l.label+' — '+cash(l.cents)),...limits,
    'Подходят ли мне эти бонусы?'].filter(Boolean).join('\n')
}
all('[data-view]').forEach(b=>b.onclick=()=>{
  simple=b.dataset.view==='simple'
  render()
})
get('buyer-tier').onchange=get('tier').onchange=render
get('transfer').onclick=()=>{edited=false;render()}
inputs.forEach(field=>get(field.dataset.field).oninput=()=>{edited=true;render()})
all('#simple input').forEach(el=>el.oninput=()=>{
  growth=0
  if(el.id==='west'||el.id==='east'){
      const slider=get('invited')
      const wasAll=slider.value===slider.max
      const size=Number(get('west').value)+Number(get('east').value)
      if(size>=0&&size<=200&&Number.isInteger(size)){
        slider.max=size
        if(wasAll)slider.value=size
      }
  }
  selected=0
  render()
})
all('[data-step]').forEach(b=>b.onclick=()=>{
  const input=get(b.getAttribute('aria-controls'))
  input.value=Math.max(0,Math.min(100,(Number(input.value)||0)+Number(b.dataset.step)))
  input.oninput()
})
get('grow').onclick=()=>{
  const next=growth%3+1
  sample(2**(next+1)-2,next)
}
function sample(n,step=0){
  selected=step?0:n
  growth=step
  arrange(n/2,n/2)
  get('west').value=get('east').value=n/2
  get('invited').max=n
  get('invited').value=step?2:n
  render()
}
all('[data-sample]').forEach(b=>b.onclick=()=>{
  const n=Number(b.dataset.sample)
  if(n)sample(n)
  else{
    growth=selected=0
    render()
    get('west').focus()
  }
})
get('whole-rubles').onchange=render
get('reset').onclick=()=>{
  if(simple)return sample(0)
  edited=true
  populate({})
  render()
}
get('example').onclick=()=>{
  get('tier').value=get('buyer-tier').value='3'
  edited=false
  sample(2)
}
const message=get('message')
function links(){
  const text=encodeURIComponent(message.value)
  get('telegram').href='https://t.me/+79053170270?text='+text
  get('whatsapp').href='https://wa.me/79053170270?text='+text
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
