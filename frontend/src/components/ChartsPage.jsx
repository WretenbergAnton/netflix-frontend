import { useMemo } from 'react'
import { useQuery } from '@apollo/client/react'
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, PointElement, LineElement, Filler, Tooltip } from 'chart.js'
import { Bar, Line } from 'react-chartjs-2'
import { MOVIES_FOR_STATS } from '../graphql/queries.js'
import { HIDDEN_GENRES } from '../genres.js'

ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, LineElement, Filler, Tooltip)

// The statistics are based on the first three pages of 1,000 movies
const PAGE_SIZE = 1000
const PAGES = [0, 1, 2]

// The data set covers these years. Older or later titles that users have added are left out of the release chart.
const FIRST_YEAR = 2010
const LAST_YEAR = 2025

// Chart.js draws on a canvas and cannot use the Tailwind classes, so the design tokens
// from index.css are repeated here
const COLOR = {
  series: '#e50914',
  seriesHover: '#ff2f3a',
  wash: 'rgba(229, 9, 20, 0.1)',
  surface: '#15151b',
  text: '#a8a8b3',
  strong: '#ffffff',
  grid: 'rgba(255, 255, 255, 0.07)',
}
const FONT = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif'

// Writes each bar's value just past its end, which makes a value axis unnecessary
const valueLabels = {
  id: 'valueLabels',
  afterDatasetsDraw(chart) {
    const { ctx } = chart
    ctx.save()
    ctx.fillStyle = COLOR.text
    ctx.font = `600 12px ${FONT}`
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    chart.getDatasetMeta(0).data.forEach((bar, i) => {
      ctx.fillText(chart.data.datasets[0].data[i].toLocaleString('en-US'), bar.x + 8, bar.y)
    })
    ctx.restore()
  },
}

// Draws a vertical hairline through the year the pointer is closest to
const crosshair = {
  id: 'crosshair',
  beforeDatasetsDraw(chart) {
    const [active] = chart.tooltip?.getActiveElements() ?? []
    if (!active) return
    const { ctx, chartArea } = chart
    ctx.save()
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(active.element.x, chartArea.top)
    ctx.lineTo(active.element.x, chartArea.bottom)
    ctx.stroke()
    ctx.restore()
  },
}

// Tooltip with the value first and no colour box (each chart has a single series)
function tooltip(unit) {
  return {
    backgroundColor: '#20202a',
    borderColor: 'rgba(255, 255, 255, 0.12)',
    borderWidth: 1,
    padding: 12,
    cornerRadius: 10,
    displayColors: false,
    titleColor: COLOR.text,
    titleFont: { family: FONT, size: 12, weight: '500' },
    bodyColor: COLOR.strong,
    bodyFont: { family: FONT, size: 14, weight: '600' },
    callbacks: { label: (item) => `${item.raw.toLocaleString('en-US')} ${unit}` },
  }
}

// Options for a ranked list of thin horizontal bars, labelled with their values
// `onPick(index)` makes the bars clickable; `canPick(index)` can exclude some of them
function rankedBars({ unit, onPick, canPick = () => true }) {
  return {
    indexAxis: 'y',
    responsive: true,
    maintainAspectRatio: false,
    layout: { padding: { right: 56 } },
    // The whole row answers to the pointer, not only the painted bar
    interaction: { mode: 'nearest', axis: 'y', intersect: false },
    plugins: { legend: { display: false }, tooltip: tooltip(unit) },
    scales: {
      x: { display: false, beginAtZero: true },
      y: {
        grid: { display: false },
        border: { color: COLOR.grid },
        ticks: { color: COLOR.text, font: { family: FONT, size: 12 }, crossAlign: 'far' },
      },
    },
    onClick: (_, elements) => { if (onPick && elements[0] && canPick(elements[0].index)) onPick(elements[0].index) },
    onHover: (event, elements) => {
      if (onPick) event.native.target.style.cursor = elements[0] && canPick(elements[0].index) ? 'pointer' : 'default'
    },
  }
}

const barStyle = {
  backgroundColor: COLOR.series,
  hoverBackgroundColor: COLOR.seriesHover,
  maxBarThickness: 22,
  borderRadius: 4,
}

const lineOptions = {
  responsive: true,
  maintainAspectRatio: false,
  interaction: { mode: 'index', intersect: false },
  plugins: { legend: { display: false }, tooltip: tooltip('movies') },
  scales: {
    x: {
      grid: { display: false },
      border: { color: COLOR.grid },
      ticks: { color: COLOR.text, font: { family: FONT, size: 12 }, maxTicksLimit: 12, maxRotation: 0 },
    },
    y: {
      beginAtZero: true,
      grid: { color: COLOR.grid },
      border: { display: false },
      ticks: { color: COLOR.text, font: { family: FONT, size: 12 }, maxTicksLimit: 5 },
    },
  },
}

// The same numbers as a table, for screen readers (it sits inside the chart's canvas)
function DataTable({ caption, columns, rows }) {
  return (
    <table>
      <caption>{caption}</caption>
      <thead><tr>{columns.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
      <tbody>{rows.map(([label, value]) => <tr key={label}><th scope="row">{label}</th><td>{value}</td></tr>)}</tbody>
    </table>
  )
}

function ChartCard({ title, note, className = '', children }) {
  return (
    <section className={`rounded-2xl bg-surface p-5 ring-1 ring-white/10 sm:p-6 ${className}`}>
      <h2 className="text-base font-semibold text-white">{title}</h2>
      {note && <p className="mt-1 text-sm text-muted">{note}</p>}
      <div className="mt-5">{children}</div>
    </section>
  )
}

function Stat({ label, value }) {
  return (
    <div className="rounded-2xl bg-surface p-5 ring-1 ring-white/10">
      <p className="text-xs font-semibold uppercase tracking-widest text-faint">{label}</p>
      <p className="mt-2 truncate text-2xl font-bold tracking-tight text-white sm:text-3xl">{value}</p>
    </div>
  )
}

const shorten = (title) => (title.length > 24 ? `${title.slice(0, 23)}…` : title)

// Statistics page: key numbers, releases per year, the biggest genres and the most popular movies
export default function ChartsPage({ onGenreClick }) {
  const first = useQuery(MOVIES_FOR_STATS, { variables: { limit: PAGE_SIZE, offset: PAGES[0] * PAGE_SIZE } })
  const second = useQuery(MOVIES_FOR_STATS, { variables: { limit: PAGE_SIZE, offset: PAGES[1] * PAGE_SIZE } })
  const third = useQuery(MOVIES_FOR_STATS, { variables: { limit: PAGE_SIZE, offset: PAGES[2] * PAGE_SIZE } })

  const stats = useMemo(() => {
    if (!first.data || !second.data || !third.data) return null
    const movies = [first.data, second.data, third.data].flatMap((d) => d.movies.movies)

    const genreCount = {}
    movies.forEach((m) => m.genres.forEach((g) => { genreCount[g.name] = (genreCount[g.name] ?? 0) + 1 }))
    const genres = Object.entries(genreCount).sort((a, b) => b[1] - a[1]).slice(0, 10)

    const yearCount = {}
    movies.forEach((m) => {
      if (!m.releaseYear || m.releaseYear < FIRST_YEAR || m.releaseYear > LAST_YEAR) return
      yearCount[m.releaseYear] = (yearCount[m.releaseYear] ?? 0) + 1
    })
    // Every year in the range gets a point, also a year without movies
    const years = []
    for (let year = FIRST_YEAR; year <= LAST_YEAR; year++) years.push([String(year), yearCount[year] ?? 0])
    const peak = years.reduce((best, year) => (year[1] > best[1] ? year : best), ['–', 0])

    const popular = [...movies]
      .sort((a, b) => (b.popularity ?? 0) - (a.popularity ?? 0))
      .slice(0, 10)
      .map((m) => [m.title, Math.round(m.popularity ?? 0)])

    return { count: movies.length, total: first.data.movies.totalCount, genres, years, peak, popular }
  }, [first.data, second.data, third.data])

  const page = 'px-4 pb-16 pt-24 sm:px-12 sm:pt-32'

  if (first.error || second.error || third.error) {
    return <main className={page}><p className="text-sm text-accent-strong" role="alert">Could not load statistics. Please try again.</p></main>
  }

  if (!stats) {
    return (
      <main className={page} aria-busy="true">
        <h1 className="text-3xl font-bold tracking-tight text-white">Statistics</h1>
        <p className="mb-8 mt-2 text-sm text-muted" role="status">Loading statistics…</p>
        <div className="grid max-w-7xl grid-cols-2 gap-4 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => <div key={i} className="h-24 rounded-2xl skeleton" />)}
          <div className="col-span-2 h-80 rounded-2xl skeleton lg:col-span-4" />
        </div>
      </main>
    )
  }

  const { count, total, genres, years, peak, popular } = stats

  return (
    <main className={page}>
      <h1 className="text-3xl font-bold tracking-tight text-white">Statistics</h1>
      <p className="mb-8 mt-2 text-sm text-muted">
        Based on the {count.toLocaleString('en-US')} highest-rated of the catalogue’s {total.toLocaleString('en-US')} movies
      </p>

      <div className="grid max-w-7xl grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="In the catalogue" value={total.toLocaleString('en-US')} />
        <Stat label="Analysed here" value={count.toLocaleString('en-US')} />
        <Stat label="Biggest genre" value={genres[0]?.[0] ?? '–'} />
        <Stat label="Busiest year" value={peak[0]} />

        <ChartCard title="Movies released per year" note={`${FIRST_YEAR}–${LAST_YEAR}`} className="col-span-2 lg:col-span-4">
          <div className="h-64 sm:h-72">
            <Line
              role="img"
              aria-label={`Line chart of movies released per year, ${FIRST_YEAR} to ${LAST_YEAR}`}
              fallbackContent={<DataTable caption="Movies released per year" columns={['Year', 'Movies']} rows={years} />}
              plugins={[crosshair]}
              options={lineOptions}
              data={{
                labels: years.map(([year]) => year),
                datasets: [{
                  data: years.map(([, n]) => n),
                  borderColor: COLOR.series,
                  borderWidth: 2,
                  backgroundColor: COLOR.wash,
                  fill: true,
                  pointRadius: 0,
                  pointHoverRadius: 5,
                  pointHoverBackgroundColor: COLOR.series,
                  pointHoverBorderColor: COLOR.surface,
                  pointHoverBorderWidth: 2,
                }],
              }}
            />
          </div>
        </ChartCard>

        <ChartCard title="Top 10 genres" note="Click a bar to browse that genre" className="col-span-2">
          <div className="h-[22rem]">
            <Bar
              role="img"
              aria-label="Bar chart of the ten most common genres"
              fallbackContent={<DataTable caption="Top 10 genres" columns={['Genre', 'Movies']} rows={genres} />}
              plugins={[valueLabels]}
              options={rankedBars({
                unit: 'movies',
                onPick: (i) => onGenreClick?.(genres[i][0]),
                // A genre without a row on the home page has nothing to open
                canPick: (i) => !HIDDEN_GENRES.includes(genres[i][0]),
              })}
              data={{ labels: genres.map(([name]) => name), datasets: [{ data: genres.map(([, n]) => n), ...barStyle }] }}
            />
          </div>
        </ChartCard>

        <ChartCard title="Top 10 most popular" note="Popularity score" className="col-span-2">
          <div className="h-[22rem]">
            <Bar
              role="img"
              aria-label="Bar chart of the ten most popular movies"
              fallbackContent={<DataTable caption="Top 10 most popular movies" columns={['Movie', 'Popularity']} rows={popular} />}
              plugins={[valueLabels]}
              options={rankedBars({ unit: 'popularity' })}
              data={{ labels: popular.map(([title]) => shorten(title)), datasets: [{ data: popular.map(([, n]) => n), ...barStyle }] }}
            />
          </div>
        </ChartCard>
      </div>
    </main>
  )
}
