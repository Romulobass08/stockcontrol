import type { Pool, RowDataPacket } from 'mysql2/promise'
import { demoCatalog, demoProducts, demoMovements, demoSummary } from './demo-stock.js'
import { HttpError } from './http.js'

export const demoDataset = { catalog: demoCatalog, products: demoProducts, movements: demoMovements, summary: demoSummary }

export async function loadLocalDemo(pool: Pool) {
  try {
    const [[row]] = await pool.query<RowDataPacket[]>('SELECT dados FROM TblDemoLocal WHERE id=1')
    const data = row?.dados as typeof demoDataset | undefined
    if (data?.products.length && data.movements.length) return data
  } catch (error) {
    if ((error as { code?: string }).code !== 'ER_NO_SUCH_TABLE') throw error
  }
  throw new HttpError(503, 'O catálogo local da demonstração está sendo preparado.')
}
