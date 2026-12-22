// Keep the home page at the top after reload, but preserve explicit section links.
  if (!location.hash && performance.getEntriesByType('navigation')[0]?.type === 'reload') {
    const restoration = history.scrollRestoration
    history.scrollRestoration = 'manual'
    addEventListener('pageshow', () => {
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (!location.hash) window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
        history.scrollRestoration = restoration
      }))
    }, { once: true })
  }
