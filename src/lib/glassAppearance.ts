export const GLASS_TINT_KEY = "saveloop.glassTint";
export const GLASS_SOLID_KEY = "saveloop.glassSolid";
export const GLASS_LITE_KEY = "saveloop.glassLite";
export const GLASS_LITE_AUTO_KEY = "saveloop.glassLiteAuto";
export const THEME_KEY = "saveloop.theme";
export const GLASS_TINT_MIN = 40;
export const GLASS_TINT_MAX = 100;
export const GLASS_TINT_DEFAULT = 50;

export type Rgb = readonly [number, number, number];
export interface Rgba {
  rgb: Rgb;
  alpha: number;
}
export type TintStops = readonly [Rgba, Rgba, Rgba];

export const GLASS_TINT_STOPS = {
  lightTint: [
    { rgb: [255, 255, 255], alpha: 0.5 },
    { rgb: [255, 255, 255], alpha: 0.9 },
    { rgb: [255, 255, 255], alpha: 1 },
  ],
  lightDeep: [
    { rgb: [255, 255, 255], alpha: 0.18 },
    { rgb: [255, 255, 255], alpha: 0.6 },
    { rgb: [242, 249, 245], alpha: 0.86 },
  ],
  darkTint: [
    { rgb: [66, 120, 112], alpha: 0.14 },
    { rgb: [80, 150, 140], alpha: 0.34 },
    { rgb: [34, 86, 78], alpha: 0.68 },
  ],
  darkDeep: [
    { rgb: [8, 32, 36], alpha: 0.22 },
    { rgb: [8, 32, 36], alpha: 0.55 },
    { rgb: [5, 18, 20], alpha: 0.88 },
  ],
} as const satisfies Record<string, TintStops>;

export function clampGlassTint(value: number): number {
  if (!Number.isFinite(value)) return GLASS_TINT_DEFAULT;
  return Math.min(GLASS_TINT_MAX, Math.max(GLASS_TINT_MIN, value));
}

export function toneLabel(value: number): "Clear" | "Regular" | "Tinted" {
  if (value < 50) return "Clear";
  if (value < 80) return "Regular";
  return "Tinted";
}

export function tintCss(stops: TintStops, value: number): string {
  const clamped = clampGlassTint(value);
  const t = clamped / 100;
  const [a, b, factor] = t <= 0.5 ? [stops[0], stops[1], t * 2] : [stops[1], stops[2], (t - 0.5) * 2];
  const rgb = a.rgb.map((channel, index) => Math.round(channel + (b.rgb[index] - channel) * factor));
  const alpha = a.alpha + (b.alpha - a.alpha) * factor;
  return `rgba(${rgb.join(", ")}, ${alpha.toFixed(3)})`;
}

export const GLASS_INIT_SCRIPT = `(function(){try{var stops=${JSON.stringify(GLASS_TINT_STOPS)};var s=localStorage.getItem("${GLASS_TINT_KEY}");var v=s===null?${GLASS_TINT_DEFAULT}:Number(s);if(!isFinite(v))v=${GLASS_TINT_DEFAULT};v=Math.min(${GLASS_TINT_MAX},Math.max(${GLASS_TINT_MIN},v));function mix(st){var t=v/100;var a=t<=0.5?st[0]:st[1];var b=t<=0.5?st[1]:st[2];var f=t<=0.5?t*2:(t-0.5)*2;var rgb=[];for(var i=0;i<3;i++){rgb.push(Math.round(a.rgb[i]+(b.rgb[i]-a.rgb[i])*f));}var alpha=a.alpha+(b.alpha-a.alpha)*f;return "rgba("+rgb.join(", ")+", "+alpha.toFixed(3)+")";}var root=document.documentElement;var storedTheme=null;try{storedTheme=localStorage.getItem("${THEME_KEY}");}catch(e){}var systemDark=window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches;var dark=storedTheme==="dark"||(storedTheme!=="light"&&systemDark);root.dataset.theme=dark?"dark":"light";root.style.colorScheme=dark?"dark":"light";root.style.setProperty("--lq-tint",mix(dark?stops.darkTint:stops.lightTint));root.style.setProperty("--lq-tint-deep",mix(dark?stops.darkDeep:stops.lightDeep));var solid=localStorage.getItem("${GLASS_SOLID_KEY}")==="1";if(solid)root.dataset.glassSolid="true";var manual=localStorage.getItem("${GLASS_LITE_KEY}");var autoLite=localStorage.getItem("${GLASS_LITE_AUTO_KEY}")==="1";var lowEnd=false;try{var ua=navigator.userAgent||"";var android=/Android/i.test(ua);var mem=typeof navigator.deviceMemory==="number"?navigator.deviceMemory:undefined;var cores=typeof navigator.hardwareConcurrency==="number"?navigator.hardwareConcurrency:undefined;var conn=navigator.connection||navigator.mozConnection||navigator.webkitConnection;lowEnd=android&&(autoLite||(conn&&(conn.saveData===true||conn.effectiveType==="slow-2g"||conn.effectiveType==="2g"))||(mem!==undefined&&mem<=4)||(cores!==undefined&&cores<=4)||(mem===undefined&&cores!==undefined&&cores<=6));}catch(e){}var lite=manual==="1"||solid||(manual!=="0"&&lowEnd);if(lite){root.dataset.glassLite="true";try{var proto=HTMLCanvasElement.prototype;if(!proto.__saveloopLite){proto.__saveloopLite=true;var orig=proto.getContext;proto.getContext=function(type){if(type==="webgl2"||type==="experimental-webgl2")return null;return orig.apply(this,arguments);};}}catch(e){}}}catch(e){}})();`;
