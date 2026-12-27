import { useCallback, useState } from "react";
import { QrCode, Search } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@admin/components/ui/Button";
import { Input } from "@admin/components/ui/Input";
import { Modal } from "@admin/components/ui/Modal";
import { CameraScanner } from "./CameraScanner";

interface Props {
  onLookup: (value: string) => void;
  loading: boolean;
}

/**
 * Ticket or reservation number typed in, or "Scan QR": the device camera reads the ticket's QR code (a
 * USB/Bluetooth scanner typing into the field below works too). Scanning the printed QR code with any phone
 * camera also opens this page with the ticket looked up (?qr=…).
 */
export function CheckInForm({ onLookup, loading }: Props) {
  const { t } = useTranslation("checkin");
  const [value, setValue] = useState("");
  const [scanOpen, setScanOpen] = useState(false);
  const [scanValue, setScanValue] = useState("");
  const onScanned = useCallback(
    (text: string) => {
      setScanOpen(false);
      onLookup(text);
    },
    [onLookup],
  );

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
          {scanOpen && <CameraScanner onResult={onScanned} />}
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
