import { motion } from 'motion/react'
import { Check } from 'lucide-react'

interface HabitRingProps {
  progress: number
  complete?: boolean
  size?: number
}

/** Thin champagne ring used on habit tiles and rows. */
export function HabitRing({ progress, complete = false, size = 28 }: HabitRingProps) {
  const stroke = 2.2
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const clamped = Math.min(1, Math.max(0, progress))

  return (
    <span className={`habit-ring${complete ? ' is-complete' : ''}`} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle
          className="habit-ring-track"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
        />
        <motion.circle
          className="habit-ring-value"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={false}
          animate={{ strokeDashoffset: circumference * (1 - (complete ? 1 : clamped)) }}
          transition={{ type: 'spring', stiffness: 140, damping: 22 }}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      {complete && <Check size={13} strokeWidth={2.6} className="habit-ring-check" />}
    </span>
  )
}
