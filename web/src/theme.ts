import { createGlobalStyle } from 'styled-components'

export const theme = {
  bg: '#18181B',
  surface: '#27272A',
  ink: '#FAFAFA',
  muted: '#C7C7CF',
  line: '#3F3F46',
  brand: '#E11D48',
  hover: '#BE123C',
  dark: '#202024',
  accent: '#303036',
  danger: '#FFD1D9',
  dangerBg: '#49252F',
  radius: '14px',
  font: '"Segoe UI", system-ui, sans-serif',
}

declare module 'styled-components' {
  export interface DefaultTheme extends Readonly<typeof theme> {}
}

export const GlobalStyle = createGlobalStyle`
  :root { color-scheme: dark; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    background: ${({ theme }) => theme.bg};
    color: ${({ theme }) => theme.ink};
    font-family: ${({ theme }) => theme.font};
    line-height: 1.55;
  }
  h1, h2, p { margin: 0; }
  h1 { line-height: 1.12; letter-spacing: -.04em; }
  button, input { font: inherit; }
  a { color: #FDA4AF; text-underline-offset: 3px; }
  :focus-visible { outline: 3px solid #FDA4AF; outline-offset: 3px; }
`
