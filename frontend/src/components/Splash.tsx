import { t } from '@/i18n'
import { shell } from '@/i18n/messages/shell'

/**
 * The first screen. The same markup stands in index.html, so the logo is there before
 * the scripts are and does not blink when React takes over. Styles are in index.css.
 */
export function Splash() {
  return (
    <div className="splash" role="status" aria-label={t(shell.loadingApp)}>
      <img src="/favicon.svg" alt="" width="56" height="56" />
      <span className="splash-name">LedgerLite</span>
      <span className="splash-line" />
    </div>
  )
}
