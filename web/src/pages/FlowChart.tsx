import { useEffect, useRef } from 'react'
import { BarController, BarElement, CategoryScale, Chart, Legend, LinearScale, Tooltip } from 'chart.js'

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Legend, Tooltip)

export type Day = { dia: string; entrada: string | number; saida: string | number }

export default function FlowChart({ days, description }: { days: Day[]; description: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (!canvas.current) return
    const chart = new Chart(canvas.current, {
      type: 'bar',
      data: {
        labels: days.map(({ dia }) => dia.slice(8) + '/' + dia.slice(5, 7)),
        datasets: [
          { label: 'Entradas', data: days.map(day => Number(day.entrada)), backgroundColor: '#bdc7f8', borderRadius: 3 },
          { label: 'Saídas', data: days.map(day => Number(day.saida)), backgroundColor: '#fb7185', borderRadius: 3 },
        ],
      },
      options: {
        animation: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? false : { duration: 250 },
        responsive: true, maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: { legend: { labels: { color: '#d7deec', usePointStyle: true, boxWidth: 8 } } },
        scales: {
          x: { ticks: { color: '#b9c3d6', maxTicksLimit: 7, maxRotation: 0 }, grid: { display: false } },
          y: { beginAtZero: true, ticks: { color: '#b9c3d6', precision: 0 }, grid: { color: '#343b4a' } },
        },
      },
    })
    return () => chart.destroy()
  }, [days])

  return <div style={{ position: 'relative', height: 218 }}>
    <canvas ref={canvas} role="img" aria-label={description} />
  </div>
}
