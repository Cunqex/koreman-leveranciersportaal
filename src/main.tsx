import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { initStore } from './data/store'
import App from './App'
import './styles.css'

const root = createRoot(document.getElementById('root')!)
initStore()
  .then(() =>
    root.render(
      <StrictMode>
        <App />
      </StrictMode>,
    ),
  )
  .catch((e) => {
    root.render(<pre style={{ padding: 24 }}>Could not start the portal: {String(e)}</pre>)
  })
