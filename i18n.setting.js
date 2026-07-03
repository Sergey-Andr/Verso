export const fallbackLng = "uk";
export const languages = [fallbackLng, "ru", "en"];

export function getOptions(lng = fallbackLng) {
  return {
    supportedLngs: languages,
    fallbackLng,
    lng,
    initImmediate: false,
  };
}
