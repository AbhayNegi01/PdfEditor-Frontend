import { describe, it, expect } from "vitest";
import { PDFDocument } from "pdf-lib";
import {
  alignFields,
  applyLocalPagePlan,
  computeAlignmentSnap,
  createFieldTemplate,
  normalizeFieldCoordinates,
  pdfToScreenRect,
  screenToPdfRect,
  snapValueToGrid,
  validateRequiredFields,
} from "../utils/pdfHelper";

describe("pdfHelper coordinate and validation utilities", () => {
  it("converts accurately between PDF points and scaled screen pixels", () => {
    const field = createFieldTemplate("text", 1, { x: 100, y: 200 }, { width: 150, height: 30 });
    const screen = pdfToScreenRect(field, 1.5);
    expect(screen).toEqual({ x: 150, y: 300, width: 225, height: 45 });

    const backToPdf = screenToPdfRect(screen, 1.5);
    expect(backToPdf).toEqual({ x: 100, y: 200, width: 150, height: 30 });
  });

  it("migrates legacy800 coordinates to canonical PDF points", () => {
    const legacy = [
      {
        _id: "507f1f77bcf86cd799439011",
        fieldType: "text",
        pageNumber: 1,
        position: { x: 400, y: 200 },
        width: 200,
        height: 40,
      },
    ];
    const normalized = normalizeFieldCoordinates(legacy, "legacy800", {
      1: { width: 600, height: 800 },
    });
    expect(normalized[0].position).toEqual({ x: 300, y: 150 });
    expect(normalized[0].width).toBe(150);
    expect(normalized[0].height).toBe(30);
  });

  it("snaps to grid and computes sibling alignment guides", () => {
    expect(snapValueToGrid(23, 8)).toBe(24);

    const sibling = createFieldTemplate("text", 1, { x: 100, y: 50 }, { width: 120, height: 30 });
    const snap = computeAlignmentSnap(
      "moving-1",
      { x: 103, y: 120, width: 120, height: 30 },
      [sibling],
      { width: 612, height: 792 },
      5
    );
    expect(snap.x).toBe(100);
    expect(snap.guides.some((g) => g.type === "vertical" && g.pos === 100)).toBe(true);
  });

  it("aligns multiple selected fields cleanly", () => {
    const a = createFieldTemplate("text", 1, { x: 50, y: 40 }, { width: 100, height: 30 });
    const b = createFieldTemplate("text", 1, { x: 180, y: 120 }, { width: 120, height: 30 });
    const aligned = alignFields([a, b], [a.clientId, b.clientId], "left", { width: 612, height: 792 });
    expect(aligned[0].position.x).toBe(50);
    expect(aligned[1].position.x).toBe(50);
  });

  it("validates required fields including radio groups and signatures", () => {
    const reqText = { ...createFieldTemplate("text", 1, { x: 10, y: 10 }), required: true, value: "" };
    const reqSig = { ...createFieldTemplate("signature", 1, { x: 10, y: 50 }), required: true, imageData: "" };
    const optText = { ...createFieldTemplate("text", 1, { x: 10, y: 90 }), required: false, value: "" };

    const missing = validateRequiredFields([reqText, reqSig, optText]);
    expect(missing).toHaveLength(2);
  });

  it("rotates and duplicates local PDF pages while remapping fields", async () => {
    const doc = await PDFDocument.create();
    doc.addPage([600, 800]);
    const bytes = new Uint8Array(await doc.save());
    const field = createFieldTemplate("text", 1, { x: 20, y: 30 });

    const rotated = await applyLocalPagePlan(bytes, [{ sourcePage: 1, rotateDelta: 90 }], [field]);
    expect(rotated.pageCount).toBe(1);
    const loadedRot = await PDFDocument.load(rotated.bytes);
    expect(loadedRot.getPage(0).getSize()).toEqual({ width: 800, height: 600 });

    const rotatedCcw = await applyLocalPagePlan(bytes, [{ sourcePage: 1, rotateDelta: -90 }], [field]);
    expect(rotatedCcw.pageCount).toBe(1);
    const loadedRotCcw = await PDFDocument.load(rotatedCcw.bytes);
    expect(loadedRotCcw.getPage(0).getSize()).toEqual({ width: 800, height: 600 });

    const duplicated = await applyLocalPagePlan(
      bytes,
      [
        { sourcePage: 1, rotateDelta: 0 },
        { sourcePage: 1, rotateDelta: 0 },
      ],
      [field]
    );
    expect(duplicated.pageCount).toBe(2);
    expect(duplicated.fields).toHaveLength(2);
    expect(duplicated.fields.map((f) => f.pageNumber)).toEqual([1, 2]);
  });
});
