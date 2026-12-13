import { cx } from './cx'

export function BeatDots({ beats, active }: { beats: number; active: number }) {
  return (
    <div className="rd-beats" aria-hidden="true">
      {Array.from({ length: beats }, (_, i) => <span key={i} className={cx('rd-beat', active === i && 'rd-beat-on')} />)}
    </div>
  )
}
