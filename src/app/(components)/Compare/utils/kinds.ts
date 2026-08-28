import type { DayEventId } from "@/app/(components)/Compare/utils/dayEvents";
import type {
  Season,
  SideMode,
} from "@/app/(components)/Compare/utils/sideMode";

export type KindText = { uk: string; ru: string; en: string };

export type KindCondition = {
  seasons?: Season[];
  sideModes?: SideMode[];
  needsSide?: DayEventId[];
};

export type KindAnswer = {
  id: string;
  thought: string;
  when: KindCondition[];
  texts: KindText[];
};

export type Kind = {
  id: number;
  question: string;
  answers: KindAnswer[];
};

export const KINDS: Kind[] = [
  {
    id: 1,
    question: "Что со мной будет, если выйти как есть",
    answers: [
      {
        id: "burn",
        thought: "сгоришь, даже если небо не чистое",
        when: [
          { seasons: ["summer"], needsSide: ["uv_peak"] },
          { seasons: ["summer"], needsSide: ["harsh_sun"] },
        ],
        texts: [
          {
            ru: "Плечи сгорят за полчаса, даже если облачно.",
            uk: "Плечі згорять за пів години, навіть якщо хмарно.",
            en: "Your shoulders will burn in half an hour, even if it's cloudy.",
          },
          {
            ru: "Солнце пробивает облака, так что обгореть можно и в пасмурный день.",
            uk: "Сонце пробиває хмари, тож обгориш і в похмурий день.",
            en: "The sun gets through the clouds, so you can burn on a grey day.",
          },
        ],
      },
      {
        id: "headache",
        thought: "от духоты заболит голова",
        when: [{ seasons: ["summer"], needsSide: ["muggy"] }],
        texts: [
          {
            ru: "От духоты голова заболит минут через двадцать.",
            uk: "Від задухи голова розболиться хвилин за двадцять.",
            en: "This kind of air will give you a headache in twenty minutes.",
          },
          {
            ru: "Воздух стоит, что аж дышать тяжело.",
            uk: "Повітря стоїть так, що дихати важко.",
            en: "The air is so still it's hard to breathe.",
          },
        ],
      },
      {
        id: "sweat",
        thought: "вспотеешь сразу",
        when: [
          { seasons: ["summer"], needsSide: ["heat_peak"] },
          { seasons: ["summer"], sideModes: ["scorch"] },
        ],
        texts: [
          {
            ru: "За пару минут на солнце будешь весь мокрый.",
            uk: "Пару хвилин на сонці — і будеш весь мокрий.",
            en: "Two minutes in the sun and you'll be soaked in sweat.",
          },
          {
            ru: "Футболка прилипнет к телу.",
            uk: "Футболка прилипне до тіла.",
            en: "Your shirt will stick to you.",
          },
        ],
      },
      {
        id: "wet_feet",
        thought: "зонт не спасёт, промокнут ноги",
        when: [
          { seasons: ["summer"], needsSide: ["drizzle", "windy"] },
          { seasons: ["summer"], needsSide: ["heavy_rain", "windy"] },
        ],
        texts: [
          {
            ru: "Дождь идёт под углом, так что зонт не спасёт — ноги всё равно промокнут.",
            uk: "Дощ іде під кутом, тож парасолька не врятує — ноги все одно промокнуть.",
            en: "The rain's coming at an angle, so an umbrella won't help — your feet get wet anyway.",
          },
          {
            ru: "Промокнешь за пару минут.",
            uk: "Промокнеш за пару хвилин.",
            en: "You'll be soaked in two minutes.",
          },
        ],
      },
      {
        id: "cold_in_tee",
        thought: "в футболке замёрзнешь, особенно в тени",
        when: [
          { seasons: ["summer"], sideModes: ["brisk"], needsSide: ["windy"] },
        ],
        texts: [
          {
            ru: "Солнце вроде светит, но ветер холодный, в тени будет холодно.",
            uk: "Сонце ніби світить, але вітер холодний, у тіні буде холодно.",
            en: "The sun's out, but the wind is cold, and you'll freeze in the shade.",
          },
          {
            ru: "В футболке замёрзнешь.",
            uk: "У футболці замерзнеш.",
            en: "A t-shirt won't be enough.",
          },
        ],
      },
    ],
  },
];
