'use strict'
// Слайды 00:51, 01:05, 01:25. Лимиты и ставки за уровень в условных единицах.
const packages = [
  {pv:55,percent:5,cap:100,level:16}, {pv:110,percent:6,cap:180,level:16},
  {pv:165,percent:7,cap:300,level:48}, {pv:275,percent:10,cap:600,level:88},
  {pv:825,percent:12,cap:700,level:240}, {pv:1650,percent:15,cap:800,level:440}
]
// Это условия примеров, а не правило начисления за число людей.
// Лично приглашённые уже входят в одну из двух групп.
const dayExamples = {
  0: {left:0,right:0,invited:0,levels:0},
  2: {left:1,right:1,invited:2,levels:1},
  4: {left:2,right:2,invited:4,levels:2},
  10:{left:5,right:5,invited:10,levels:5}
}
function teamVolumes({left,right,invited,levels},rank){
  const pv=packages[rank].pv
  return {left:left*pv,right:right*pv,direct:invited*pv,pairs:levels}
}
function readAmount(raw,id) {
  const clean=raw.trim().replace(/[ \u00a0\u202f](?=\d{3}(?:[ \u00a0\u202f.,]|$))/g,'').replace(',','.')
  const n=Number(clean)
  if(!clean)return 0
  if(!/^\d+(\.\d{1,2})?$/.test(clean)||n>99999999||(id==='used'&&n>13200)||(id==='pairs'&&!Number.isInteger(n)))return NaN
  return n
}
function calculateRewards(mode,rank,values) {
  const {percent,cap,level}=packages[rank]
  const upper=rank>=3
  const fmt=n=>n.toLocaleString('ru-RU',{maximumFractionDigits:4})
  const lines=[],notes=[],limits=[]
  function add(label,cents,formula,detail='',kind=''){lines.push({label,cents,formula,detail,kind})}
  // Входные объёмы с точностью до сотых. Округление до копейки один раз за бонус.
  const units=n=>Math.round(n*100)
  if(mode==='daily'){
    const {left=0,right=0,direct=0,pairs=0,used=0,coupon=0}=values
    const small=Math.min(left,right)
    // 1/100 PV × 1% × 6650 коп. = 133/200 коп. Лимиты применяем до перевода в рубли.
    const dailyCents=n=>Math.round(n*133/200)
    const team=units(small)*percent
    const available=1320000-units(used)
    const matched=pairs*level*100
    if(team>cap*10000)limits.push('Достигнут дневной лимит за команду.')
    if(matched>available)limits.push('Достигнут месячный лимит за уровни.')
    if((left||right)&&!small)limits.push('Для командного бонуса нужны покупки с обеих сторон.')
    notes.push('По разбору на 02:10 из 70 ₽ вычитаем 5%. Получается 66,50 ₽ за условную единицу. Каждый бонус округляем до копейки.',
      'За команду берём меньший объём из двух ('+fmt(left)+' и '+fmt(right)+' PV). Лимит за день — '+fmt(cap)+' у. е. Остатки прошлых дней не учитываем.',
      'За уровни доступно '+fmt(available/100)+' из 13 200 у. е. в этом месяце.')
    add('За команду · '+percent+'%',dailyCents(Math.min(team,cap*10000)),fmt(small)+' PV × '+percent+'%'+(team>cap*10000?' (лимит '+fmt(cap)+' у. е.)':'')+' × 66,50 ₽',(left===right?'Одна группа — ':'Меньшая группа — ')+fmt(small)+' PV')
    if(upper)add('За приглашения · 5%',dailyCents(units(direct)*5),fmt(direct)+' PV × 5% × 66,50 ₽','Объём наборов — '+fmt(direct)+' PV')
    add(pairs===1?'За закрытый уровень':'За закрытые уровни',dailyCents(Math.min(matched,available)*100),fmt(pairs)+' × '+level+' у. е.'+(matched>available?' (осталось '+fmt(available/100)+' у. е.)':'')+' × 66,50 ₽',(matched>available?fmt(available/100):((pairs===1?'':fmt(pairs)+' × ')+level))+' у. е. × 66,50 ₽'+(matched>available?' с учётом лимита':''),'levels')
    add('За купоны · 2%',dailyCents(units(coupon)*2),fmt(coupon)+' у. е. × 2% × 66,50 ₽')
  }else{
    const {personal=0,binary=0,first=0,second=0,third=0,fourth=0}=values
    const groups=[[first,40],[second,30],[third,10],[fourth,5]].slice(0,upper?4:2)
    // Ставки в десятых долях процента. Как на 04:37–05:20, без дневного вычета.
    const monthlyCents=n=>Math.round(n*7/100)
    notes.push('В примерах на 04:37 и 05:13 используется курс 70 ₽ до возможных удержаний. Суммы за день сюда не входят. Каждый бонус округляем до копейки.')
    add('За свои покупки · 10%',monthlyCents(units(personal)*100),fmt(personal)+' PV × 10% × 70 ₽')
    add('За повторные покупки',monthlyCents(groups.reduce((sum,[pv,rate])=>sum+units(pv)*rate,0)),'('+(groups.filter(([pv])=>pv).map(([pv,rate])=>fmt(pv)+' PV × '+fmt(rate/10)+'%').join(' + ')||'0 PV')+') × 70 ₽')
    add('В двух группах · 0,5%',monthlyCents(units(binary)*5),fmt(binary)+' PV × 0,5% × 70 ₽')
    limits.push('Покупки команды учитываются до '+(upper?'50':'10')+'-го уровня. Возврат за свои покупки поступает в следующем месяце.')
  }
  return {lines,notes,limits,total:lines.reduce((sum,l)=>sum+l.cents,0)}
}
