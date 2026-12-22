
  const search=document.getElementById('city-search')
  const clear=document.getElementById('clear-city')
  const cities=[...document.querySelectorAll('[data-city]')]
  const normalize=s=>s.toLocaleLowerCase('ru').replace(/ё/g,'е').replace(/[-–—]/g,' ').replace(/\s+/g,' ').trim()
  function filterCities(){
    const query=normalize(search.value)
    let count=0
    cities.forEach(card=>{
      const cityMatches=normalize(card.dataset.city).includes(query)
      const records=[...card.querySelectorAll('[data-code]')]
      for(const row of records)row.hidden=!cityMatches&&!normalize(row.dataset.code).includes(query)
      const found=records.filter(row=>!row.hidden).length
      if(!records.length){card.hidden=!cityMatches;if(cityMatches)count++;return}
      card.hidden=!found
      card.querySelector('b').textContent=found
      card.querySelector('b').setAttribute('aria-label','Центров — '+found)
      if(!cityMatches||!query)card.querySelector('details').open=!!found&&!cityMatches
      if(!card.hidden)count++
    })
    document.getElementById('city-count').textContent='Разделов: '+count
    document.getElementById('city-empty').hidden=count!==0
    clear.hidden=!search.value
  }
  search.addEventListener('input',filterCities)
  clear.addEventListener('click',()=>{search.value='';filterCities();search.focus()})
