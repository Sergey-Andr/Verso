#!/usr/bin/env bash
set -euo pipefail
if [ $# -ne 3 ]; then
  echo "usage: scripts/dayNote/fetch-data.sh <out dir> <start YYYY-MM-DD> <end YYYY-MM-DD>" >&2
  exit 1
fi
OUT="$1"
START="$2"
END="$3"
mkdir -p "$OUT"
declare -A C=(
  [klaipeda]="55.7033 21.1443"
  [vilnius]="54.6872 25.2797"
  [warsaw]="52.2297 21.0122"
  [lviv]="49.8397 24.0297"
  [kyiv]="50.4501 30.5234"
  [kharkiv]="49.9935 36.2304"
  [odesa]="46.4825 30.7233"
)
H="temperature_2m,apparent_temperature,relative_humidity_2m,dew_point_2m,wind_speed_10m,wind_direction_10m,wind_gusts_10m,weather_code,is_day,visibility,uv_index,cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high"
D="precipitation_sum,precipitation_hours,daylight_duration,sunshine_duration,weather_code"
A="european_aqi,pm2_5,pm10,alder_pollen,birch_pollen,grass_pollen,mugwort_pollen,ragweed_pollen"
for city in "${!C[@]}"; do
  read -r lat lon <<< "${C[$city]}"
  curl -sS --fail "https://historical-forecast-api.open-meteo.com/v1/forecast?latitude=$lat&longitude=$lon&start_date=$START&end_date=$END&hourly=$H&daily=$D&timezone=auto" -o "$OUT/$city.json"
  curl -sS --fail "https://air-quality-api.open-meteo.com/v1/air-quality?latitude=$lat&longitude=$lon&start_date=$START&end_date=$END&hourly=$A&timezone=auto" -o "$OUT/$city.air.json"
  curl -sS --fail "https://historical-forecast-api.open-meteo.com/v1/forecast?latitude=$lat&longitude=$lon&start_date=$START&end_date=$END&daily=precipitation_probability_mean&timezone=auto" -o "$OUT/$city.prob.json"
  echo "$city ok"
done
