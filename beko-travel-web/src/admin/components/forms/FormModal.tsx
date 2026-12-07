import type { FormEventHandler, ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@admin/components/ui/Button";
import { Modal } from "@admin/components/ui/Modal";

interface Props {
  open: boolean;
  title: string;
  onClose: () => void;
  onSubmit: FormEventHandler<HTMLFormElement>;
  submitting?: boolean;
  submitLabel?: string;
  error?: string | null;
  children: ReactNode;
  size?: "sm" | "md" | "lg";
}

/** Modal + form with a consistent footer (Cancel / Save), loading and server-error display. */
export function FormModal({
  open,
  title,
  onClose,
  onSubmit,
  submitting,
  submitLabel,
  error,
  children,
  size = "md",
}: Props) {
  const { t } = useTranslation();
  const formId = `form-${title.replace(/\W+/g, "-").toLowerCase()}`;
  return (
    <Modal
      open={open}
      title={title}
      onClose={onClose}
      size={size}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            {t("actions.cancel")}
          </Button>
          <Button type="submit" form={formId} loading={submitting}>
            {submitLabel ?? t("actions.save")}
          </Button>
        </>
      }
    >
      <form id={formId} className="stack" onSubmit={onSubmit} noValidate>
        {error && (
          <div className="alert alert-danger" role="alert">
            {error}
          </div>
        )}
        {children}
      </form>
    </Modal>
  );
}
