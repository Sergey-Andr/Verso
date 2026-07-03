import { TFunction } from "i18next";

export const getUnitForMetric = (chosenMetric: string, t: TFunction) => {
  switch (chosenMetric) {
    case "temperature":
    case "feelsLike": {
      return "°C";
    }

    case "windSpeed": {
      return t("measures.km");
    }

    case "humidity":
    case "cloudCover": {
      return `%`;
    }

    case "uvIndex": {
      return null;
    }
  }
};
