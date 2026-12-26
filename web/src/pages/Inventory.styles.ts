import { styled } from 'styled-components'

export const Layout = styled.section`
  display: flex; flex-direction: column; gap: 21px; min-width: 0;
  h1 { font-size: clamp(1.65rem, 3vw, 2.45rem); }
  h2 { font-size: 1.05rem; }
  p, small { overflow-wrap: anywhere; }
  input, select { max-width: 100%; min-width: 0; min-height: 38px; border: 1px solid #465067; background: #171a21;
    padding: 7px 10px; border-radius: 7px; font: inherit; color: #f5f6fa; }
  input[type="checkbox"] { min-height: 0; }
`
export const Row = styled.div`
  display: flex; gap: 10px; flex-wrap: wrap; align-items: center;
  label { display: flex; flex-direction: column; gap: 4px; font-size: .85rem; min-width: 0; }
`
export const PageHeading = styled(Row)`
  justify-content: space-between; gap: 16px;
  p { color: #aeb7c8; margin-top: 7px; }
`
export const Panel = styled.section`
  display: flex; flex-direction: column; gap: 15px; padding: clamp(14px, 1.6vw, 23px);
  background: #1e222b; border: 1px solid #343b4a; border-radius: 13px; min-width: 0;
  header { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; flex-wrap: wrap; }
  header p, small { color: #aeb7c8; }
`
export const Cards = styled.div`
  display: flex; flex-wrap: wrap; gap: 12px;
  & > section { flex: 1 1 155px; }
  @media (max-width: 480px) { & > section { flex-basis: calc(50% - 6px); } }
`
export const Stat = styled(Panel)`
  gap: 8px;
  strong { font-size: clamp(1.25rem, 2vw, 1.8rem); line-height: 1.15; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
  .metric-label { font-size: .78rem; color: #bec7d8; }
  @media (max-width: 480px) { gap: 5px; padding: 11px; }
`
export const StockRow = styled.article`
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  border-top: 1px solid #343b4a; padding: 10px 0 0; overflow-wrap: anywhere;
  > * { min-width: 0; }
  small { display: block; }
`
export const Neutral = styled.button`
  padding: 7px 11px; min-height: 36px; border: 1px solid #465067; border-radius: 7px; background: #242936;
  color: #f2f4fa; cursor: pointer; font: inherit; transition: background .16s ease;
  &:hover { background: #343b4a; }
  &:disabled { opacity: .55; cursor: default; }
`
export const Form = styled.form`
  display: flex; flex-direction: column; gap: 10px;
  label { display: flex; flex-direction: column; gap: 4px; }
  input, select { border: 1px solid #465067; background: #171a21; color: #fff; padding: 8px; border-radius: 7px; font: inherit; }
`
export const Badge = styled.span<{ $tone?: 'positive' | 'warning' | 'negative' }>`
  display: inline-flex; align-items: center; gap: 5px; width: fit-content; padding: 3px 8px;
  border-radius: 6px; font-size: .78rem; font-weight: 650;
  background: ${({ $tone }) => ({ positive: '#19372f', warning: '#3b301b', negative: '#462632' })[$tone ?? 'warning']};
  color: ${({ $tone }) => ({ positive: '#99e5c7', warning: '#ffdb91', negative: '#ffc0cb' })[$tone ?? 'warning']};
`
export const TableWrap = styled.div`
  overflow-x: auto;
  table { border-collapse: collapse; width: 100%; text-align: left; font-size: .9rem; }
  th { font-size: .78rem; color: #bbc5d6; background: #252b37; }
  td, th { padding: 11px 10px; border-bottom: 1px solid #343b4a; vertical-align: middle; }
  td small { display: block; }
  tbody tr:hover { background: #242936; }
  .number { text-align: right; font-variant-numeric: tabular-nums; }
  @media (max-width: 650px) {
    thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
    tr { display: flex; flex-direction: column; padding: 8px 0; border-bottom: 1px solid #343b4a; }
    td, td.number { display: flex; text-align: left; align-items: baseline; justify-content: space-between; gap: 8px; border: 0; padding: 5px 2px; }
    td::before { content: attr(data-label); color: #b9c3d6; font-size: .78rem; }
    td:first-child { background: #252b37; padding: 8px; border-radius: 6px; }
    td:first-child::before { display: none; }
  }
`
