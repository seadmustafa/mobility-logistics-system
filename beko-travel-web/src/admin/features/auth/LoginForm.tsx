import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTranslation } from "react-i18next";
import { Button } from "@admin/components/ui/Button";
import { Input } from "@admin/components/ui/Input";
import { Modal } from "@admin/components/ui/Modal";
import { errorMessage } from "@admin/utils/errors";
import { useAuth } from "./useAuth";

const schema = z.object({
  username: z.string().trim().min(1, "validation.required").max(50, "validation.tooLong"),
  password: z.string().min(1, "validation.required").max(128, "validation.tooLong"),
});
type LoginValues = z.infer<typeof schema>;

export function LoginForm({ onSuccess }: { onSuccess: () => void }) {
  const { t } = useTranslation(["auth", "common"]);
  const { login } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);
  const [forgotOpen, setForgotOpen] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(schema),
    defaultValues: { username: "", password: "" },
  });

  const onSubmit = async (values: LoginValues) => {
    setServerError(null);
    try {
      await login(values);
      onSuccess();
    } catch (error) {
      setServerError(errorMessage(error, t));
    }
  };

  const fieldError = (message?: string) => (message ? t(message, { ns: "common" }) : undefined);

  return (
    <form className="stack" onSubmit={handleSubmit(onSubmit)} noValidate>
      {serverError && (
        <div className="alert alert-danger" role="alert">
          {serverError}
        </div>
      )}
      <Input
        id="username"
        label={t("username")}
        autoComplete="username"
        autoFocus
        required
        error={fieldError(errors.username?.message)}
        {...register("username")}
      />
      <Input
        id="password"
        type="password"
        label={t("password")}
        autoComplete="current-password"
        required
        error={fieldError(errors.password?.message)}
        {...register("password")}
      />
      <Button type="submit" fullWidth loading={isSubmitting}>
        {t("login")}
      </Button>
      <button type="button" className="link-btn" onClick={() => setForgotOpen(true)}>
        {t("forgotPassword")}
      </button>
      <Modal
        open={forgotOpen}
        title={t("forgotPasswordTitle")}
        onClose={() => setForgotOpen(false)}
        size="sm"
      >
        <p>{t("forgotPasswordHelp")}</p>
      </Modal>
    </form>
  );
}
