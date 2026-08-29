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
  {
    id: 2,
    question: "Что надеть и что взять",
    answers: [
      {
        id: "sun_cover",
        thought: "закрыть голову и плечи, пока солнце жёсткое",
        when: [
          { seasons: ["summer"], needsSide: ["shade_reading"] },
          { seasons: ["summer"], needsSide: ["uv_peak"] },
          { seasons: ["summer"], needsSide: ["harsh_sun"] },
        ],
        texts: [
          {
            ru: "Голову сегодня лучше чем-нибудь закрыть, а то напечёт за двадцать минут.",
            uk: "Голову варто чимось прикрити, бо за двадцять хвилин напече.",
            en: "Cover your head before you go out, or it will start aching in twenty minutes.",
          },
          {
            ru: "Одних очков сегодня мало.",
            uk: "Самих окулярів сьогодні замало.",
            en: "Sunglasses alone won't cut it today.",
          },
        ],
      },
      {
        id: "loose_fabric",
        thought: "ткань, которая не липнет в духоту",
        when: [{ seasons: ["summer"], needsSide: ["muggy"] }],
        texts: [
          {
            ru: "Синтетика прилипнет сразу, так что лучше надеть свободное и хлопковое.",
            uk: "Синтетика прилипне одразу, тож краще щось вільне й бавовняне.",
            en: "Synthetic fabric sticks straight away, so pick something loose and cotton.",
          },
          {
            ru: "Запасная футболка не помешает.",
            uk: "Запасна футболка не завадить.",
            en: "A spare t-shirt helps.",
          },
        ],
      },
      {
        id: "thin_soles",
        thought: "обувь на раскалённом асфальте",
        when: [{ seasons: ["summer"], sideModes: ["scorch"] }],
        texts: [
          {
            ru: "Асфальт раскалён так, что через тонкую подошву жжёт.",
            uk: "Асфальт розпечений так, що крізь тонку підошву пече.",
            en: "The tarmac is so hot it burns through thin soles.",
          },
          {
            ru: "Тонкая подошва не спасёт от горячего асфальта.",
            uk: "Тонка підошва від гарячого асфальту не врятує.",
            en: "Thin soles won't save you from hot tarmac.",
          },
        ],
      },
      {
        id: "rain_on_wind",
        thought: "под дождём на ветру решает не зонт, а одежда",
        when: [
          { seasons: ["summer"], sideModes: ["wet"], needsSide: ["windy"] },
        ],
        texts: [
          {
            ru: "Кепка под дождём хуже капюшона, потому что вода на ветру идёт в воротник.",
            uk: "Кепка під дощем гірша за капюшон, бо вітер жене воду за комір.",
            en: "A cap is worse than a hood in this rain, because the wind drives water down your collar.",
          },
          {
            ru: "Сандалии высохнут прямо на ногах, так что сегодня они удобнее кроссовок.",
            uk: "Сандалі висохнуть просто на ногах, тож сьогодні вони зручніші за кросівки.",
            en: "Sandals dry right on your feet, so they beat trainers today.",
          },
        ],
      },
      {
        id: "windbreaker",
        thought: "взять сверху то, что не продувается",
        when: [
          { seasons: ["summer"], sideModes: ["brisk"], needsSide: ["windy"] },
        ],
        texts: [
          {
            ru: "Ветер продувает насквозь, так что сверху нужна ветровка, а не футболка.",
            uk: "Вітер продуває наскрізь, тож зверху потрібна вітрівка, а не футболка.",
            en: "The wind cuts through everything, so you need a windbreaker on top, not a t-shirt.",
          },
          {
            ru: "Кофта пригодится и летом.",
            uk: "Кофта знадобиться і влітку.",
            en: "A jumper comes in handy even in summer.",
          },
        ],
      },
    ],
  },
];
