import { useRef, useState } from "react";
import {
  AlignCenter,
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignLeft,
  AlignRight,
  AlignStartHorizontal,
  AlignStartVertical,
  Copy,
  ImagePlus,
  PenTool,
  Plus,
  RotateCcw,
  Sliders,
  Trash2,
  X,
} from "lucide-react";
import { getFieldId } from "../../utils/pdfHelper";

const PropertiesPanel = ({
  selectedFields,
  currentPage,
  state,
  dispatch,
  onOpenSignatureModal,
  onOpenImagePicker,
}) => {
  const [newOption, setNewOption] = useState("");
  const optionsListRef = useRef(null);

  if (selectedFields.length > 1) {
    return (
      <aside className="p-4 space-y-5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900">
            {selectedFields.length} Elements Selected
          </h3>
          <button
            type="button"
            onClick={() => dispatch({ type: "SELECT_FIELD", id: null })}
            className="text-xs text-slate-500 hover:text-slate-800"
          >
            Clear
          </button>
        </div>

        <div>
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">
            Align Selection
          </p>
          <div className="grid grid-cols-3 gap-2">
            {[
              { key: "left", label: "Left", Icon: AlignStartVertical },
              { key: "center", label: "Center", Icon: AlignCenterVertical },
              { key: "right", label: "Right", Icon: AlignEndVertical },
              { key: "top", label: "Top", Icon: AlignStartHorizontal },
              { key: "middle", label: "Middle", Icon: AlignCenterHorizontal },
              { key: "bottom", label: "Bottom", Icon: AlignEndHorizontal },
            ].map((item) => {
              const AlignIcon = item.Icon;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() =>
                    dispatch({ type: "ALIGN_SELECTED", alignment: item.key, pageNumber: currentPage })
                  }
                  className="flex flex-col items-center justify-center gap-1 p-2 rounded-lg border border-slate-200 hover:bg-indigo-50 hover:border-indigo-300 text-xs text-slate-700 transition"
                >
                  <AlignIcon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex gap-2 pt-2 border-t border-slate-200">
          <button
            type="button"
            onClick={() => dispatch({ type: "DUPLICATE_FIELDS" })}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-700"
          >
            <Copy className="w-3.5 h-3.5" /> Duplicate
          </button>
          <button
            type="button"
            onClick={() => dispatch({ type: "DELETE_FIELDS" })}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-rose-50 border border-rose-200 hover:bg-rose-100 text-rose-700"
          >
            <Trash2 className="w-3.5 h-3.5" /> Delete
          </button>
        </div>
      </aside>
    );
  }

  if (selectedFields.length === 0) {
    return (
      <aside className="p-4 space-y-6">
        <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm">
          <Sliders className="w-4 h-4 text-indigo-600" />
          <span>Document & Canvas</span>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Document Name
            </label>
            <input
              type="text"
              value={state.docName}
              onChange={(e) => dispatch({ type: "SET_META", docName: e.target.value })}
              className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Workflow Status
            </label>
            <select
              value={state.status === "completed" ? "completed" : "draft"}
              onChange={(e) => dispatch({ type: "SET_META", status: e.target.value })}
              className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
            >
              <option value="draft">Draft</option>
              <option value="completed">Completed</option>
            </select>
          </div>
        </div>

        <div className="space-y-2.5 pt-4 border-t border-slate-200">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
            Canvas Snapping
          </p>
          <label className="flex items-center justify-between text-sm text-slate-700 cursor-pointer">
            <span>Snap to grid ({state.gridSize}pt)</span>
            <input
              type="checkbox"
              checked={state.snapToGrid}
              onChange={() => dispatch({ type: "TOGGLE_GRID" })}
              className="w-4 h-4 accent-indigo-600 rounded"
            />
          </label>
          <label className="flex items-center justify-between text-sm text-slate-700 cursor-pointer">
            <span>Smart alignment guides</span>
            <input
              type="checkbox"
              checked={state.showGuides}
              onChange={() => dispatch({ type: "TOGGLE_GUIDES" })}
              className="w-4 h-4 accent-indigo-600 rounded"
            />
          </label>
        </div>

        <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600 space-y-1">
          <p className="font-medium text-slate-800">Pro Tips</p>
          <p>Click or drag any element to view and edit its properties live.</p>
          <p>Hold Shift + Click to multi-select and align elements.</p>
        </div>
      </aside>
    );
  }

  const field = selectedFields[0];
  const id = getFieldId(field);
  const style = field.style || {};

  const update = (patch, skipHistory = false) =>
    dispatch({
      type: "UPDATE_FIELD",
      id,
      patch,
      ...(skipHistory ? { skipHistory: true } : {}),
    });
  const updateStyle = (stylePatch, skipHistory = false) =>
    update({ style: stylePatch }, skipHistory);

  const handleAddOption = () => {
    const currentOptions = field.options || [];
    const trimmed = newOption.trim();
    const labelToAdd = trimmed || `Option ${currentOptions.length + 1}`;
    update({ options: [...currentOptions, labelToAdd] });
    setNewOption("");
    requestAnimationFrame(() => {
      if (optionsListRef.current) {
        optionsListRef.current.scrollTop = optionsListRef.current.scrollHeight;
      }
    });
  };

  return (
    <aside className="p-4 space-y-4 text-sm">
      {/* Live Header Summary */}
      <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-700 text-[11px] font-semibold uppercase tracking-wide">
            {field.fieldType}
          </span>
          <span className="text-[11px] font-medium text-slate-500">
            Page {field.pageNumber} • {Math.round(field.width || 0)}×{Math.round(field.height || 0)} pt
          </span>
        </div>
        <h3 className="text-sm font-semibold text-slate-900 truncate capitalize">
          {field.label || (typeof field.value === "string" && field.value) || `${field.fieldType} field`}
        </h3>
      </div>

      {/* Content & Live Value */}
      <div className="space-y-3">
        <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
          Content & Value
        </p>

        {(field.fieldType === "checkbox" || field.fieldType === "radio") && (
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Field Label</label>
            <input
              type="text"
              value={field.label || ""}
              onChange={(e) => update({ label: e.target.value })}
              placeholder={`Enter ${field.fieldType} label`}
              className="w-full px-2.5 py-1.5 text-sm border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        )}

        {(field.fieldType === "text" || field.fieldType === "date") && (
          <>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Live Value
              </label>
              <input
                type={field.fieldType === "date" ? "date" : "text"}
                value={field.value || ""}
                onChange={(e) => update({ value: e.target.value })}
                placeholder={field.placeholder || "Type to update canvas live..."}
                className="w-full px-2.5 py-1.5 text-sm border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Placeholder
                </label>
                <input
                  type="text"
                  value={field.placeholder || ""}
                  onChange={(e) => update({ placeholder: e.target.value })}
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Default
                </label>
                <input
                  type={field.fieldType === "date" ? "date" : "text"}
                  value={field.defaultValue || ""}
                  onChange={(e) => update({ defaultValue: e.target.value })}
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
          </>
        )}

        {(field.fieldType === "checkbox" || field.fieldType === "radio") && (
          <label className="flex items-center justify-between py-1 px-2.5 rounded-lg bg-slate-50 border border-slate-200 cursor-pointer">
            <span className="text-xs font-medium text-slate-700">Checked state</span>
            <input
              type="checkbox"
              checked={String(field.value) === "true"}
              onChange={(e) => {
                if (field.fieldType === "radio") {
                  dispatch({
                    type: "SET_RADIO_VALUE",
                    id,
                    groupName: field.groupName,
                    checked: e.target.checked,
                  });
                } else {
                  update({ value: e.target.checked.toString() });
                }
              }}
              className="w-4 h-4 accent-indigo-600 rounded"
            />
          </label>
        )}

        {field.fieldType === "radio" && (
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Radio Group Name
            </label>
            <input
              type="text"
              value={field.groupName || ""}
              onChange={(e) => update({ groupName: e.target.value })}
              placeholder="e.g. payment_method"
              className="w-full px-2.5 py-1.5 text-sm border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        )}

        {field.fieldType === "dropdown" && (
          <div className="space-y-2">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Selected Option
              </label>
              <select
                value={field.value || ""}
                onChange={(e) => update({ value: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="">None selected</option>
                {(field.options || []).map((opt, idx) => (
                  <option key={idx} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <label className="block text-xs font-medium text-slate-600">
              Dropdown Options
            </label>
            <div ref={optionsListRef} className="space-y-1.5 max-h-40 overflow-y-auto pr-0.5">
              {(field.options || []).map((opt, idx) => (
                <div key={idx} className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={opt}
                    onChange={(e) => {
                      const next = [...(field.options || [])];
                      const prevVal = next[idx];
                      next[idx] = e.target.value;
                      update({
                        options: next,
                        ...(field.value === prevVal ? { value: e.target.value } : {}),
                      });
                    }}
                    className="min-w-0 flex-1 px-2 py-1 text-xs border border-slate-300 rounded"
                  />
                  <button
                    type="button"
                    disabled={(field.options || []).length <= 1}
                    onClick={() => {
                      const removed = (field.options || [])[idx];
                      const next = (field.options || []).filter((_, i) => i !== idx);
                      update({
                        options: next,
                        ...(field.value === removed ? { value: "" } : {}),
                      });
                    }}
                    className="shrink-0 p-1 text-slate-400 hover:text-rose-600 disabled:opacity-30"
                    aria-label="Remove option"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={newOption}
                onChange={(e) => setNewOption(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddOption();
                  }
                }}
                placeholder="New option (optional)..."
                className="min-w-0 flex-1 px-2 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-indigo-500 outline-none"
              />
              <button
                type="button"
                onClick={handleAddOption}
                aria-label="Add option"
                title="Add option"
                className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-medium hover:bg-indigo-700"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>
          </div>
        )}

        {field.fieldType === "signature" && (
          <button
            type="button"
            onClick={() => onOpenSignatureModal(id)}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-xs font-medium border border-indigo-200"
          >
            <PenTool className="w-3.5 h-3.5" />
            {field.imageData ? "Change Signature" : "Draw or Choose Signature"}
          </button>
        )}

        {field.fieldType === "image" && (
          <button
            type="button"
            onClick={() => onOpenImagePicker(id)}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 text-xs font-medium border border-slate-200"
          >
            <ImagePlus className="w-3.5 h-3.5" />
            {field.imageData ? "Replace Image" : "Select Image (PNG / JPG)"}
          </button>
        )}

        <label className="flex items-center justify-between pt-1 cursor-pointer">
          <span className="text-xs font-medium text-slate-700">Required field</span>
          <input
            type="checkbox"
            checked={Boolean(field.required)}
            onChange={(e) => update({ required: e.target.checked })}
            className="w-4 h-4 accent-indigo-600 rounded"
          />
        </label>
      </div>

      {/* Position, Quick Center & Size */}
      <div className="pt-3 border-t border-slate-200 space-y-2.5">
        <div className="flex items-center justify-between">
          <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
            Position & Size (pt)
          </p>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() =>
                dispatch({ type: "ALIGN_SELECTED", alignment: "center", pageNumber: currentPage })
              }
              className="px-1.5 py-0.5 text-[10px] font-medium rounded border border-slate-200 hover:bg-indigo-50 hover:border-indigo-300 text-slate-600"
              title="Center horizontally on page"
            >
              Center H
            </button>
            <button
              type="button"
              onClick={() =>
                dispatch({ type: "ALIGN_SELECTED", alignment: "middle", pageNumber: currentPage })
              }
              className="px-1.5 py-0.5 text-[10px] font-medium rounded border border-slate-200 hover:bg-indigo-50 hover:border-indigo-300 text-slate-600"
              title="Center vertically on page"
            >
              Center V
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[11px] text-slate-500">X</label>
            <input
              type="number"
              value={Math.round(field.position?.x || 0)}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (!Number.isNaN(v)) {
                  update({ position: { x: Math.max(0, v), y: field.position.y } });
                }
              }}
              className="w-full px-2 py-1 text-xs border border-slate-300 rounded focus:ring-1 focus:ring-indigo-500 outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-500">Y</label>
            <input
              type="number"
              value={Math.round(field.position?.y || 0)}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (!Number.isNaN(v)) {
                  update({ position: { x: field.position.x, y: Math.max(0, v) } });
                }
              }}
              className="w-full px-2 py-1 text-xs border border-slate-300 rounded focus:ring-1 focus:ring-indigo-500 outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-500">Width</label>
            <input
              type="number"
              min={16}
              value={Math.round(field.width || 150)}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (!Number.isNaN(v) && v >= 1) {
                  update({ width: v });
                }
              }}
              onBlur={(e) => {
                const v = Number(e.target.value);
                if (!v || v < 16) update({ width: 16 });
              }}
              className="w-full px-2 py-1 text-xs border border-slate-300 rounded focus:ring-1 focus:ring-indigo-500 outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-500">Height</label>
            <input
              type="number"
              min={14}
              value={Math.round(field.height || 32)}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (!Number.isNaN(v) && v >= 1) {
                  update({ height: v });
                }
              }}
              onBlur={(e) => {
                const v = Number(e.target.value);
                if (!v || v < 14) update({ height: 14 });
              }}
              className="w-full px-2 py-1 text-xs border border-slate-300 rounded focus:ring-1 focus:ring-indigo-500 outline-none"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1">
            <span>Rotation</span>
            <div className="flex items-center gap-1.5">
              <span>{field.rotation || 0}°</span>
              {Boolean(field.rotation) && (
                <button
                  type="button"
                  onClick={() => update({ rotation: 0 })}
                  className="text-indigo-600 hover:text-indigo-800"
                  title="Reset rotation"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
          <input
            type="range"
            min={-180}
            max={180}
            step={5}
            value={field.rotation || 0}
            onChange={(e) => update({ rotation: Number(e.target.value) })}
            className="w-full accent-indigo-600"
          />
        </div>
      </div>

      {/* Typography & Colors */}
      {field.fieldType !== "signature" && field.fieldType !== "image" && (
        <div className="pt-3 border-t border-slate-200 space-y-2.5">
          <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
            Appearance
          </p>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] text-slate-500">Font</label>
              <select
                value={style.fontFamily || "Helvetica"}
                onChange={(e) => updateStyle({ fontFamily: e.target.value })}
                className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white"
              >
                <option value="Helvetica">Helvetica</option>
                <option value="TimesRoman">Times Roman</option>
                <option value="Courier">Courier</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-slate-500">Font Size</label>
              <input
                type="number"
                min={6}
                max={72}
                value={style.fontSize || 12}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  if (!Number.isNaN(v) && v >= 1) {
                    updateStyle({ fontSize: Math.min(72, v) });
                  }
                }}
                onBlur={(e) => {
                  const v = Number(e.target.value);
                  if (!v || v < 6) updateStyle({ fontSize: 6 });
                }}
                className="w-full px-2 py-1 text-xs border border-slate-300 rounded"
              />
            </div>
          </div>

          {/* Text Alignment */}
          <div>
            <label className="block text-[11px] text-slate-500 mb-1">Alignment</label>
            <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-lg">
              {[
                { id: "left", Icon: AlignLeft, label: "Align left" },
                { id: "center", Icon: AlignCenter, label: "Align center" },
                { id: "right", Icon: AlignRight, label: "Align right" },
              ].map((align) => {
                const IconComp = align.Icon;
                const active = (style.textAlign || "left") === align.id;
                return (
                  <button
                    key={align.id}
                    type="button"
                    aria-label={align.label}
                    onClick={() => updateStyle({ textAlign: align.id })}
                    className={`flex items-center justify-center py-1 rounded-md text-xs transition ${
                      active
                        ? "bg-white text-indigo-600 shadow-sm"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    <IconComp className="w-3.5 h-3.5" />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[11px] text-slate-500">Text</label>
              <input
                type="color"
                value={style.textColor || "#111827"}
                onChange={(e) => updateStyle({ textColor: e.target.value })}
                className="w-full h-8 p-0.5 border border-slate-300 rounded cursor-pointer"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500">Fill</label>
              <input
                type="color"
                value={
                  style.backgroundColor && style.backgroundColor !== "transparent"
                    ? style.backgroundColor
                    : "#ffffff"
                }
                onChange={(e) => updateStyle({ backgroundColor: e.target.value })}
                className="w-full h-8 p-0.5 border border-slate-300 rounded cursor-pointer"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500">Border</label>
              <input
                type="color"
                value={style.borderColor || "#cbd5e1"}
                onChange={(e) => updateStyle({ borderColor: e.target.value })}
                className="w-full h-8 p-0.5 border border-slate-300 rounded cursor-pointer"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 items-center">
            <div>
              <label className="block text-[11px] text-slate-500">Border Width</label>
              <input
                type="number"
                min={0}
                max={8}
                value={style.borderWidth ?? 1}
                onChange={(e) =>
                  updateStyle({ borderWidth: Math.max(0, Math.min(8, Number(e.target.value) || 0)) })
                }
                className="w-full px-2 py-1 text-xs border border-slate-300 rounded"
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-700 pt-4 cursor-pointer">
              <input
                type="checkbox"
                checked={style.backgroundColor === "transparent"}
                onChange={(e) =>
                  updateStyle({
                    backgroundColor: e.target.checked ? "transparent" : "#ffffff",
                  })
                }
                className="accent-indigo-600"
              />
              Transparent fill
            </label>
          </div>
        </div>
      )}
    </aside>
  );
};

export default PropertiesPanel;
