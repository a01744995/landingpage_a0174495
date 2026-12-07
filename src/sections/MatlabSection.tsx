import { useEffect, useRef, useState } from 'react'
import { ArrowDownToLine, FileCode2 } from 'lucide-react'

const directory = './evidencias/'
type Sample = { time: number; force: number }
const format = new Intl.NumberFormat('es-MX', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

function drawSignal(canvas: HTMLCanvasElement, samples: Sample[], selected: Sample) {
  const context = canvas.getContext('2d')
  if (!context) return
  const { width, height } = canvas.getBoundingClientRect()
  const ratio = window.devicePixelRatio || 1
  canvas.width = Math.round(width * ratio)
  canvas.height = Math.round(height * ratio)
  context.scale(ratio, ratio)
  const last = samples[samples.length - 1].time
  const maximum = Math.ceil(Math.max(...samples.map(({ force }) => force)) / 5) * 5
  const minimum = Math.min(-1, Math.floor(Math.min(...samples.map(({ force }) => force))))
  const x = (time: number) => 34 + (width - 49) * time / last
  const y = (force: number) => 18 + (height - 53) * (maximum - force) / (maximum - minimum)

  context.font = '11px system-ui'
  context.fillStyle = '#c7c8be'
  context.strokeStyle = '#454a40'
  context.lineWidth = 1
  for (let force = 0; force <= maximum; force += 5) {
    context.fillText(String(force), 8, y(force) + 4)
    context.beginPath()
    context.moveTo(x(0), y(force))
    context.lineTo(x(last), y(force))
    context.stroke()
  }
  const interval = width < 400 ? 2 : 1
  for (let time = 0; time <= last; time += interval) {
    context.fillText(time + ' s', x(time) - 6, height - 12)
  }
  context.beginPath()
  samples.forEach(({ time, force }, i) => {
    if (i === 0) context.moveTo(x(time), y(force))
    else context.lineTo(x(time), y(force))
  })
  context.strokeStyle = '#f3b761'
  context.lineWidth = 2
  context.stroke()

  const marker = x(selected.time)
  context.beginPath()
  context.moveTo(marker, 12)
  context.lineTo(marker, height - 28)
  context.setLineDash([4, 4])
  context.strokeStyle = '#c4d4ae'
  context.lineWidth = 1
  context.stroke()
  context.setLineDash([])
  context.beginPath()
  context.arc(marker, y(selected.force), 4, 0, 2 * Math.PI)
  context.fillStyle = '#e7f4d9'
  context.fill()
}

export function MatlabSection() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [signal, setSignal] = useState<{ samples: Sample[]; peak: number }>()
  const [index, setIndex] = useState(0)
  const [failed, setFailed] = useState(false)
  const selected = signal?.samples[index]

  useEffect(() => {
    const controller = new AbortController()
    fetch(directory + 'corrida_8.csv', { signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error('CSV no disponible')
        return response.text()
      })
      .then(csv => {
        const rows = csv.trim().split(/\r?\n/).slice(1).map(line => line.split(',').map(Number))
        const idle = rows.filter(([time]) => time < 4)
        if (!idle.length || rows.length <= idle.length || rows.some(([time, force]) => !Number.isFinite(time) || !Number.isFinite(force))) {
          throw new Error('Registro incompleto')
        }
        const baseline = idle.reduce((sum, [, force]) => sum + force, 0) / idle.length
        const samples = rows.map(([time, force]) => ({ time, force: force - baseline }))
        const peak = samples.reduce((best, sample, i) => sample.force > samples[best].force ? i : best, 0)
        setIndex(peak)
        setSignal({ samples, peak })
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true)
      })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const element = canvas.current
    if (!element || !signal || !selected) return
    const render = () => drawSignal(element, signal.samples, selected)
    render()
    const observer = new ResizeObserver(render)
    observer.observe(element)
    return () => observer.disconnect()
  }, [signal, selected])

  return (
    <section id="matlab" className="wrap section matlab-section">
      <div className="eyebrow"><FileCode2 size={17} aria-hidden="true"/> MATLAB</div>
      <h2>Del sensor al código.</h2>
      <div className="matlab-grid">
        <div className="signal-panel">
          <div className="signal-heading">
            <h3>Prueba estática · Corrida 8</h3>
            {selected && <output htmlFor="signal-position" aria-live="off">{format.format(selected.force)} N <span>·</span> {format.format(selected.time)} s</output>}
          </div>
          {signal && selected ? <>
            <canvas ref={canvas} role="img" aria-label="Gráfica de fuerza corregida en newtons frente al tiempo en segundos. Usa el deslizador para consultar cada muestra."/>
            <label htmlFor="signal-position">Recorrer muestras</label>
            <input id="signal-position" type="range" min={0} max={signal.samples.length - 1} value={index}
              aria-valuetext={`${format.format(selected.time)} segundos, ${format.format(selected.force)} newtons`}
              onChange={event => setIndex(event.currentTarget.valueAsNumber)}/>
            <button type="button" className="peak-button" onClick={() => setIndex(signal.peak)}>Ir al pico de fuerza</button>
          </> : failed ? <a className="textlink" href="evidencias/empuje.png">Abrir gráfica del ensayo</a> : <p role="status">Cargando el registro del sensor…</p>}
        </div>
        <div className="matlab-files">
          <article>
            <h3>Análisis de la prueba estática</h3>
            <p>Procesa el registro del sensor y calcula un ascenso vertical de referencia después del vuelo. Guarda el script y el CSV en la misma carpeta para ejecutarlo.</p>
            <div className="file-links">
              <a href={directory + 'analisis_wafle.m'} download><ArrowDownToLine size={16} aria-hidden="true"/> Script .m</a>
              <a href={directory + 'corrida_8.csv'} download><ArrowDownToLine size={16} aria-hidden="true"/> Datos .csv</a>
            </div>
          </article>
          <article>
            <h3>Simulación exportada de RPL</h3>
            <p>Grafica las fases de vuelo de una configuración previa y compara los métodos de Euler y Runge–Kutta. Su apogeo corresponde a ese modelo.</p>
            <div className="file-links">
              <a href={directory + 'rpl_MAX_apogeo.m'} download><ArrowDownToLine size={16} aria-hidden="true"/> Script .m</a>
            </div>
          </article>
        </div>
      </div>
    </section>
  )
}
