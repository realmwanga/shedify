<?php
/* Areas: postal areas (first three characters of a postal code) and towns.
   GOOGLE_PLACES are the location IDs Google Ads adds to our ad links (&loc=...), from Google Ads, December 30, 2026. */
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === '_places.php') { http_response_code(404); exit; }

const GOOGLE_PLACES = [
  9001171 => 'R0A',
  9001172 => 'R0C',
  9001173 => 'R0E',
  9001174 => 'R0G',
  9001180 => 'R1A',
  9001181 => 'R1B',
  9068863 => 'R1C',
  9001182 => 'R1N',
  9001183 => 'R2C',
  9001184 => 'R2E',
  9001185 => 'R2G',
  9001186 => 'R2H',
  9001187 => 'R2J',
  9001188 => 'R2K',
  9001189 => 'R2L',
  9001190 => 'R2M',
  9001191 => 'R2N',
  9001192 => 'R2P',
  9001193 => 'R2R',
  9001194 => 'R2V',
  9001195 => 'R2W',
  9001196 => 'R2X',
  9001197 => 'R2Y',
  9001198 => 'R3A',
  9001199 => 'R3B',
  9001200 => 'R3C',
  9001201 => 'R3E',
  9001202 => 'R3G',
  9001203 => 'R3H',
  9001204 => 'R3J',
  9001205 => 'R3K',
  9001206 => 'R3L',
  9001207 => 'R3M',
  9001208 => 'R3N',
  9001209 => 'R3P',
  9001210 => 'R3R',
  9001211 => 'R3S',
  9001212 => 'R3T',
  9001213 => 'R3V',
  9001214 => 'R3W',
  9001215 => 'R3X',
  9001216 => 'R3Y',
  9001217 => 'R4A',
  9001218 => 'R4H',
  9001219 => 'R4J',
  9001220 => 'R4K',
  9001222 => 'R5A',
  9001223 => 'R5G',
  9001224 => 'R5H',
  9001226 => 'R6W',
  1002045 => 'Winnipeg',
  9239338 => 'Winnipeg area',
  1002026 => 'Selkirk',
  1002034 => 'Stonewall',
  1001998 => 'Gimli',
  1001980 => 'Arborg',
  1002038 => 'Teulon',
  9258735 => 'Winnipeg Beach',
  9207806 => 'Oakbank',
  1001983 => 'Beausejour',
  1002004 => 'Lorette',
  1002017 => 'Niverville',
  1002033 => 'Steinbach',
  1002023 => 'Portage la Prairie',
  1002044 => 'Winkler',
  1002012 => 'Morden',
  20115 => 'Manitoba, town unknown',
];
const PLACE_VAGUE = ['Winnipeg area', 'Manitoba, town unknown'];

/* "R3C" out of "R3C 1A5" or "Winnipeg r3c1a5"; blank if there is no Canadian postal code in it. */
function find_postal_area(string $t): string {
  return preg_match('/(?<![A-Z0-9])([ABCEGHJ-NPRSTVXY]\d[ABCEGHJ-NPRSTV-Z])(?![A-Z0-9])/', strtoupper($t), $m)
    || preg_match('/(?<![A-Z0-9])([ABCEGHJ-NPRSTVXY]\d[ABCEGHJ-NPRSTV-Z])\d[A-Z]\d(?![A-Z0-9])/', strtoupper($t), $m) ? $m[1] : '';
}
/* A town we know, out of whatever was typed ("near selkirk, mb" gives "Selkirk"). */
function find_town(string $t): string {
  $towns = array_diff(array_filter(GOOGLE_PLACES, fn($n) => !preg_match('/\d/', $n)), PLACE_VAGUE);
  usort($towns, fn($a, $b) => strlen($b) - strlen($a)); // "Winnipeg Beach" before "Winnipeg"
  foreach ($towns as $n) if (preg_match('/\b' . preg_quote($n, '/') . '\b/i', $t)) return $n;
  return '';
}
/* What someone typed: the postal area, else a known town. */
function typed_area(string $postal, string $town): string { return find_postal_area($postal) ?: find_postal_area($town) ?: find_town($town); }
/* The place Google said the ad was tapped from. */
function ad_area($id): string { $id = (string) $id; return $id === '' ? '' : (GOOGLE_PLACES[(int) $id] ?? 'Other'); }
