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

// Условия со слайдов 00:51, 01:05 и 01:25. Суммы лимитов и уровней в у. е.
const tiers = [
  {percent:5,cap:100,level:16}, {percent:6,cap:180,level:16},
  {percent:7,cap:300,level:48}, {percent:10,cap:600,level:88},
  {percent:12,cap:700,level:240}, {percent:15,cap:800,level:440}
]
const number = new Intl.NumberFormat('ru-RU',{maximumFractionDigits:4})
const fmt = x=>number.format(x)
const cash = cents=>fmt(cents/100)+' ₽'
const fields = [...document.querySelectorAll('[data-field]')]
const periods = [...document.querySelectorAll('[data-mode]')]
let mode='daily'
const visible = () => fields.filter(field=>!field.hidden)
function paint(){
  const rank = Number(get('tier').value)
  const {percent,cap,level}=tiers[rank]
  const daily=mode==='daily'
  const upper=rank>=3
  periods.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)))
  get('period-title').textContent=daily?'Бонусы за день':'Бонусы за покупки за месяц'
  get('mode-help').textContent=daily
    ? 'Укажите новый объём стартовых наборов за день. Для командного бонуса берём '+percent+'% от меньшей группы. В поле «Личные приглашения» укажите баллы за наборы тех, кого пригласили сами.'
    : 'Введите объём покупок за месяц, который компания засчитала для каждого бонуса. Для повторных покупок разделите объём по уровням вашей команды.'
  if(daily&&!upper) get('mode-help').textContent='Командный бонус — '+percent+'% от меньшей группы. Укажите объём новых стартовых наборов за день. Бонус за личные приглашения доступен с «Платины».'
  fields.forEach((field,i)=>{
    const id=field.dataset.field
    field.hidden=(daily ? i>=6 : i<6) || (!upper && ['direct','third','fourth'].includes(id))
  })
  const values={}
  const errors=[]
  for(const field of visible()){
    const id=field.dataset.field
    const input=get(id)
    const raw=input.value.trim().replace(/[ \u00a0\u202f](?=\d{3}(?:[ \u00a0\u202f.,]|$))/g,'').replace(',','.')
    const amount=Number(raw)
    const valid=raw==='' || (/^\d+(\.\d{1,2})?$/.test(raw) && (id!=='pairs'||Number.isInteger(amount)) && (id!=='used'||amount<=13200) && amount<=99999999)
    input.setAttribute('aria-invalid',String(!valid))
    if(!valid) errors.push(field.firstElementChild.textContent)
    values[id]=amount
  }
  get('items').replaceChildren()
  get('math').replaceChildren()
  get('limits').textContent=''
  get('errors').textContent=errors.length?errors.join(', ')+'. Введите число от 0 до 99 999 999 с точностью до сотых. Уровни — целые числа, начисления за уровни — до 13 200 у. е.':''
  if(errors.length){get('total').textContent='—';return}
  let total=0
  function explain(text){
    const p=document.createElement('p')
    p.textContent=text
    get('math').append(p)
  }
  function line(label,rubles,formula){
    const cents=Math.round((rubles+1e-8)*100)
    total+=cents
    const title=document.createElement('dt'),sum=document.createElement('dd')
    title.textContent=label
    sum.textContent=cash(cents)
    get('items').append(title,sum)
    explain(label+' — '+formula+' = '+cash(cents))
  }
  if(daily){
    const {left,right,direct,pairs,used,coupon}=values
    const small=Math.min(left,right)
    const group=Math.min(cap,small*percent/100)
    const available=13200-used
    const matched=Math.min(pairs*level,available)
    const rate=70*0.95
    const limits=[]
    if(small*percent/100>cap) limits.push('Сработал дневной лимит командного бонуса.')
    if(pairs*level>available) limits.push('Сработал месячный лимит за уровни.')
    if((left>0||right>0)&&!small) limits.push('Для командного бонуса нужен объём с обеих сторон.')
    get('limits').textContent=limits.join(' ')
    explain('По формуле на доске в 02:10 одна условная единица даёт 70 ₽ за вычетом 5%, то есть 66,50 ₽. Сначала применяем лимиты, потом переводим в рубли.')
    explain('Лимит команды — '+fmt(cap)+' у. е. в сутки. За уровни можно получить до 13 200 у. е. в месяц. С учётом прошлых начислений осталось '+fmt(available)+' у. е.')
    line('Командный · '+percent+'%',group*rate,fmt(small)+' PV × '+percent+'%'+(group===cap?' (лимит '+fmt(cap)+' у. е.)':'')+' × 66,50 ₽')
    if(upper) line('За приглашения · 5%',direct*0.05*rate,fmt(direct)+' PV × 5% × 66,50 ₽')
    line('За уровни',matched*rate,fmt(pairs)+' × '+level+' у. е.'+(pairs*level>available?' (доступно '+fmt(available)+')':'')+' × 66,50 ₽')
    line('За купоны · 2%',coupon*0.02*rate,fmt(coupon)+' у. е. × 2% × 66,50 ₽')
    explain('Для приглашений берём баллы стартовых наборов. Для купонов — сумму покупок в условных единицах с 1-го по 40-й уровень. Перенос объёма с прошлых дней не моделируем.')
  }else{
    const {personal,binary,first,second,third=0,fourth=0}=values
    explain('Считаем по примерам покупок на 04:37 и 05:13. На слайдах используется 70 ₽ за балл до возможных удержаний. Вводите объёмы с учётом требований к личной активности.')
    line('Личные покупки · 10%',personal*0.10*70,fmt(personal)+' PV × 10% × 70 ₽')
    const groups=[[first,4],[second,3],[third,1],[fourth,0.5]].slice(0,upper?4:2)
    line('Повторные покупки',groups.reduce((sum,[pv,pct])=>sum+pv*pct/100,0)*70,'('+groups.map(([pv,pct])=>fmt(pv)+' × '+fmt(pct)+'%').join(' + ')+') × 70 ₽')
    line('В двух группах · 0,5%',binary*0.005*70,fmt(binary)+' PV × 0,5% × 70 ₽')
    get('limits').textContent='Учитываются покупки до '+(upper?'50':'10')+'-го уровня. Возврат за личные покупки поступает в следующем месяце.'
  }
  get('total').textContent=cash(total)
}
periods.forEach(button=>button.onclick=()=>{mode=button.dataset.mode;paint()})
get('tier').onchange=paint
fields.forEach(field=>get(field.dataset.field).oninput=paint)
function fill(example){
  for(const field of fields)get(field.dataset.field).value=''
  if(example){
    get('tier').value='3'
    const sample=mode==='daily'?{left:275,right:275,pairs:1}:{personal:120,first:200,second:120,third:500,fourth:500}
    for(const [id,value] of Object.entries(sample))get(id).value=value
  }
  paint()
}
get('reset').onclick=()=>fill(false)
get('example').onclick=()=>fill(true)
paint()
