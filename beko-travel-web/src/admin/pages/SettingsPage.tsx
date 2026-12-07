import { LogOut } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { PageHeader } from "@admin/components/common/PageHeader";
import { Button } from "@admin/components/ui/Button";
import { PATHS } from "@admin/constants/routes";
import { useAuth } from "@admin/features/auth/useAuth";
import {
  AppearanceSection,
  LanguageSection,
  ProfileSection,
  SecuritySection,
} from "@admin/features/settings/SettingsSections";

export default function SettingsPage() {
  const { t } = useTranslation(["settings", "common"]);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  if (!user) return null;
  return (
    <div className="stack">
      <PageHeader
        title={t("title")}
        actions={
          <Button
            variant="secondary"
            icon={<LogOut size={16} />}
            onClick={() => void logout().then(() => navigate(PATHS.login, { replace: true }))}
          >
            {t("common:nav.logout")}
          </Button>
        }
      />
      <div className="grid-2">
        <AppearanceSection />
        <LanguageSection />
      </div>
      <ProfileSection key={user.id} user={user} />
      <SecuritySection />
    </div>
  );
}
