import { useState } from 'react'

// A stable hue per title, so a movie without a poster always gets the same colour
function hueOf(text) {
  let hash = 0
  for (const char of text) hash = (hash * 31 + char.codePointAt(0)) % 360
  return hash
}

// A movie poster that fades in once it has loaded, over a coloured tile with the title's initial
export default function Poster({ src, title }) {
  const [loaded, setLoaded] = useState(false)
  const hue = hueOf(title)

  return (
    <div
      className="absolute inset-0 flex items-center justify-center"
      style={{ background: `linear-gradient(160deg, hsl(${hue} 32% 24%), hsl(${hue} 38% 11%))` }}
    >
      <span className="text-5xl font-black text-white/15 select-none" aria-hidden="true">
        {title.trim()[0]?.toUpperCase()}
      </span>
      {src && (
        <img
          src={src}
          alt=""
          loading="lazy"
          onLoad={() => setLoaded(true)}
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${loaded ? 'opacity-100' : 'opacity-0'}`}
        />
      )}
    </div>
  )
}
