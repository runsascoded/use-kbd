import { Route, Routes, useLocation } from 'react-router-dom'
import {
  HotkeysProvider,
  LookupModal,
  type ModalPreload,
  Omnibar,
  SequenceModal,
  useAction,
} from 'use-kbd'
import 'use-kbd/styles.css'
import { ActionLink } from './components/ActionLink'
import { FloatingControls } from './components/FloatingControls'
import { ThemeProvider, useTheme } from './contexts/ThemeContext'
import { Home } from './routes/Home'
import { ManyActionsDemo } from './routes/ManyActionsDemo'
import { TableDemo } from './routes/TableDemo'
import { CanvasDemo } from './routes/CanvasDemo'
import { CalendarDemo } from './routes/CalendarDemo'
import { ThreeDDemo } from './routes/ThreeDDemo'
import { OmnibarLinksDemo } from './routes/OmnibarLinksDemo'
import { SlideSearchDemo } from './routes/SlideSearchDemo'
import { HostToggleDemo } from './routes/HostToggleDemo'
import { UrlParamsDemo } from './routes/UrlParamsDemo'
import { SearchBoxDemo } from './routes/SearchBoxDemo'
import { CmdkDemo } from './routes/CmdkDemo'
import { LibraryActionsDemo } from './routes/LibraryActionsDemo'
import { SiteSearchDemo } from './routes/SiteSearchDemo'
import { SpeedDialDemo } from './routes/SpeedDialDemo'

// `?preload=idle|intent|none`: when the modals' bodies load (e2e checks they're lazy)
const PRELOADS: ModalPreload[] = ['idle', 'intent', 'none']
const preloadParam = new URLSearchParams(window.location.search).get('preload')
const PRELOAD = PRELOADS.find(p => p === preloadParam)

// Routes that render their own palette instead of the global <Omnibar>
const OWN_PALETTE_ROUTES = ['/omnibar-links', '/slide-search', '/search-box', '/cmdk', '/site-search']
// Routes that render their own <FloatingControls> (speed dial)
const OWN_SPEED_DIAL_ROUTES = ['/speed-dial']

function AppNav() {
  const location = useLocation()

  return (
    <nav className="nav">
      <ActionLink
        to="/"
        className={location.pathname === '/' ? 'active' : ''}
        label="Home"
        group="Navigation"
        defaultBinding="g h"
      >
        Home
      </ActionLink>
      <span className="nav-separator">Demos:</span>
      <ActionLink
        to="/table"
        className={location.pathname === '/table' ? 'active' : ''}
        label="Data Table"
        group="Navigation"
        keywords={['grid', 'rows', 'sort']}
        defaultBinding="g t"
      >
        Table
      </ActionLink>
      <ActionLink
        to="/canvas"
        className={location.pathname === '/canvas' ? 'active' : ''}
        label="Canvas"
        group="Navigation"
        keywords={['draw', 'paint', 'sketch']}
        defaultBinding="g c"
      >
        Canvas
      </ActionLink>
      <ActionLink
        to="/3d"
        className={location.pathname === '/3d' ? 'active' : ''}
        label="3D Viewer"
        group="Navigation"
        keywords={['viewer', 'cube', '3d', 'orbit', 'pan']}
        defaultBinding="g 3"
      >
        3D
      </ActionLink>
      <ActionLink
        to="/calendar"
        className={location.pathname === '/calendar' ? 'active' : ''}
        label="Calendar"
        group="Navigation"
        keywords={['events', 'schedule', 'dates']}
        defaultBinding="g a"
      >
        Calendar
      </ActionLink>
    </nav>
  )
}

function GlobalActions() {
  const { theme, setTheme } = useTheme()

  const cycleTheme = () => {
    if (theme === 'light') setTheme('dark')
    else if (theme === 'dark') setTheme('system')
    else setTheme('light')
  }

  // Note: Show shortcuts, Command palette, and Key lookup are now
  // registered by their respective components (ShortcutsModal, Omnibar, LookupModal)
  useAction('global:theme', {
    label: 'Cycle theme',
    group: 'Global',
    defaultBindings: ['T'],
    handler: cycleTheme,
  })

  return null
}

function AppContent() {
  const location = useLocation()
  // Extract route name for route-specific CSS scoping (e.g., "app route-calendar")
  const routeName = location.pathname === '/' ? 'home' : location.pathname.slice(1)

  return (
    <div className={`app route-${routeName}`}>
      <AppNav />
      <GlobalActions />
      <main className="main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/table" element={<TableDemo />} />
          <Route path="/canvas" element={<CanvasDemo />} />
          <Route path="/3d" element={<ThreeDDemo />} />
          <Route path="/calendar" element={<CalendarDemo />} />
          <Route path="/many-actions" element={<ManyActionsDemo />} />
          <Route path="/omnibar-links" element={<OmnibarLinksDemo />} />
          <Route path="/slide-search" element={<SlideSearchDemo />} />
          <Route path="/host-toggle" element={<HostToggleDemo />} />
          <Route path="/url-params" element={<UrlParamsDemo />} />
          <Route path="/search-box" element={<SearchBoxDemo />} />
          <Route path="/cmdk" element={<CmdkDemo />} />
          <Route path="/library-actions" element={<LibraryActionsDemo />} />
          <Route path="/site-search" element={<SiteSearchDemo />} />
          <Route path="/speed-dial" element={<SpeedDialDemo />} />
        </Routes>
      </main>
      {!OWN_PALETTE_ROUTES.includes(location.pathname) && <Omnibar />}
      <SequenceModal />
      <LookupModal />
      {!OWN_SPEED_DIAL_ROUTES.includes(location.pathname) && <FloatingControls />}
    </div>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <HotkeysProvider
        config={{
          storageKey: 'use-kbd-demo',
          sequenceTimeout: Infinity,
          ...PRELOAD && { preload: PRELOAD },
          // The app's changes to a library's actions (the /library-actions demo's stand-in)
          actions: {
            'demo-lib:reset': { defaultBindings: ['shift+r'], label: 'Reset pager' },
            'demo-lib:debug': false,
          },
        }}
      >
        <AppContent />
      </HotkeysProvider>
    </ThemeProvider>
  )
}
