import clsx from 'clsx';
import type { HTMLAttributes, ReactNode } from 'react';

interface CardProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  title?: ReactNode;
  actions?: ReactNode;
  as?: 'section' | 'article' | 'div';
  padded?: boolean;
}

export function Card({
  title,
  actions,
  as: Tag = 'section',
  padded = true,
  className,
  children,
  ...rest
}: CardProps) {
  return (
    <Tag className={clsx('card', padded && 'card-padded', className)} {...rest}>
      {(title || actions) && (
        <header className="card-header">
          {title && <h2 className="card-title">{title}</h2>}
          {actions && <div className="row">{actions}</div>}
        </header>
      )}
      {children}
    </Tag>
  );
}
