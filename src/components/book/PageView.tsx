import type { CSSProperties } from "react";
import { OrnamentIcon, Flower } from "@/components/site/Ornaments";
import { fontFamily, type NotebookWithPages, type Theme } from "@/lib/notebook-types";
import type { Side } from "./sides";

export type ImageResolver = (path: string | null) => string | null;

type Props = { side: Side; notebook: NotebookWithPages; resolve: ImageResolver };

const fill: CSSProperties = { position: "absolute", inset: 0 };

function textureStyle(theme: Theme, accent: string): CSSProperties {
  switch (theme.texture) {
    case "vintage":
      return {
        backgroundImage: `radial-gradient(ellipse at center, transparent 50%, color-mix(in srgb, ${accent} 26%, transparent) 100%)`,
      };
    case "lined":
      return {
        backgroundImage: `repeating-linear-gradient(to bottom, transparent 0, transparent calc(6.4cqw - 1px), color-mix(in srgb, ${accent} 32%, transparent) calc(6.4cqw - 1px), color-mix(in srgb, ${accent} 32%, transparent) 6.4cqw)`,
        backgroundPosition: "0 12cqw",
      };
    default:
      return {};
  }
}

function titleSize(title: string, big: number): string {
  const n = title.length;
  const k = n > 34 ? 0.55 : n > 22 ? 0.7 : n > 14 ? 0.85 : 1;
  return `${big * k}cqw`;
}

function Cover({ notebook, resolve }: Omit<Props, "side">) {
  const t = notebook.theme;
  const img = resolve(notebook.coverImagePath);
  const rtl = notebook.language === "ar";
  const titleFont = fontFamily(t.titleFont, notebook.language);
  const bodyFont = fontFamily(t.bodyFont, notebook.language);
  const title = (
    <div style={{ fontFamily: titleFont, fontSize: titleSize(notebook.title, 11), lineHeight: 1.15, color: t.coverTextColor }}>
      {notebook.title}
    </div>
  );
  const subtitle = notebook.subtitle ? (
    <div style={{ fontFamily: bodyFont, fontSize: "3.4cqw", letterSpacing: rtl ? 0 : "0.12em", color: t.coverTextColor, opacity: 0.85 }}>
      {notebook.subtitle}
    </div>
  ) : null;
  const border = (
    <>
      <div style={{ ...fill, inset: "3.5cqw", border: `0.35cqw solid ${t.coverAccent}`, borderRadius: "1.5cqw", pointerEvents: "none" }} />
      <div style={{ ...fill, inset: "5cqw", border: `0.15cqw solid ${t.coverAccent}`, borderRadius: "1cqw", opacity: 0.7, pointerEvents: "none" }} />
    </>
  );
  const base: CSSProperties = {
    ...fill,
    background: `linear-gradient(155deg, ${t.coverColor}, ${t.coverColor2})`,
    textAlign: "center",
    direction: rtl ? "rtl" : "ltr",
  };

  if (img && t.coverStyle === "full") {
    return (
      <div style={base}>
        <img src={img} alt="" style={{ ...fill, width: "100%", height: "100%", objectFit: "cover" }} />
        <div style={{ ...fill, background: `linear-gradient(to top, ${t.coverColor2} 4%, color-mix(in srgb, ${t.coverColor2} 75%, transparent) 26%, transparent 55%)` }} />
        <div style={{ position: "absolute", left: "9cqw", right: "9cqw", bottom: "11cqw", display: "grid", gap: "2cqw" }}>
          {title}
          {subtitle}
        </div>
        {border}
      </div>
    );
  }
  if (img && t.coverStyle === "ribbon") {
    return (
      <div style={base}>
        <img src={img} alt="" style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "64%", objectFit: "cover" }} />
        <div style={{ position: "absolute", top: "62%", left: 0, right: 0, height: "1.2cqw", background: t.coverAccent }} />
        <OrnamentIcon kind={t.ornament} style={{ position: "absolute", top: "56%", left: "41cqw", width: "18cqw", height: "16cqw", color: t.coverAccent }} />
        <div style={{ position: "absolute", left: "9cqw", right: "9cqw", top: "72%", bottom: "8cqw", display: "grid", alignContent: "center", gap: "2cqw" }}>
          {title}
          {subtitle}
        </div>
        {border}
      </div>
    );
  }
  return (
    <div style={{ ...base, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "4cqw", padding: "11cqw 10cqw" }}>
      {title}
      <div
        style={{
          width: "54cqw",
          height: "68cqw",
          flexShrink: 0,
          borderRadius: "50% 50% 4cqw 4cqw / 38% 38% 4cqw 4cqw",
          border: `0.6cqw solid ${t.coverAccent}`,
          boxShadow: `0 0 0 1.2cqw color-mix(in srgb, ${t.coverAccent} 28%, transparent)`,
          overflow: "hidden",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: `color-mix(in srgb, ${t.coverColor} 60%, white)`,
        }}
      >
        {img ? (
          <img src={img} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        ) : (
          <OrnamentIcon kind={t.ornament} style={{ width: "30cqw", height: "30cqw", color: t.coverAccent }} />
        )}
      </div>
      {subtitle}
      {border}
    </div>
  );
}

function Paper({ notebook, pageColor, children }: { notebook: NotebookWithPages; pageColor?: string | undefined; children?: React.ReactNode }) {
  const t = notebook.theme;
  return (
    <div style={{ ...fill, background: pageColor ?? t.pageColor }}>
      <div style={{ ...fill, ...textureStyle(t, t.accentColor) }} />
      {t.texture === "floral" && (
        <>
          <Flower style={{ position: "absolute", top: "-6cqw", left: "-6cqw", width: "24cqw", height: "24cqw", color: t.accentColor, opacity: 0.35 }} />
          <Flower style={{ position: "absolute", bottom: "-6cqw", right: "-6cqw", width: "24cqw", height: "24cqw", color: t.accentColor, opacity: 0.35 }} />
        </>
      )}
      {children}
    </div>
  );
}

export function PageView({ side, notebook, resolve }: Props) {
  const t = notebook.theme;
  const rtl = notebook.language === "ar";
  const titleFont = fontFamily(t.titleFont, notebook.language);
  const bodyFont = fontFamily(t.bodyFont, notebook.language);
  const wrap: CSSProperties = { position: "relative", width: "100%", height: "100%", containerType: "inline-size", overflow: "hidden" };

  let content: React.ReactNode;
  switch (side.type) {
    case "cover":
      content = <Cover notebook={notebook} resolve={resolve} />;
      break;
    case "back":
      content = (
        <div style={{ ...fill, background: `linear-gradient(205deg, ${t.coverColor}, ${t.coverColor2})`, display: "grid", placeItems: "center" }}>
          <OrnamentIcon kind={t.ornament} style={{ width: "16cqw", height: "16cqw", color: t.coverAccent, opacity: 0.9 }} />
          <div style={{ ...fill, inset: "3.5cqw", border: `0.35cqw solid ${t.coverAccent}`, borderRadius: "1.5cqw" }} />
        </div>
      );
      break;
    case "endpaper":
      content = (
        <div
          style={{
            ...fill,
            backgroundColor: `color-mix(in srgb, ${t.coverColor} 45%, ${t.pageColor})`,
            backgroundImage: `radial-gradient(circle, color-mix(in srgb, ${t.coverAccent} 55%, transparent) 0.7cqw, transparent 0.8cqw)`,
            backgroundSize: "8cqw 8cqw",
          }}
        />
      );
      break;
    case "blank":
      content = <Paper notebook={notebook} />;
      break;
    case "title":
      content = (
        <Paper notebook={notebook}>
          <div style={{ ...fill, padding: "12cqw", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "5cqw", textAlign: "center", direction: rtl ? "rtl" : "ltr", color: t.textColor }}>
            <OrnamentIcon kind={t.ornament} style={{ width: "14cqw", height: "12cqw", color: t.accentColor }} />
            <div style={{ fontFamily: titleFont, fontSize: titleSize(notebook.title, 12), lineHeight: 1.15 }}>{notebook.title}</div>
            <div style={{ width: "22cqw", height: "0.3cqw", background: t.accentColor }} />
            {notebook.subtitle && <div style={{ fontFamily: bodyFont, fontSize: "3.8cqw", fontStyle: rtl ? "normal" : "italic", opacity: 0.85 }}>{notebook.subtitle}</div>}
          </div>
        </Paper>
      );
      break;
    case "final":
      content = (
        <Paper notebook={notebook}>
          <div style={{ ...fill, padding: "12cqw", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "5cqw", textAlign: "center", direction: rtl ? "rtl" : "ltr", color: t.textColor }}>
            <div style={{ fontFamily: titleFont, fontSize: "9cqw", lineHeight: 1.3, whiteSpace: "pre-wrap" }}>{notebook.finalText}</div>
            <OrnamentIcon kind={t.ornament} style={{ width: "12cqw", height: "10cqw", color: t.accentColor }} />
          </div>
        </Paper>
      );
      break;
    case "page": {
      const p = side.page;
      const s = p.style;
      if (p.kind === "illustration") {
        const img = resolve(p.imagePath);
        content = img ? (
          <img src={img} alt="" loading="lazy" style={{ ...fill, width: "100%", height: "100%", objectFit: "cover" }} />
        ) : p.body.trim() ? (
          <Paper notebook={notebook} pageColor={s.pageColor}>
            <div
              lang={notebook.language}
              style={{
                ...fill,
                padding: `${s.margin ?? t.margin}cqw`,
                paddingBottom: `${Math.max(s.margin ?? t.margin, 10)}cqw`,
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                direction: rtl ? "rtl" : "ltr",
                textAlign: s.align ?? t.align,
                color: s.textColor ?? t.textColor,
                fontFamily: fontFamily(s.bodyFont ?? t.bodyFont, notebook.language),
                fontSize: `${s.fontSize ?? t.fontSize}cqw`,
                lineHeight: s.lineHeight ?? t.lineHeight,
                whiteSpace: "pre-wrap",
                overflowWrap: "anywhere",
                overflow: "hidden",
              }}
            >
              {p.body}
            </div>
            <div style={{ position: "absolute", bottom: "3.5cqw", left: 0, right: 0, textAlign: "center", fontSize: "2.4cqw", color: t.accentColor }}>❦</div>
          </Paper>
        ) : (
          <Paper notebook={notebook} pageColor={s.pageColor}>
            <div style={{ ...fill, display: "grid", placeItems: "center" }}>
              <OrnamentIcon kind={t.ornament} style={{ width: "22cqw", height: "22cqw", color: t.accentColor, opacity: 0.45 }} />
            </div>
          </Paper>
        );
      } else {
        const margin = s.margin ?? t.margin;
        const align = s.align ?? t.align;
        content = (
          <Paper notebook={notebook} pageColor={s.pageColor}>
            <div
              lang={notebook.language}
              style={{
                ...fill,
                padding: `${margin}cqw`,
                paddingBottom: `${Math.max(margin, 10)}cqw`,
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                direction: rtl ? "rtl" : "ltr",
                textAlign: align,
                color: s.textColor ?? t.textColor,
                fontFamily: fontFamily(s.bodyFont ?? t.bodyFont, notebook.language),
                fontSize: `${s.fontSize ?? t.fontSize}cqw`,
                lineHeight: s.lineHeight ?? t.lineHeight,
                whiteSpace: "pre-wrap",
                overflowWrap: "anywhere",
                overflow: "hidden",
              }}
            >
              {p.body}
            </div>
            <div style={{ position: "absolute", bottom: "3.5cqw", left: 0, right: 0, textAlign: "center", fontSize: "2.4cqw", color: t.accentColor, fontFamily: "'Cormorant Garamond', serif" }}>
              ❦
            </div>
          </Paper>
        );
      }
      break;
    }
  }
  return <div style={wrap}>{content}</div>;
}
