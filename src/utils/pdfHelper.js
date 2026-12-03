import { PDFDocument, StandardFonts, degrees, rgb } from "pdf-lib";

export const DEFAULT_FIELD_STYLE = {
  fontSize: 12,
  fontFamily: "Helvetica",
  textColor: "#111827",
  backgroundColor: "#ffffff",
  borderColor: "#cbd5e1",
  borderWidth: 1,
  borderRadius: 4,
  textAlign: "left",
  opacity: 1,
};

export const FIELD_DEFAULT_DIMENSIONS = {
  text: { width: 170, height: 34 },
  date: { width: 140, height: 32 },
  dropdown: { width: 165, height: 34 },
  checkbox: { width: 140, height: 28 },
  radio: { width: 140, height: 28 },
  signature: { width: 180, height: 68 },
  image: { width: 150, height: 110 },
};

export function generateClientId() {
  return `fld_${Math.random().toString(36).slice(2, 9)}_${Date.now().toString(36)}`;
}

export function getFieldId(field) {
  return field.clientId || field._id;
}

export function createFieldTemplate(fieldType, pageNumber, positionPt, extra = {}) {
  const dims = FIELD_DEFAULT_DIMENSIONS[fieldType] || { width: 150, height: 32 };
  const defaultLabel =
    fieldType === "checkbox"
      ? "Checkbox Option"
      : fieldType === "radio"
      ? "Radio Option"
      : "";

  return {
    clientId: generateClientId(),
    fieldType,
    pageNumber,
    position: {
      x: Math.max(0, Math.round(positionPt.x * 100) / 100),
      y: Math.max(0, Math.round(positionPt.y * 100) / 100),
    },
    width: extra.width || dims.width,
    height: extra.height || dims.height,
    rotation: 0,
    label: extra.label ?? defaultLabel,
    placeholder: fieldType === "text" ? "Enter text..." : "",
    defaultValue: "",
    value: fieldType === "checkbox" || fieldType === "radio" ? "false" : extra.value ?? "",
    required: false,
    groupName: fieldType === "radio" ? "group-1" : "",
    signatureId: extra.signatureId || "",
    imageData: extra.imageData || "",
    options:
      fieldType === "dropdown"
        ? ["Option 1", "Option 2", "Option 3"]
        : [],
    style: {
      ...DEFAULT_FIELD_STYLE,
      ...(fieldType === "signature" || fieldType === "image"
        ? { backgroundColor: "transparent", borderColor: "#94a3b8", borderWidth: 0 }
        : {}),
      ...(extra.style || {}),
    },
  };
}

/**
 * Convert PDF-point rectangle to rendered screen pixels.
 */
export function pdfToScreenRect(field, scale) {
  return {
    x: (field.position?.x || 0) * scale,
    y: (field.position?.y || 0) * scale,
    width: (field.width || 150) * scale,
    height: (field.height || 32) * scale,
  };
}

/**
 * Convert rendered screen pixel rectangle to PDF points (top-left origin).
 */
export function screenToPdfRect(rectPx, scale) {
  const safeScale = scale > 0 ? scale : 1;
  return {
    x: Math.round((rectPx.x / safeScale) * 100) / 100,
    y: Math.round((rectPx.y / safeScale) * 100) / 100,
    width: Math.max(12, Math.round((rectPx.width / safeScale) * 100) / 100),
    height: Math.max(12, Math.round((rectPx.height / safeScale) * 100) / 100),
  };
}

/**
 * Convert legacy viewerRenderWidth=800 coordinates to canonical PDF points.
 */
export function normalizeFieldCoordinates(fields = [], coordinateSpace = "pdfPoints", pageDimsMap = {}) {
  return fields.map((f) => {
    const id = f.clientId || f._id || generateClientId();
    const pageDims = pageDimsMap[f.pageNumber] || { width: 612, height: 792 };
    const factor = coordinateSpace === "legacy800" ? pageDims.width / 800 : 1;
    return {
      ...f,
      clientId: id,
      position: {
        x: Math.round((f.position?.x || 0) * factor * 100) / 100,
        y: Math.round((f.position?.y || 0) * factor * 100) / 100,
      },
      width: Math.round((f.width || 150) * factor * 100) / 100,
      height: Math.round((f.height || 32) * factor * 100) / 100,
      style: { ...DEFAULT_FIELD_STYLE, ...(f.style || {}) },
    };
  });
}

export function snapValueToGrid(val, gridSize = 8) {
  return Math.round(val / gridSize) * gridSize;
}

/**
 * Compute alignment snap targets against sibling fields on the same page and page centerlines.
 */
export function computeAlignmentSnap(movingId, candidateRect, pageFields, pageDims, threshold = 8) {
  let x = candidateRect.x;
  let y = candidateRect.y;
  const guides = [];

  const candCenterX = candidateRect.x + candidateRect.width / 2;
  const candCenterY = candidateRect.y + candidateRect.height / 2;
  const candRight = candidateRect.x + candidateRect.width;
  const candBottom = candidateRect.y + candidateRect.height;

  const pageCenterX = pageDims.width / 2;
  const pageCenterY = pageDims.height / 2;

  if (Math.abs(candCenterX - pageCenterX) <= threshold) {
    x = pageCenterX - candidateRect.width / 2;
    guides.push({ type: "vertical", pos: pageCenterX });
  }
  if (Math.abs(candCenterY - pageCenterY) <= threshold) {
    y = pageCenterY - candidateRect.height / 2;
    guides.push({ type: "horizontal", pos: pageCenterY });
  }

  for (const other of pageFields) {
    if (getFieldId(other) === movingId) continue;
    const ox = other.position.x;
    const oy = other.position.y;
    const oRight = ox + other.width;
    const oBottom = oy + other.height;
    const oCenterX = ox + other.width / 2;
    const oCenterY = oy + other.height / 2;

    if (Math.abs(candidateRect.x - ox) <= threshold) {
      x = ox;
      guides.push({ type: "vertical", pos: ox });
    } else if (Math.abs(candRight - oRight) <= threshold) {
      x = oRight - candidateRect.width;
      guides.push({ type: "vertical", pos: oRight });
    } else if (Math.abs(candCenterX - oCenterX) <= threshold) {
      x = oCenterX - candidateRect.width / 2;
      guides.push({ type: "vertical", pos: oCenterX });
    }

    if (Math.abs(candidateRect.y - oy) <= threshold) {
      y = oy;
      guides.push({ type: "horizontal", pos: oy });
    } else if (Math.abs(candBottom - oBottom) <= threshold) {
      y = oBottom - candidateRect.height;
      guides.push({ type: "horizontal", pos: oBottom });
    } else if (Math.abs(candCenterY - oCenterY) <= threshold) {
      y = oCenterY - candidateRect.height / 2;
      guides.push({ type: "horizontal", pos: oCenterY });
    }
  }

  return {
    x: Math.max(0, Math.min(pageDims.width - candidateRect.width, x)),
    y: Math.max(0, Math.min(pageDims.height - candidateRect.height, y)),
    guides,
  };
}

export function alignFields(fields, selectedIds, alignment, pageDims) {
  const selected = fields.filter((f) => selectedIds.includes(getFieldId(f)));
  if (selected.length === 0) return fields;

  const minX = Math.min(...selected.map((f) => f.position.x));
  const maxRight = Math.max(...selected.map((f) => f.position.x + f.width));
  const minY = Math.min(...selected.map((f) => f.position.y));
  const maxBottom = Math.max(...selected.map((f) => f.position.y + f.height));

  const targetAnchorX = selected.length === 1 ? 0 : minX;
  const targetMaxRight = selected.length === 1 ? pageDims.width : maxRight;
  const targetAnchorY = selected.length === 1 ? 0 : minY;
  const targetMaxBottom = selected.length === 1 ? pageDims.height : maxBottom;

  return fields.map((f) => {
    if (!selectedIds.includes(getFieldId(f))) return f;
    let nextX = f.position.x;
    let nextY = f.position.y;

    switch (alignment) {
      case "left":
        nextX = targetAnchorX;
        break;
      case "center":
        nextX =
          selected.length === 1
            ? (pageDims.width - f.width) / 2
            : (minX + maxRight) / 2 - f.width / 2;
        break;
      case "right":
        nextX = targetMaxRight - f.width;
        break;
      case "top":
        nextY = targetAnchorY;
        break;
      case "middle":
        nextY =
          selected.length === 1
            ? (pageDims.height - f.height) / 2
            : (minY + maxBottom) / 2 - f.height / 2;
        break;
      case "bottom":
        nextY = targetMaxBottom - f.height;
        break;
      default:
        break;
    }

    return {
      ...f,
      position: {
        x: Math.round(nextX * 100) / 100,
        y: Math.round(nextY * 100) / 100,
      },
    };
  });
}

export function validateRequiredFields(fields = []) {
  const missing = [];
  for (const field of fields) {
    if (!field.required) continue;
    if (field.fieldType === "checkbox") {
      if (String(field.value) !== "true") missing.push(field);
    } else if (field.fieldType === "radio") {
      const group = field.groupName;
      if (group) {
        const anyChecked = fields.some(
          (f) => f.fieldType === "radio" && f.groupName === group && String(f.value) === "true"
        );
        if (!anyChecked) missing.push(field);
      } else if (String(field.value) !== "true") {
        missing.push(field);
      }
    } else if (field.fieldType === "signature" || field.fieldType === "image") {
      if (!field.imageData && !field.signatureId) missing.push(field);
    } else if (!String(field.value || "").trim()) {
      missing.push(field);
    }
  }
  return missing;
}

function toWinAnsiSafeText(raw, font) {
  const normalized = String(raw || "")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/\u2022/g, "*")
    .replace(/\u20B9/g, "Rs.")
    .replace(/\u00A0/g, " ");
  try {
    font.encodeText(normalized);
    return normalized;
  } catch {
    let out = "";
    for (const ch of normalized) {
      if (ch === "\n" || ch === "\r" || ch === "\t") {
        out += ch;
        continue;
      }
      try {
        font.encodeText(ch);
        out += ch;
      } catch {
        // Skip unsupported glyph
      }
    }
    return out;
  }
}

function hexToRgb(hex, fallback = { r: 0.07, g: 0.09, b: 0.15 }) {
  if (!hex || typeof hex !== "string") return rgb(fallback.r, fallback.g, fallback.b);
  const clean = hex.trim().replace(/^#/, "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return rgb(fallback.r, fallback.g, fallback.b);
  return rgb(
    parseInt(full.slice(0, 2), 16) / 255,
    parseInt(full.slice(2, 4), 16) / 255,
    parseInt(full.slice(4, 6), 16) / 255
  );
}

/**
 * Client-side pdf-lib preview generator for instant local previews before saving/exporting.
 */
export async function generateClientPdfBlobUrl(pdfBytes, fields = [], signatureMap = new Map()) {
  const pdfDoc = await PDFDocument.load(pdfBytes);
  const fonts = {
    Helvetica: await pdfDoc.embedFont(StandardFonts.Helvetica),
    TimesRoman: await pdfDoc.embedFont(StandardFonts.TimesRoman),
    Courier: await pdfDoc.embedFont(StandardFonts.Courier),
  };

  for (const field of fields) {
    const pageIdx = Math.max(0, (field.pageNumber || 1) - 1);
    if (pageIdx >= pdfDoc.getPageCount()) continue;
    const page = pdfDoc.getPage(pageIdx);
    const { width: pageW, height: pageH } = page.getSize();
    const angle = ((page.getRotation()?.angle || 0) % 360 + 360) % 360;
    const visualH = angle === 90 || angle === 270 ? pageW : pageH;

    const x = field.position?.x || 0;
    const width = field.width || 150;
    const height = field.height || 32;
    const y = visualH - (field.position?.y || 0) - height;

    const style = { ...DEFAULT_FIELD_STYLE, ...(field.style || {}) };
    const font = fonts[style.fontFamily] || fonts.Helvetica;
    const fontSize = Math.max(6, Math.min(72, Number(style.fontSize) || 12));
    const textColor = hexToRgb(style.textColor);
    const bgColor =
      style.backgroundColor && style.backgroundColor !== "transparent"
        ? hexToRgb(style.backgroundColor, { r: 1, g: 1, b: 1 })
        : null;
    const borderColor =
      style.borderWidth > 0 && style.borderColor && style.borderColor !== "transparent"
        ? hexToRgb(style.borderColor, { r: 0.8, g: 0.84, b: 0.88 })
        : null;

    if (field.fieldType !== "signature" && field.fieldType !== "image") {
      if (bgColor || borderColor) {
        page.drawRectangle({
          x,
          y,
          width,
          height,
          ...(bgColor ? { color: bgColor } : {}),
          ...(borderColor ? { borderColor, borderWidth: style.borderWidth } : {}),
          opacity: style.opacity ?? 1,
        });
      }
    }

    if (field.fieldType === "text" || field.fieldType === "date" || field.fieldType === "dropdown") {
      const text = toWinAnsiSafeText(field.value || field.defaultValue || "", font);
      if (text) {
        page.drawText(text, {
          x: x + 6,
          y: Math.max(y + 4, y + height - fontSize - 6),
          size: fontSize,
          font,
          color: textColor,
          maxWidth: Math.max(10, width - 12),
          lineHeight: fontSize * 1.25,
        });
      }
    } else if (field.fieldType === "checkbox" || field.fieldType === "radio") {
      const isChecked = String(field.value) === "true";
      const boxSize = Math.max(8, Math.min(16, height - 8, fontSize + 2));
      const boxX = x + 6;
      const boxY = y + (height - boxSize) / 2;

      if (field.fieldType === "checkbox") {
        page.drawRectangle({
          x: boxX,
          y: boxY,
          width: boxSize,
          height: boxSize,
          borderColor: textColor,
          borderWidth: 1.2,
          color: rgb(1, 1, 1),
        });
        if (isChecked) {
          page.drawLine({
            start: { x: boxX + boxSize * 0.2, y: boxY + boxSize * 0.5 },
            end: { x: boxX + boxSize * 0.45, y: boxY + boxSize * 0.22 },
            thickness: 1.5,
            color: textColor,
          });
          page.drawLine({
            start: { x: boxX + boxSize * 0.43, y: boxY + boxSize * 0.22 },
            end: { x: boxX + boxSize * 0.82, y: boxY + boxSize * 0.78 },
            thickness: 1.5,
            color: textColor,
          });
        }
      } else {
        const cx = boxX + boxSize / 2;
        const cy = boxY + boxSize / 2;
        page.drawEllipse({
          x: cx,
          y: cy,
          xScale: boxSize / 2,
          yScale: boxSize / 2,
          borderColor: textColor,
          borderWidth: 1.2,
          color: rgb(1, 1, 1),
        });
        if (isChecked) {
          const r = Math.max(2, boxSize * 0.26);
          page.drawEllipse({ x: cx, y: cy, xScale: r, yScale: r, color: textColor });
        }
      }

      if (field.label) {
        page.drawText(toWinAnsiSafeText(field.label, font), {
          x: boxX + boxSize + 6,
          y: boxY + (boxSize - fontSize) / 2 + 1,
          size: fontSize,
          font,
          color: textColor,
          maxWidth: Math.max(10, width - (boxSize + 18)),
        });
      }
    } else if (field.fieldType === "signature" || field.fieldType === "image") {
      const src = field.imageData || signatureMap.get(field.signatureId);
      if (src && src.startsWith("data:image/")) {
        const isPng = src.startsWith("data:image/png");
        const isJpg = src.startsWith("data:image/jpeg") || src.startsWith("data:image/jpg");
        if (isPng || isJpg) {
          const base64 = src.split(",")[1];
          const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
          const embedded = isPng ? await pdfDoc.embedPng(bytes) : await pdfDoc.embedJpg(bytes);
          const aspect = embedded.width / embedded.height;
          let drawW = width;
          let drawH = drawW / aspect;
          if (drawH > height) {
            drawH = height;
            drawW = drawH * aspect;
          }
          page.drawImage(embedded, {
            x: x + (width - drawW) / 2,
            y: y + (height - drawH) / 2,
            width: drawW,
            height: drawH,
          });
        }
      }
    }
  }

  const outBytes = await pdfDoc.save();
  return URL.createObjectURL(new Blob([outBytes], { type: "application/pdf" }));
}

export function formatBytes(bytes = 0) {
  if (!bytes || bytes <= 0) return "0 KB";
  const units = ["B", "KB", "MB", "GB"];
  const idx = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const val = bytes / 1024 ** idx;
  return `${val.toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`;
}

export async function applyLocalPagePlan(pdfBytes, pagePlan = [], existingFields = []) {
  const srcDoc = await PDFDocument.load(pdfBytes);
  const srcCount = srcDoc.getPageCount();
  if (!Array.isArray(pagePlan) || pagePlan.length === 0) {
    throw new Error("A PDF must contain at least one page.");
  }

  const outDoc = await PDFDocument.create();
  const sourceIndices = pagePlan.map((item) => {
    const idx = Number(item.sourcePage) - 1;
    if (!Number.isInteger(idx) || idx < 0 || idx >= srcCount) {
      throw new Error(`Invalid source page number: ${item.sourcePage}`);
    }
    return idx;
  });
  const copiedPages = await outDoc.copyPages(srcDoc, sourceIndices);
  const sourceToTargetPages = new Map();

  for (let targetIndex = 0; targetIndex < copiedPages.length; targetIndex++) {
    const page = copiedPages[targetIndex];
    const item = pagePlan[targetIndex];
    const currentRotation = ((page.getRotation()?.angle || 0) % 360 + 360) % 360;
    const delta = Number(item.rotateDelta) || 0;
    const targetAngle = ((currentRotation + delta) % 360 + 360) % 360;

    if (delta !== 0 && targetAngle !== 0) {
      const srcPage = srcDoc.getPage(sourceIndices[targetIndex]);
      const { width: w, height: h } = srcPage.getSize();
      const hasContents = Boolean(srcPage.node.Contents());
      if (!hasContents) {
        if (targetAngle === 90 || targetAngle === 270) {
          outDoc.addPage([h, w]);
        } else {
          outDoc.addPage([w, h]);
        }
      } else {
        const embedded = await outDoc.embedPage(srcPage);
        let newPage;
        if (targetAngle === 90) {
          newPage = outDoc.addPage([h, w]);
          newPage.drawPage(embedded, { x: 0, y: w, rotate: degrees(-90) });
        } else if (targetAngle === 180) {
          newPage = outDoc.addPage([w, h]);
          newPage.drawPage(embedded, { x: w, y: h, rotate: degrees(180) });
        } else {
          newPage = outDoc.addPage([h, w]);
          newPage.drawPage(embedded, { x: h, y: 0, rotate: degrees(90) });
        }
      }
    } else {
      if (delta !== 0) page.setRotation(degrees(0));
      outDoc.addPage(page);
    }

    const srcPageNum = Number(item.sourcePage);
    if (!sourceToTargetPages.has(srcPageNum)) {
      sourceToTargetPages.set(srcPageNum, []);
    }
    sourceToTargetPages.get(srcPageNum).push(targetIndex + 1);
  }

  const updatedFields = [];
  for (const field of existingFields) {
    const targets = sourceToTargetPages.get(Number(field.pageNumber));
    if (!targets || targets.length === 0) continue;
    targets.forEach((targetPageNum, copyIdx) => {
      updatedFields.push({
        ...field,
        ...(copyIdx > 0 ? { _id: undefined, clientId: generateClientId() } : {}),
        pageNumber: targetPageNum,
      });
    });
  }

  const outBytes = new Uint8Array(await outDoc.save());
  return {
    bytes: outBytes,
    pageCount: outDoc.getPageCount(),
    fields: updatedFields,
  };
}
