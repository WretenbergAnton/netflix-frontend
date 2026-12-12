import { APP_NAME } from '../brand.js'

// The mark on its own: three posters side by side on a red tile
export function Mark({ className = 'h-8 w-8 rounded-[10px]' }) {
  return (
    <span className={`flex flex-shrink-0 items-center justify-center bg-gradient-to-br from-accent-strong to-accent shadow-lg shadow-accent/30 ${className}`}>
      <svg viewBox="0 0 24 24" className="h-[62%] w-[62%]" fill="white" aria-hidden="true">
        <rect x="2.5" y="4" width="5.4" height="16" rx="1.6" />
        <rect x="9.3" y="4" width="5.4" height="16" rx="1.6" opacity="0.7" />
        <rect x="16.1" y="4" width="5.4" height="16" rx="1.6" opacity="0.4" />
      </svg>
    </span>
  )
}

// The mark followed by the app's name
export default function Logo({ large = false }) {
  return (
    <span className={`inline-flex items-center ${large ? 'gap-3.5' : 'gap-2.5'}`}>
      <Mark className={large ? 'h-12 w-12 rounded-2xl' : 'h-8 w-8 rounded-[10px]'} />
      <span className={`font-bold tracking-tight text-white ${large ? 'text-4xl' : 'text-lg'}`}>{APP_NAME}</span>
    </span>
  )
}
