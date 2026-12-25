import { styled } from 'styled-components'

export const Layout = styled.main`
  display: flex; flex-direction: column; gap: 20px; color: #1b423d;
  h1, h2, p { margin: 0; }
  h1 { font-size: clamp(1.6rem, 4vw, 2.7rem); }
  input, select { max-width: 100%; min-width: 0; border: 1px solid #b9d0cb; background: white; padding: 8px; border-radius: 7px; font: inherit; }
  button:focus-visible, input:focus-visible, select:focus-visible { outline: 2px solid #167361; outline-offset: 2px; }
`
export const Row = styled.div`
  display: flex; gap: 12px; flex-wrap: wrap; align-items: center;
  label { display: flex; flex-direction: column; gap: 4px; font-size: .9rem; }
`
export const Panel = styled.section`
  display: flex; flex-direction: column; gap: 12px; padding: 19px;
  background: white; border: 1px solid #c7dbd6; border-radius: 12px; min-width: 0;
`
export const Cards = styled.div`display: flex; flex-wrap: wrap; gap: 12px; & > section { flex: 1 1 210px; }`
export const Stat = styled(Panel)`background: #edf8f4; strong { font-size: 1.3rem; }`
export const StockRow = styled.article`
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
  border-top: 1px solid #d2e3df; padding-top: 12px; overflow-wrap: anywhere;
`
export const Neutral = styled.button`
  padding: 8px 11px; border: 1px solid #b9d0cb; border-radius: 7px; background: white;
  color: #145947; cursor: pointer; font: inherit;
  &:disabled { opacity: .5; cursor: default; }
`
export const Form = styled.form`
  display: flex; flex-direction: column; gap: 10px;
  label { display: flex; flex-direction: column; gap: 4px; }
  input, select { border: 1px solid #b9d0cb; padding: 8px; border-radius: 7px; font: inherit; }
`
