import { SegmentedControl, SegmentedControlItem } from '@linkly/ui/web/segmented-control'
import { setTheme, useTheme, type Theme } from '@/lib/theme'
import { SettingRow } from './setting-row'

const THEMES: { value: Theme; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
]

export function GeneralSettings() {
  const theme = useTheme()
  return (
    <SettingRow title="Theme" description="On this device.">
      <SegmentedControl<Theme>
        aria-label="Theme"
        value={theme}
        onValueChange={(value) => value && setTheme(value)}
      >
        {THEMES.map(({ value, label }) => (
          <SegmentedControlItem key={value} value={value}>
            {label}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
    </SettingRow>
  )
}
