import { styled } from 'styled-components'

export const Layout = styled.main`
  display: flex; flex-direction: column; gap: 20px; color: #FAFAFA;
  h1, h2, p { margin: 0; }
  h1 { font-size: clamp(1.6rem, 4vw, 2.7rem); letter-spacing: -.035em; }
  input, select { max-width: 100%; min-width: 0; border: 1px solid #65656E; background: #27272A; padding: 8px; border-radius: 7px; font: inherit; }
  button:focus-visible, input:focus-visible, select:focus-visible { outline: 2px solid #FDA4AF; outline-offset: 2px; }
`
export const Row = styled.div`
  display: flex; gap: 12px; flex-wrap: wrap; align-items: center;
  label { display: flex; flex-direction: column; gap: 4px; font-size: .9rem; }
`
export const Panel = styled.section`
  display: flex; flex-direction: column; gap: 12px; padding: 19px;
  background: #27272A; border: 1px solid #3F3F46; border-radius: 12px; min-width: 0;
`
export const Cards = styled.div`display: flex; flex-wrap: wrap; gap: 12px; & > section { flex: 1 1 210px; }`
export const Stat = styled(Panel)`background: #2D2D32; border-top: 2px solid #E11D48; strong { font-size: 1.3rem; font-variant-numeric: tabular-nums; }`
export const StockRow = styled.article`
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
  border-top: 1px solid #3F3F46; padding-top: 12px; overflow-wrap: anywhere;
`
export const Neutral = styled.button`
  padding: 8px 11px; border: 1px solid #65656E; border-radius: 7px; background: #27272A;
  color: #FDA4AF; cursor: pointer; font: inherit;
  &:disabled { opacity: .5; cursor: default; }
`
export const Form = styled.form`
  display: flex; flex-direction: column; gap: 10px;
  label { display: flex; flex-direction: column; gap: 4px; }
  input, select { border: 1px solid #65656E; padding: 8px; border-radius: 7px; font: inherit; }
`
export const LowStock = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 5px;
  margin-top: 4px;
  padding: 2px 8px;
  border: 1px solid #9E792C;
  border-radius: 6px;
  background: #38301D;
  color: #FFE09B;
  font-size: .8rem;
  font-weight: 650;
  svg { flex-shrink: 0; }
`
export const Logistics = styled.div`
  display:flex; flex-wrap:wrap; gap:16px; align-items:flex-start;
  .catalog { flex:3 1 560px; }
  .dispatch { flex:1 1 320px; }
  .product { display:flex; align-items:center; gap:8px; }
  .product svg { flex:none; color:#FDA4AF; }
  .product p { color:#C7C7CF; font-size:.8rem; }
  .level { font-size:.82rem; }
  .level strong { font-variant-numeric:tabular-nums; }
  .empty-stock { display:block; color:#FFD1D9; font-weight:700; }
  .movement-bar { display:flex; flex-direction:column; color:#FDA4AF; font-size:.85rem; }
  meter { width:100%; height:15px; }
`