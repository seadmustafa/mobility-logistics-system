import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { Monitor, Moon, Sun } from "lucide-react";
import { useTranslation } from "react-i18next";
import { RadioGroup } from "@admin/components/forms/RadioGroup";
import { toast } from "@admin/components/feedback/toastStore";
import { Button } from "@admin/components/ui/Button";
import { Card } from "@admin/components/ui/Card";
import { Input } from "@admin/components/ui/Input";
import { useAuth } from "@admin/features/auth/useAuth";
import { userService } from "@admin/services/users/userService";
import { usePreferencesStore } from "@admin/stores/preferencesStore";
import { LANGUAGES, THEMES, type CurrentUser, type Language, type Theme } from "@admin/types/auth";
import { errorMessage } from "@admin/utils/errors";

/**
 * Persists the current local preferences to the profile (the local choice applies immediately).
 * Always sends the latest theme AND language from the store so serialized saves never overwrite each other.
 */
function useSavePreferences() {
  const { user, refreshUser } = useAuth();
  const { t } = useTranslation("settings");
  return useMutation({
    // Profile writes are serialized: the backend uses optimistic locking on the user row.
    scope: { id: "profile" },
    mutationFn: () => {
      const current = user as CurrentUser;
      const prefs = usePreferencesStore.getState();
      return userService.updateMe({
        firstName: current.firstName,
        lastName: current.lastName,
        email: current.email,
        preferredLanguage: prefs.language,
        preferredTheme: prefs.theme,
      });
    },
    onSuccess: () => {
      void refreshUser();
      toast.success(t("savedToast"));
    },
    onError: (error) => toast.error(errorMessage(error, t)),
  });
}

const ICONS = { LIGHT: <Sun size={16} />, DARK: <Moon size={16} />, SYSTEM: <Monitor size={16} /> };

export function AppearanceSection() {
  const { t } = useTranslation(["settings", "common"]);
  const theme = usePreferencesStore((s) => s.theme);
  const setTheme = usePreferencesStore((s) => s.setTheme);
  const save = useSavePreferences();
  return (
    <Card title={t("appearance")}>
      <RadioGroup<Theme>
        name="theme"
        legend={t("theme")}
        value={theme}
        onChange={(v) => {
          setTheme(v);
          save.mutate();
        }}
        options={THEMES.map((v) => ({ value: v, label: t(`common:themes.${v}`), icon: ICONS[v] }))}
      />
    </Card>
  );
}

export function LanguageSection() {
  const { t } = useTranslation(["settings", "common"]);
  const language = usePreferencesStore((s) => s.language);
  const setLanguage = usePreferencesStore((s) => s.setLanguage);
  const save = useSavePreferences();
  return (
    <Card title={t("language")}>
      <RadioGroup<Language>
        name="language"
        legend={t("languageLegend")}
        value={language}
        onChange={(v) => {
          setLanguage(v);
          save.mutate();
        }}
        options={LANGUAGES.map((v) => ({ value: v, label: t(`common:languages.${v}`) }))}
      />
    </Card>
  );
}

const profileSchema = z.object({
  firstName: z.string().trim().min(1, "validation.required").max(100, "validation.tooLong"),
  lastName: z.string().trim().min(1, "validation.required").max(100, "validation.tooLong"),
  email: z.email("validation.email").max(255, "validation.tooLong"),
});
type ProfileValues = z.infer<typeof profileSchema>;

export function ProfileSection({ user }: { user: CurrentUser }) {
  const { t } = useTranslation(["settings", "common"]);
  const { refreshUser } = useAuth();
  const language = usePreferencesStore((s) => s.language);
  const theme = usePreferencesStore((s) => s.theme);
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { firstName: user.firstName, lastName: user.lastName, email: user.email },
  });
  const err = (m?: string) => (m ? t(m, { ns: "common" }) : undefined);

  const onSubmit = async (values: ProfileValues) => {
    setServerError(null);
    try {
      const updated = await userService.updateMe({
        ...values,
        preferredLanguage: language,
        preferredTheme: theme,
      });
      reset({ firstName: updated.firstName, lastName: updated.lastName, email: updated.email });
      await refreshUser();
      toast.success(t("profileSaved"));
    } catch (error) {
      setServerError(errorMessage(error, t));
    }
  };

  return (
    <Card title={t("profile")} id="profile">
      <form className="stack" onSubmit={handleSubmit(onSubmit)} noValidate>
        {serverError && (
          <div className="alert alert-danger" role="alert">
            {serverError}
          </div>
        )}
        <div className="grid-2">
          <Input id="username" label={t("username")} value={user.username} readOnly disabled />
          <Input
            id="email"
            type="email"
            label={t("email")}
            required
            error={err(errors.email?.message)}
            {...register("email")}
          />
          <Input
            id="firstName"
            label={t("firstName")}
            required
            error={err(errors.firstName?.message)}
            {...register("firstName")}
          />
          <Input
            id="lastName"
            label={t("lastName")}
            required
            error={err(errors.lastName?.message)}
            {...register("lastName")}
          />
        </div>
        <div className="row">
          <Button type="submit" loading={isSubmitting} disabled={!isDirty}>
            {t("common:actions.save")}
          </Button>
          <Button variant="ghost" onClick={() => reset()} disabled={!isDirty || isSubmitting}>
            {t("common:actions.reset")}
          </Button>
        </div>
      </form>
    </Card>
  );
}

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "validation.required"),
    newPassword: z.string().min(8, "validation.passwordMin").max(128, "validation.tooLong"),
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "validation.passwordMatch",
  });
type PasswordValues = z.infer<typeof passwordSchema>;

export function SecuritySection() {
  const { t } = useTranslation(["settings", "common"]);
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });
  const err = (m?: string) => (m ? t(m, { ns: "common" }) : undefined);

  const onSubmit = async ({ currentPassword, newPassword }: PasswordValues) => {
    setServerError(null);
    try {
      await userService.changePassword({ currentPassword, newPassword });
      reset();
      toast.success(t("passwordChanged"));
    } catch (error) {
      setServerError(errorMessage(error, t));
    }
  };

  return (
    <Card title={t("security")}>
      <form className="stack" onSubmit={handleSubmit(onSubmit)} noValidate>
        {serverError && (
          <div className="alert alert-danger" role="alert">
            {serverError}
          </div>
        )}
        <div className="grid-2">
          <Input
            id="currentPassword"
            type="password"
            autoComplete="current-password"
            label={t("currentPassword")}
            required
            error={err(errors.currentPassword?.message)}
            {...register("currentPassword")}
          />
          <span className="hide-mobile" />
          <Input
            id="newPassword"
            type="password"
            autoComplete="new-password"
            label={t("newPassword")}
            hint={t("passwordHint")}
            required
            error={err(errors.newPassword?.message)}
            {...register("newPassword")}
          />
          <Input
            id="confirmPassword"
            type="password"
            autoComplete="new-password"
            label={t("confirmPassword")}
            required
            error={err(errors.confirmPassword?.message)}
            {...register("confirmPassword")}
          />
        </div>
        <div>
          <Button type="submit" loading={isSubmitting}>
            {t("changePassword")}
          </Button>
        </div>
      </form>
    </Card>
  );
}
