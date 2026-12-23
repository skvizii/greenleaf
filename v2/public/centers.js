
  const search=document.getElementById('city-search')
  const clear=document.getElementById('clear-city')
  const cities=[...document.querySelectorAll('[data-city]')]
  const normalize=s=>s.toLocaleLowerCase('ru').replace(/ё/g,'е').replace(/[-–—]/g,' ').replace(/\s+/g,' ').trim()
  function filterCities(){
    const query=normalize(search.value)
    let count=0
    cities.forEach(card=>{
      const cityMatches=normalize(card.dataset.city).includes(query)
      card.hidden=!cityMatches
      if(!card.hidden)count++
    })
    document.getElementById('city-count').textContent='Городов: '+count
    document.getElementById('city-empty').hidden=count!==0
    clear.hidden=!search.value
  }
  search.addEventListener('input',filterCities)
  clear.addEventListener('click',()=>{search.value='';filterCities();search.focus()})
