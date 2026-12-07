import clsx from "clsx";
import { useId, type HTMLAttributes, type ReactNode } from "react";

interface CardProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
  title?: ReactNode;
  actions?: ReactNode;
  as?: "section" | "article" | "div";
  padded?: boolean;
}

export function Card({
  title,
  actions,
  as: Tag = "section",
  padded = true,
  className,
  children,
  ...rest
}: CardProps) {
  // A titled card is a named landmark ("region") for assistive technology.
  const titleId = useId();
  return (
    <Tag
      className={clsx("card", padded && "card-padded", className)}
      aria-labelledby={title ? titleId : undefined}
      {...rest}
    >
      {(title || actions) && (
        <header className="card-header">
          {title && (
            <h2 className="card-title" id={titleId}>
              {title}
            </h2>
          )}
          {actions && <div className="row">{actions}</div>}
        </header>
      )}
      {children}
    </Tag>
  );
}
