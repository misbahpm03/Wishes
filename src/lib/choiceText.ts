import { MODE_CHOICES } from "../data/content";
import type {
  AppLang,
  ChoiceOptionDef,
  CustomChoiceDef,
  NoteMode,
} from "../types";

/**
 * Resolves choice option text for the active language while preserving genuine
 * user-customized text. If an override equals the built-in default from either
 * language (for example from a note created before header language sync), it
 * cleanly renders the active language's built-in translation instead.
 */
function pickLocalizedField(
  overrideVal: string | undefined,
  enDefault: string,
  bnDefault: string,
  lang: AppLang,
): string {
  const trimmed = overrideVal?.trim();
  const activeDefault = lang === "bn" ? bnDefault : enDefault;
  if (!trimmed) return activeDefault;
  if (trimmed === enDefault.trim() || trimmed === bnDefault.trim()) {
    return activeDefault;
  }
  return trimmed;
}

export function resolveChoiceOptions(
  mode: NoteMode,
  lang: AppLang,
  customChoices?: CustomChoiceDef[],
): ChoiceOptionDef[] {
  return MODE_CHOICES[mode].map((base) => {
    const override = customChoices?.find((c) => c.id === base.id);
    if (!override) return base;

    const title = pickLocalizedField(
      override.title,
      base.titleEn,
      base.titleBn,
      lang,
    );
    const subtitle = pickLocalizedField(
      override.subtitle,
      base.subtitleEn,
      base.subtitleBn,
      lang,
    );
    const description = pickLocalizedField(
      override.description,
      base.descriptionEn,
      base.descriptionBn,
      lang,
    );
    const tabLabel = pickLocalizedField(
      override.tabLabel,
      base.tabEn,
      base.tabBn,
      lang,
    );

    return {
      ...base,
      titleEn: title,
      titleBn: title,
      subtitleEn: subtitle,
      subtitleBn: subtitle,
      descriptionEn: description,
      descriptionBn: description,
      tabEn: tabLabel,
      tabBn: tabLabel,
    };
  });
}
