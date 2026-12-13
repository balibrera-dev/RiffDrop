import type { ButtonHTMLAttributes } from 'react'
import { cx } from './cx'
import { Icon, type IconName } from './Icon'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary'
  icon?: IconName
}

export function Button({ variant = 'secondary', icon, className, children, ...rest }: ButtonProps) {
  return (
    <button type="button" {...rest} className={cx('rd-btn', `rd-btn-${variant}`, className)}>
      {icon ? <Icon name={icon} size={18} /> : null}
      {children}
    </button>
  )
}

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: IconName
  label: string
  round?: boolean
}

export function IconButton({ icon, label, round, className, ...rest }: IconButtonProps) {
  return (
    <button type="button" {...rest} aria-label={label} title={label}
      className={cx('rd-iconbtn', round && 'rd-iconbtn-round', className)}>
      <Icon name={icon} />
    </button>
  )
}
