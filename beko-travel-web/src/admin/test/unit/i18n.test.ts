import { resources } from "@admin/i18n/resources";

function flatten(obj: object, prefix = ""): string[] {
  return Object.entries(obj).flatMap(([key, value]) =>
    typeof value === "object" && value !== null
      ? flatten(value as object, `${prefix}${key}.`)
      : [`${prefix}${key}`],
  );
}

describe("translations", () => {
  const languages = Object.keys(resources) as (keyof typeof resources)[];
  const namespaces = Object.keys(resources.en) as (keyof typeof resources.en)[];

  it.each(namespaces)('every language defines the same keys in "%s"', (ns) => {
    const reference = flatten(resources.en[ns]).sort();
    for (const lng of languages) {
      expect(flatten(resources[lng][ns]).sort()).toEqual(reference);
    }
  });

  it("has no empty strings", () => {
    for (const lng of languages) {
      for (const ns of namespaces) {
        const walk = (o: object): void =>
          Object.values(o).forEach((v) =>
            typeof v === "string" ? expect(v.trim()).not.toBe("") : walk(v as object),
          );
        walk(resources[lng][ns]);
      }
    }
  });
});
