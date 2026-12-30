import { useLocation } from 'react-router-dom'
import { FaGithub } from 'react-icons/fa'
import { MdBrightnessAuto, MdLightMode, MdDarkMode } from 'react-icons/md'
import { SpeedDial } from 'use-kbd'
import type { SpeedDialAction, SpeedDialProps } from 'use-kbd'
import { useTheme } from '../contexts/ThemeContext'
import { SpeedDialTooltip } from './SpeedDialTooltip'

const GITHUB_BASE = 'https://github.com/runsascoded/use-kbd/tree/main/site/src/routes'

const ROUTE_FILES: Record<string, string> = {
  '/': 'Home.tsx',
  '/table': 'TableDemo.tsx',
  '/canvas': 'CanvasDemo.tsx',
  '/calendar': 'CalendarDemo.tsx',
}

function ThemeIcon({ theme }: { theme: string }) {
  switch (theme) {
    case 'light': return <MdLightMode />
    case 'dark': return <MdDarkMode />
    default: return <MdBrightnessAuto />
  }
}

/** The site's speed dial; a page can add `actions` (below the site's) and set its other props. */
export function FloatingControls({ actions: pageActions = [], ...props }: SpeedDialProps = {}) {
  const { theme, setTheme, resolvedTheme } = useTheme()
  const location = useLocation()

  const file = ROUTE_FILES[location.pathname] || 'Home.tsx'
  const githubUrl = `${GITHUB_BASE}/${file}`

  const cycleTheme = () => {
    if (theme === 'light') setTheme('dark')
    else if (theme === 'dark') setTheme('system')
    else setTheme('light')
  }

  const themeLabel = theme === 'system' ? `System (${resolvedTheme})` : theme === 'light' ? 'Light' : 'Dark'

  const actions: SpeedDialAction[] = [
    {
      key: 'github',
      label: 'View source on GitHub',
      icon: <FaGithub />,
      href: githubUrl,
    },
    {
      key: 'theme',
      label: `Theme: ${themeLabel}`,
      icon: <ThemeIcon theme={theme} />,
      onClick: cycleTheme,
      keepOpen: true,
    },
  ]

  return <SpeedDial actions={[...pageActions, ...actions]} TooltipRenderer={SpeedDialTooltip} {...props} />
}
