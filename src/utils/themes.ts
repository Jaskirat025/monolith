import type { MessageKey } from '../i18n'
import type { ThemeId } from './storage'

export const THEMES: Array<{
  id: ThemeId
  nameKey: MessageKey
  detailKey: MessageKey
  swatch: string
}> = [
  {
    id: 'emerald',
    nameKey: 'theme.emerald.name',
    detailKey: 'theme.emerald.detail',
    swatch: '#122421',
  },
  {
    id: 'oled',
    nameKey: 'theme.oled.name',
    detailKey: 'theme.oled.detail',
    swatch: '#0D0F0E',
  },
]
