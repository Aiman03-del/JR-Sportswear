"use client";
import type { JerseyStyle } from "./options";

export interface JerseyDesign {
  style: JerseyStyle;
  collar: string;
  customerName: string;
  number: string;
  frontText: string;
  logoUrl: string;
}

/** Live SVG jersey preview (front/back). Pure presentation component. */
export function JerseyPreview({ design, side }: { design: JerseyDesign; side: "front" | "back" }) {
  const { style } = design;
  const name = (design.customerName || "YOUR NAME").toUpperCase().slice(0, 14);
  const num = design.number || "10";
  return (
    <svg viewBox="0 0 400 400" role="img" aria-label={`Custom jersey ${side} preview`}
      className="mx-auto w-full max-w-[420px] drop-shadow-2xl">
      <defs>
        <linearGradient id="jr-shade" x1="0" x2="1">
          <stop offset="0" stopColor="#000" stopOpacity=".18" />
          <stop offset=".25" stopColor="#fff" stopOpacity=".14" />
          <stop offset=".55" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".22" />
        </linearGradient>
      </defs>
      {/* sleeves */}
      <path d="M118 78 L52 118 L84 196 L122 176 Z" fill={style.sleeve} stroke="#00000033" />
      <path d="M282 78 L348 118 L316 196 L278 176 Z" fill={style.sleeve} stroke="#00000033" />
      <path d="M62 176 L84 196 L122 176 L116 158 L74 176 Z" fill={style.trim} />
      <path d="M338 176 L316 196 L278 176 L284 158 L326 176 Z" fill={style.trim} />
      {/* body */}
      <path d="M118 72 Q200 98 282 72 L284 340 Q200 354 116 340 Z" fill={style.body} stroke="#00000033" />
      <path d="M118 72 Q200 98 282 72 L284 340 Q200 354 116 340 Z" fill="url(#jr-shade)" />
      {/* diagonal slash accents */}
      <path d="M116 300 L284 238 L284 262 L116 324 Z" fill={style.trim} opacity=".85" />
      <path d="M116 326 L284 264 L284 276 L116 338 Z" fill="#dd1c77" opacity=".7" />
      {/* collar */}
      {design.collar === "v-neck" ? (
        <path d="M168 74 L200 118 L232 74 L218 68 L200 96 L182 68 Z" fill={style.trim} />
      ) : design.collar === "polo" ? (
        <>
          <path d="M164 70 L200 96 L236 70 L224 58 L200 78 L176 58 Z" fill={style.trim} />
          <rect x="194" y="92" width="12" height="42" rx="3" fill={style.trim} opacity=".9" />
        </>
      ) : (
        <path d="M164 70 Q200 98 236 70 L228 58 Q200 80 172 58 Z" fill={style.trim} />
      )}
      {side === "front" ? (
        <>
          {design.logoUrl ? (
            <image href={design.logoUrl} x="150" y="128" width="100" height="100" preserveAspectRatio="xMidYMid meet" />
          ) : (
            <text x="200" y="185" textAnchor="middle" fontFamily="Archivo, sans-serif" fontWeight="900"
              fontStyle="italic" fontSize="34" fill={style.text}>JR</text>
          )}
          <text x="200" y="252" textAnchor="middle" fontFamily="Archivo, sans-serif" fontWeight="800"
            fontStyle="italic" fontSize="21" letterSpacing="2" fill={style.text}>
            {(design.frontText || "JR SPORTSWEAR").toUpperCase().slice(0, 18)}
          </text>
          <text x="252" y="150" textAnchor="middle" fontFamily="Archivo, sans-serif" fontWeight="900"
            fontStyle="italic" fontSize="26" fill={style.trim}>{num}</text>
        </>
      ) : (
        <>
          <text x="200" y="150" textAnchor="middle" fontFamily="Archivo, sans-serif" fontWeight="900"
            fontStyle="italic" fontSize={name.length > 10 ? 25 : 31} letterSpacing="3" fill={style.text}>{name}</text>
          <text x="200" y="268" textAnchor="middle" fontFamily="Archivo, sans-serif" fontWeight="900"
            fontStyle="italic" fontSize="118" fill={style.text} stroke={style.trim} strokeWidth="2">{num}</text>
        </>
      )}
    </svg>
  );
}
