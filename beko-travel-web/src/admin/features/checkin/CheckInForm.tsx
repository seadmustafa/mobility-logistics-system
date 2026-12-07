import { useState } from "react";
import { QrCode, Search } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@admin/components/ui/Button";
import { Input } from "@admin/components/ui/Input";
import { Modal } from "@admin/components/ui/Modal";

interface Props {
  onLookup: (value: string) => void;
  loading: boolean;
}

/**
 * Manual entry today. "Scan QR" accepts the scanned text (from a USB/Bluetooth scanner acting as a keyboard);
 * a camera scanner can later plug in here by calling onLookup with the decoded payload.
 */
export function CheckInForm({ onLookup, loading }: Props) {
  const { t } = useTranslation("checkin");
  const [value, setValue] = useState("");
  const [scanOpen, setScanOpen] = useState(false);
  const [scanValue, setScanValue] = useState("");

  return (
    <>
      <form
        className="checkin-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (value.trim()) onLookup(value);
        }}
      >
        <Input
          id="checkin-input"
          label={t("inputLabel")}
          hint={t("inputHint")}
          value={value}
          autoComplete="off"
          autoFocus
          onChange={(e) => setValue(e.target.value)}
        />
        <div className="row">
          <Button
            type="submit"
            icon={<Search size={16} />}
            loading={loading}
            disabled={!value.trim()}
          >
            {t("search")}
          </Button>
          <span className="muted">{t("or")}</span>
          <Button variant="secondary" icon={<QrCode size={16} />} onClick={() => setScanOpen(true)}>
            {t("scanQr")}
          </Button>
        </div>
      </form>
      <Modal open={scanOpen} title={t("scanQr")} onClose={() => setScanOpen(false)} size="sm">
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            if (!scanValue.trim()) return;
            setScanOpen(false);
            onLookup(scanValue);
            setScanValue("");
          }}
        >
          <p className="muted">{t("scanHelp")}</p>
          <Input
            id="qr-input"
            label={t("qrPayload")}
            value={scanValue}
            autoFocus
            onChange={(e) => setScanValue(e.target.value)}
          />
          <Button type="submit" disabled={!scanValue.trim()}>
            {t("search")}
          </Button>
        </form>
      </Modal>
    </>
  );
}
