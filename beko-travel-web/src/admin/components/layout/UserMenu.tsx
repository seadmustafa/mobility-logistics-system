import { LogOut, Settings, UserRound } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { Dropdown } from "@admin/components/ui/Dropdown";
import { PATHS } from "@admin/constants/routes";
import { useAuth } from "@admin/features/auth/useAuth";

export function UserMenu() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  if (!user) return null;
  const initials = `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase();
  return (
    <Dropdown
      triggerLabel={t("header.userMenu", { name: user.username })}
      trigger={
        <>
          <span className="avatar" aria-hidden="true">
            {initials}
          </span>
          <span className="hide-mobile">{user.firstName}</span>
        </>
      }
      items={[
        {
          key: "profile",
          label: t("header.profile"),
          icon: <UserRound size={16} />,
          onSelect: () => navigate(`${PATHS.settings}#profile`),
        },
        {
          key: "settings",
          label: t("nav.settings"),
          icon: <Settings size={16} />,
          onSelect: () => navigate(PATHS.settings),
        },
        {
          key: "logout",
          label: t("nav.logout"),
          icon: <LogOut size={16} />,
          onSelect: () => {
            void logout().then(() => navigate(PATHS.login, { replace: true }));
          },
        },
      ]}
    />
  );
}
