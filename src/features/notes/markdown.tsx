import type { ReactNode } from 'react'
import { useApp } from '../../store'

interface Block {
  kind: 'h1' | 'h2' | 'p' | 'ul' | 'ol' | 'check' | 'quote'
  text: string
  line: number
  checked?: boolean
}

const CHECK_RE = /^\s*[-*]\s+\[( |x|X)\]\s+(.*)$/
const BULLET_RE = /^\s*[-*]\s+(.*)$/
const ORDERED_RE = /^\s*\d+\.\s+(.*)$/

export function parseBlocks(body: string): Block[] {
  const blocks: Block[] = []
  body.split('\n').forEach((raw, index) => {
    const line = raw.trimEnd()
    if (!line.trim()) return
    const check = CHECK_RE.exec(line)
    if (check) {
      blocks.push({ kind: 'check', text: check[2], line: index, checked: check[1].toLowerCase() === 'x' })
      return
    }
    if (/^##\s+/.test(line)) {
      blocks.push({ kind: 'h2', text: line.replace(/^##\s+/, ''), line: index })
      return
    }
    if (/^#\s+/.test(line)) {
      blocks.push({ kind: 'h1', text: line.replace(/^#\s+/, ''), line: index })
      return
    }
    if (/^>\s+/.test(line)) {
      blocks.push({ kind: 'quote', text: line.replace(/^>\s+/, ''), line: index })
      return
    }
    if (BULLET_RE.test(line)) {
      blocks.push({ kind: 'ul', text: BULLET_RE.exec(line)?.[1] ?? '', line: index })
      return
    }
    if (ORDERED_RE.test(line)) {
      blocks.push({ kind: 'ol', text: ORDERED_RE.exec(line)?.[1] ?? '', line: index })
      return
    }
    blocks.push({ kind: 'p', text: line, line: index })
  })
  return blocks
}

export interface ChecklistItem {
  line: number
  text: string
  checked: boolean
}

export function checklistItems(body: string): ChecklistItem[] {
  return parseBlocks(body)
    .filter((block) => block.kind === 'check')
    .map((block) => ({ line: block.line, text: block.text, checked: Boolean(block.checked) }))
}

/** Toggles a checklist marker on a specific source line. */
export function toggleChecklistLine(body: string, line: number): string {
  const lines = body.split('\n')
  const target = lines[line]
  if (typeof target === 'undefined') return body
  if (/\[ \]/.test(target)) lines[line] = target.replace('[ ]', '[x]')
  else if (/\[[xX]\]/.test(target)) lines[line] = target.replace(/\[[xX]\]/, '[ ]')
  return lines.join('\n')
}

const INLINE_RE = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|#[\p{L}\p{N}_-]+)/gu

export function renderInline(text: string): ReactNode[] {
  return text.split(INLINE_RE).map((chunk, index) => {
    if (!chunk) return null
    if (chunk.startsWith('**') && chunk.endsWith('**')) {
      return <strong key={index}>{chunk.slice(2, -2)}</strong>
    }
    if (chunk.startsWith('*') && chunk.endsWith('*') && chunk.length > 2) {
      return <em key={index}>{chunk.slice(1, -1)}</em>
    }
    if (chunk.startsWith('`') && chunk.endsWith('`')) {
      return <code key={index}>{chunk.slice(1, -1)}</code>
    }
    if (chunk.startsWith('#') && chunk.length > 1) {
      return (
        <span key={index} className="inline-tag">
          {chunk}
        </span>
      )
    }
    return <span key={index}>{chunk}</span>
  })
}

interface NoteBodyProps {
  body: string
  compact?: boolean
  onToggleLine?: (line: number) => void
}

export function NoteBody({ body, compact = false, onToggleLine }: NoteBodyProps) {
  const { t } = useApp()
  const blocks = parseBlocks(body)
  const visible = compact ? blocks.slice(0, 5) : blocks

  if (blocks.length === 0) {
    return <p className="md-empty">{t('markdown.empty')}</p>
  }

  return (
    <div className={`md${compact ? ' md--compact' : ''}`}>
      {visible.map((block) => {
        if (block.kind === 'check') {
          return (
            <button
              key={block.line}
              type="button"
              className={`md-check${block.checked ? ' is-checked' : ''}`}
              onClick={(event) => {
                event.stopPropagation()
                onToggleLine?.(block.line)
              }}
              disabled={!onToggleLine}
            >
              <span className="md-check-box">{block.checked ? '✓' : ''}</span>
              <span className="md-check-text">{renderInline(block.text)}</span>
            </button>
          )
        }
        if (block.kind === 'h1' || block.kind === 'h2') {
          const Tag = block.kind === 'h1' ? 'h3' : 'h4'
          return (
            <Tag key={block.line} className={`md-heading md-heading--${block.kind}`}>
              {renderInline(block.text)}
            </Tag>
          )
        }
        if (block.kind === 'quote') {
          return (
            <blockquote key={block.line} className="md-quote">
              {renderInline(block.text)}
            </blockquote>
          )
        }
        if (block.kind === 'ul' || block.kind === 'ol') {
          return (
            <p key={block.line} className={`md-li md-li--${block.kind}`}>
              {block.kind === 'ol' ? <span className="md-marker">•</span> : <span className="md-marker" />}
              <span>{renderInline(block.text)}</span>
            </p>
          )
        }
        return (
          <p key={block.line} className="md-p">
            {renderInline(block.text)}
          </p>
        )
      })}
      {compact && blocks.length > visible.length && <span className="md-more">…</span>}
    </div>
  )
}
