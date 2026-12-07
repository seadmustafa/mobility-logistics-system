import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Search } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@admin/components/ui/Button";
import { DatePicker, Input } from "@admin/components/ui/Input";
import { todayIso } from "@admin/utils/format";

const schema = z.object({
  origin: z.string().trim().max(100, "validation.tooLong"),
  destination: z.string().trim().max(100, "validation.tooLong"),
  date: z.string(),
  passengers: z
    .number({ error: "validation.passengersRange" })
    .int("validation.passengersRange")
    .min(1, "validation.passengersRange")
    .max(10, "validation.passengersRange"),
});

export type JourneySearchValues = z.infer<typeof schema>;

interface Props {
  defaultValues: JourneySearchValues;
  onSearch: (values: JourneySearchValues) => void;
  loading?: boolean;
}

export function JourneySearchForm({ defaultValues, onSearch, loading }: Props) {
  const { t } = useTranslation(["journeys", "common"]);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<JourneySearchValues>({ resolver: zodResolver(schema), defaultValues });
  const err = (m?: string) => (m ? t(m, { ns: "common" }) : undefined);

  return (
    <form
      className="search-form"
      onSubmit={handleSubmit(onSearch)}
      role="search"
      aria-label={t("searchTitle")}
    >
      <Input
        id="origin"
        label={t("from")}
        placeholder={t("fromPlaceholder")}
        autoComplete="off"
        error={err(errors.origin?.message)}
        {...register("origin")}
      />
      <Input
        id="destination"
        label={t("to")}
        placeholder={t("toPlaceholder")}
        autoComplete="off"
        error={err(errors.destination?.message)}
        {...register("destination")}
      />
      <DatePicker id="date" label={t("date")} min={todayIso()} {...register("date")} />
      <Input
        id="passengers"
        type="number"
        min={1}
        max={10}
        label={t("passengers")}
        error={err(errors.passengers?.message)}
        {...register("passengers", { valueAsNumber: true })}
      />
      <Button type="submit" icon={<Search size={16} />} loading={loading} className="search-submit">
        {t("search")}
      </Button>
    </form>
  );
}
