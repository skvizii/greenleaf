'use strict'
// Пакеты и проценты из беседы с Алией, 09:50–12:26.
const packages = {
  3:{pv:275,percent:10}, 4:{pv:825,percent:12}, 5:{pv:1650,percent:15}
}
// Пакет получателя задаёт ставку. Баллы берём из покупок участников.
function teamVolumes({left,right,invited,levels},buyerRank){
  const pv=packages[buyerRank].pv
  return {left:left*pv,right:right*pv,direct:invited*pv,pairs:levels}
}
function readAmount(raw,id) {
  const clean=raw.trim().replace(/[ \u00a0\u202f](?=\d{3}(?:[ \u00a0\u202f.,]|$))/g,'').replace(',','.')
  const n=Number(clean)
  if(!clean)return 0
  if(!/^\d+(\.\d{1,2})?$/.test(clean)||n>99999999||(id==='pairs'&&!Number.isInteger(n)))return NaN
  return n
}
// 01:30–02:53 и 04:00–06:30. Команда и уровень учитываются отдельно.
// 914 ₽ на 275 PV соответствует примерно 5%. Точная ставка в беседе не названа.
function calculateRewards(rank,{left=0,right=0,direct=0,pairs=0},lesson=false) {
  const {percent}=packages[rank]
  const small=Math.min(left,right)
  const limits=[]
  if((left||right)&&!small)limits.push('Для командного бонуса нужны покупки с обеих сторон.')
  // Сотые доли PV × процент × 66,50 ₽. Округление один раз за бонус.
  const cents=(pv,rate)=>Math.round(Math.round(pv*100)*rate*133/200)
  const lines=[
    {label:'За команду · '+percent+'%',cents:lesson?small/275*182800:cents(small,percent)},
    {label:'За приглашения',cents:lesson?direct/275*91400:cents(direct,5)},
    {label:pairs===1?'За закрытый уровень':'За закрытые уровни',cents:pairs*585200}
  ]
  return {lines,limits,total:lines.reduce((sum,l)=>sum+l.cents,0)}
}
