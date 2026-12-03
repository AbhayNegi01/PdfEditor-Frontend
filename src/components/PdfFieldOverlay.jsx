import { memo, useState } from "react";
import { Rnd } from "react-rnd";
import { Copy, ImagePlus, PenTool, Trash2 } from "lucide-react";
import {
  computeAlignmentSnap,
  getFieldId,
  pdfToScreenRect,
  screenToPdfRect,
  snapValueToGrid,
} from "../utils/pdfHelper";

const FieldItem = memo(
  ({
    field,
    scale,
    isSelected,
    pageDims,
    siblingFields,
    snapToGrid,
    gridSize,
    showGuides,
    onSelect,
    onStartInteraction,
    onCommitInteraction,
    onUpdate,
    onSetRadio,
    onDelete,
    onDuplicate,
    onGuidesChange,
    onOpenSignatureModal,
    onOpenImagePicker,
  }) => {
    const id = getFieldId(field);
    const screen = pdfToScreenRect(field, scale);
    const style = field.style || {};
    const scaledFontSize = Math.max(8, Math.round((style.fontSize || 12) * scale));
    const [dragging, setDragging] = useState(false);

    const commonBoxStyle = {
      fontFamily:
        style.fontFamily === "TimesRoman"
          ? "Georgia, serif"
          : style.fontFamily === "Courier"
          ? "monospace"
          : "Inter, system-ui, sans-serif",
      fontSize: `${scaledFontSize}px`,
      color: style.textColor || "#111827",
      backgroundColor:
        style.backgroundColor === "transparent"
          ? "transparent"
          : style.backgroundColor || "#ffffff",
      borderColor: style.borderColor || "#cbd5e1",
      borderWidth: `${Math.max(0, (style.borderWidth ?? 1) * scale)}px`,
      borderStyle: (style.borderWidth ?? 1) > 0 ? "solid" : "none",
      borderRadius: `${(style.borderRadius ?? 4) * scale}px`,
      textAlign: style.textAlign || "left",
      opacity: style.opacity ?? 1,
    };

    const handleDrag = (e, d) => {
      const candPt = screenToPdfRect(
        { x: d.x, y: d.y, width: screen.width, height: screen.height },
        scale
      );
      if (showGuides) {
        const snapped = computeAlignmentSnap(id, candPt, siblingFields, pageDims);
        onGuidesChange(snapped.guides);
      }
      onUpdate(
        id,
        {
          position: {
            x: candPt.x,
            y: candPt.y,
          },
        },
        true
      );
    };

    const handleDragStop = (e, d) => {
      setDragging(false);
      onGuidesChange([]);
      let nextPt = screenToPdfRect(
        { x: d.x, y: d.y, width: screen.width, height: screen.height },
        scale
      );
      if (snapToGrid) {
        nextPt = {
          ...nextPt,
          x: snapValueToGrid(nextPt.x, gridSize),
          y: snapValueToGrid(nextPt.y, gridSize),
        };
      }
      if (showGuides) {
        const snapped = computeAlignmentSnap(id, nextPt, siblingFields, pageDims);
        if (!snapToGrid || snapped.guides.length > 0) {
          nextPt = { ...nextPt, x: snapped.x, y: snapped.y };
        }
      }
      onCommitInteraction(id, { position: { x: nextPt.x, y: nextPt.y } });
    };

    const handleResize = (e, dir, ref, delta, pos) => {
      const nextPt = screenToPdfRect(
        {
          x: pos.x,
          y: pos.y,
          width: parseFloat(ref.style.width),
          height: parseFloat(ref.style.height),
        },
        scale
      );
      onUpdate(
        id,
        {
          position: { x: nextPt.x, y: nextPt.y },
          width: Math.max(16, nextPt.width),
          height: Math.max(14, nextPt.height),
        },
        true
      );
    };

    const handleResizeStop = (e, dir, ref, delta, pos) => {
      let nextPt = screenToPdfRect(
        {
          x: pos.x,
          y: pos.y,
          width: parseFloat(ref.style.width),
          height: parseFloat(ref.style.height),
        },
        scale
      );
      if (snapToGrid) {
        nextPt = {
          x: snapValueToGrid(nextPt.x, gridSize),
          y: snapValueToGrid(nextPt.y, gridSize),
          width: Math.max(16, snapValueToGrid(nextPt.width, gridSize)),
          height: Math.max(16, snapValueToGrid(nextPt.height, gridSize)),
        };
      }
      onCommitInteraction(id, {
        position: { x: nextPt.x, y: nextPt.y },
        width: nextPt.width,
        height: nextPt.height,
      });
    };

    const gridStepPx = Math.max(4, gridSize * scale);

    return (
      <Rnd
        position={{ x: screen.x, y: screen.y }}
        size={{ width: screen.width, height: screen.height }}
        bounds="parent"
        minWidth={24}
        minHeight={18}
        dragGrid={snapToGrid ? [gridStepPx, gridStepPx] : undefined}
        resizeGrid={snapToGrid ? [gridStepPx, gridStepPx] : undefined}
        dragHandleClassName="pdf-field-drag"
        onDragStart={() => {
          setDragging(true);
          onSelect(id, false);
          onStartInteraction();
        }}
        onDrag={handleDrag}
        onDragStop={handleDragStop}
        onResizeStart={() => {
          onSelect(id, false);
          onStartInteraction();
        }}
        onResize={handleResize}
        onResizeStop={handleResizeStop}
        onMouseDown={(e) => {
          e.stopPropagation();
          onSelect(id, e.shiftKey || e.ctrlKey || e.metaKey);
        }}
        className={`pointer-events-auto group ${
          isSelected ? "z-30" : "z-20"
        } ${dragging ? "opacity-90" : ""}`}
      >
        <div
          className={`relative w-full h-full transition-shadow ${
            isSelected
              ? "ring-2 ring-indigo-600 shadow-md"
              : "hover:ring-1 hover:ring-indigo-400"
          }`}
          style={{
            transform: field.rotation ? `rotate(${field.rotation}deg)` : undefined,
          }}
        >
          {/* Floating mini action bar when selected or hovered */}
          <div
            className={`pdf-field-drag absolute -top-7 left-0 flex items-center gap-1 bg-slate-900 text-white text-[11px] px-2 py-0.5 rounded-t-md shadow cursor-move select-none whitespace-nowrap ${
              isSelected ? "opacity-100" : "opacity-0 group-hover:opacity-100"
            } transition-opacity`}
          >
            <span className="capitalize font-medium">{field.fieldType}</span>
            {field.required && <span className="text-rose-400">*</span>}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDuplicate(id);
              }}
              className="ml-1 p-0.5 hover:text-indigo-300"
              title="Duplicate"
              aria-label="Duplicate field"
            >
              <Copy className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(id);
              }}
              className="p-0.5 hover:text-rose-400"
              title="Delete"
              aria-label="Delete field"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>

          {/* Field Body */}
          {field.fieldType === "text" && (
            <textarea
              value={field.value ?? ""}
              placeholder={field.placeholder || "Enter text..."}
              onChange={(e) => onUpdate(id, { value: e.target.value }, true)}
              style={commonBoxStyle}
              className="w-full h-full px-2 py-1 resize-none outline-none leading-snug overflow-hidden"
            />
          )}

          {field.fieldType === "date" && (
            <input
              type="date"
              value={field.value ?? ""}
              onChange={(e) => onUpdate(id, { value: e.target.value })}
              style={commonBoxStyle}
              className="w-full h-full px-2 outline-none"
            />
          )}

          {(field.fieldType === "checkbox" || field.fieldType === "radio") && (
            <div
              style={commonBoxStyle}
              className="w-full h-full flex items-center gap-2 px-2 overflow-hidden"
            >
              <input
                type={field.fieldType}
                name={field.fieldType === "radio" ? field.groupName || "radio-group" : undefined}
                checked={String(field.value) === "true"}
                onChange={(e) => {
                  if (field.fieldType === "radio") {
                    onSetRadio(id, field.groupName, e.target.checked);
                  } else {
                    onUpdate(id, { value: e.target.checked.toString() });
                  }
                }}
                className="w-4 h-4 accent-indigo-600 cursor-pointer shrink-0"
              />
              <input
                type="text"
                value={field.label ?? ""}
                onChange={(e) => onUpdate(id, { label: e.target.value }, true)}
                placeholder={`${field.fieldType} label`}
                className="w-full bg-transparent outline-none truncate"
                style={{ fontSize: `${scaledFontSize}px`, color: style.textColor || "#111827" }}
              />
            </div>
          )}

          {field.fieldType === "dropdown" && (
            <select
              value={field.value ?? ""}
              onChange={(e) => onUpdate(id, { value: e.target.value })}
              style={commonBoxStyle}
              className="w-full h-full px-2 outline-none cursor-pointer"
            >
              <option value="">Select an option...</option>
              {(field.options || []).map((opt, idx) => (
                <option key={idx} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          )}

          {field.fieldType === "signature" && (
            <div
              style={commonBoxStyle}
              onDoubleClick={() => onOpenSignatureModal(id)}
              className="w-full h-full flex items-center justify-center overflow-hidden bg-indigo-50/40 border border-dashed border-indigo-300 cursor-pointer"
            >
              {field.imageData ? (
                <img
                  src={field.imageData}
                  alt={field.label || "Signature"}
                  className="w-full h-full object-contain pointer-events-none select-none"
                />
              ) : (
                <button
                  type="button"
                  onClick={() => onOpenSignatureModal(id)}
                  className="flex items-center gap-1.5 text-xs font-medium text-indigo-700 px-2 py-1"
                >
                  <PenTool className="w-3.5 h-3.5" />
                  <span>Add Signature</span>
                </button>
              )}
            </div>
          )}

          {field.fieldType === "image" && (
            <div
              style={commonBoxStyle}
              onDoubleClick={() => onOpenImagePicker(id)}
              className="w-full h-full flex items-center justify-center overflow-hidden bg-slate-50/60 border border-dashed border-slate-300 cursor-pointer"
            >
              {field.imageData ? (
                <img
                  src={field.imageData}
                  alt={field.label || "Uploaded graphic"}
                  className="w-full h-full object-contain pointer-events-none select-none"
                />
              ) : (
                <button
                  type="button"
                  onClick={() => onOpenImagePicker(id)}
                  className="flex items-center gap-1.5 text-xs font-medium text-slate-700 px-2 py-1"
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  <span>Upload Image</span>
                </button>
              )}
            </div>
          )}
        </div>
      </Rnd>
    );
  }
);

FieldItem.displayName = "FieldItem";

const PdfFieldOverlay = ({
  fields,
  currentPage,
  scale,
  selectedIds,
  pageDims,
  snapToGrid,
  gridSize,
  showGuides,
  onSelectField,
  onStartInteraction,
  onCommitInteraction,
  onUpdateField,
  onSetRadio,
  onDeleteField,
  onDuplicateField,
  onOpenSignatureModal,
  onOpenImagePicker,
}) => {
  const [guides, setGuides] = useState([]);
  const pageFields = fields.filter((f) => f.pageNumber === currentPage);

  return (
    <div className="absolute inset-0 pointer-events-none">
      {/* Alignment Guides */}
      {guides.map((g, idx) =>
        g.type === "vertical" ? (
          <div
            key={`v-${idx}`}
            className="absolute top-0 bottom-0 w-0 border-l-2 border-dashed border-indigo-600 z-50"
            style={{ left: `${g.pos * scale}px` }}
          />
        ) : (
          <div
            key={`h-${idx}`}
            className="absolute left-0 right-0 h-0 border-t-2 border-dashed border-indigo-600 z-50"
            style={{ top: `${g.pos * scale}px` }}
          />
        )
      )}

      {pageFields.map((field) => {
        const id = getFieldId(field);
        return (
          <FieldItem
            key={id}
            field={field}
            scale={scale}
            isSelected={selectedIds.includes(id)}
            pageDims={pageDims}
            siblingFields={pageFields}
            snapToGrid={snapToGrid}
            gridSize={gridSize}
            showGuides={showGuides}
            onSelect={onSelectField}
            onStartInteraction={onStartInteraction}
            onCommitInteraction={onCommitInteraction}
            onUpdate={onUpdateField}
            onSetRadio={onSetRadio}
            onDelete={onDeleteField}
            onDuplicate={onDuplicateField}
            onGuidesChange={setGuides}
            onOpenSignatureModal={onOpenSignatureModal}
            onOpenImagePicker={onOpenImagePicker}
          />
        );
      })}
    </div>
  );
};

export default PdfFieldOverlay;
