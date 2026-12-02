import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'
import App from './App.jsx'
import { cityFromPath } from './cities.js'
import { loadAreas } from './cityData.js'

// Work out the city from the address (e.g. /manchester), load its areas, then
// replace the prerendered page with the live app.
const city = cityFromPath(window.location.pathname)

loadAreas(city.id).then((areas) => {
  // Keep anything typed into the header search while the page was loading:
  // the app replaces the prerendered header, search box included.
  const box = document.querySelector('.site-search-input')
  const typed = box?.value ?? ''
  const wasFocused = box !== null && document.activeElement === box

  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <App city={city} areas={areas} />
    </StrictMode>,
  )

  if (typed || wasFocused) {
    requestAnimationFrame(() => {
      const fresh = document.querySelector('.site-search-input')
      if (!fresh) return
      fresh.value = typed
      if (wasFocused) fresh.focus()
      if (typed) fresh.dispatchEvent(new Event('input', { bubbles: true }))
    })
  }
})
