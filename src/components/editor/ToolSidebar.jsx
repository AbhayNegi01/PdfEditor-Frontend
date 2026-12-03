import { useState } from "react";
import { useDrag } from "react-dnd";
import {
  Calendar,
  CheckSquare,
  ChevronDownSquare,
  CircleDot,
  ImagePlus,
  Layers,
  PenTool,
  Type,
} from "lucide-react";
import PageThumbnails from "./PageThumbnails";

const ELEMENT_TYPES = [
  { type: "text", label: "Text Field", hint: "Single or multi-line", Icon: Type },
  { type: "checkbox", label: "Checkbox", hint: "Boolean toggle", Icon: CheckSquare },
  { type: "radio", label: "Radio Button", hint: "Grouped choice", Icon: CircleDot },
  { type: "dropdown", label: "Dropdown", hint: "Custom option list", Icon: ChevronDownSquare },
  { type: "date", label: "Date Field", hint: "Formatted date", Icon: Calendar },
  { type: "signature", label: "Signature", hint: "Draw or reuse", Icon: PenTool },
  { type: "image", label: "Image", hint: "PNG or JPEG", Icon: ImagePlus },
];

const DraggableToolItem = (props) => {
  const { type, label, hint, onQuickAdd } = props;
  const ToolIcon = props.Icon;
  const [{ isDragging }, drag] = useDrag(() => ({
    type: "FIELD",
    item: { fieldType: type },
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
  }));

  return (
    <button
      ref={drag}
      type="button"
      onClick={() => onQuickAdd?.(type)}
      className={`w-full flex items-center gap-3 p-2.5 rounded-xl border border-slate-200 bg-white hover:border-indigo-300 hover:bg-indigo-50/50 text-left cursor-grab active:cursor-grabbing transition group ${
        isDragging ? "opacity-50 ring-2 ring-indigo-400" : ""
      }`}
    >
      <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
        <ToolIcon className="w-4 h-4" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold text-slate-800 truncate">{label}</p>
        <p className="text-[11px] text-slate-500 truncate">{hint}</p>
      </div>
    </button>
  );
};

const ToolSidebar = ({
  pdfId,
  pdfUrl,
  numPages,
  currentPage,
  pageUpdating,
  savedSignatures = [],
  onSelectPage,
  onQuickAddField,
  onInsertSavedSignature,
  onApplyPageOperations,
  onExtractPages,
}) => {
  const [activeTab, setActiveTab] = useState("elements"); // 'elements' | 'pages'

  return (
    <aside className="flex flex-col h-full">
      <div className="grid grid-cols-2 border-b border-slate-200 bg-slate-50/70">
        <button
          type="button"
          onClick={() => setActiveTab("elements")}
          className={`flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold border-b-2 transition ${
            activeTab === "elements"
              ? "border-indigo-600 text-indigo-600 bg-white"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Type className="w-3.5 h-3.5" />
          Elements
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("pages")}
          className={`flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold border-b-2 transition ${
            activeTab === "pages"
              ? "border-indigo-600 text-indigo-600 bg-white"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          Pages {numPages > 0 ? `(${numPages})` : ""}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {activeTab === "elements" ? (
          <div className="p-3 space-y-5">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2 px-1">
                Drag or Click to Add
              </p>
              <div className="space-y-2">
                {ELEMENT_TYPES.map((item) => (
                  <DraggableToolItem
                    key={item.type}
                    {...item}
                    onQuickAdd={onQuickAddField}
                  />
                ))}
              </div>
            </div>

            {savedSignatures.length > 0 && (
              <div className="pt-3 border-t border-slate-200">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2 px-1">
                  Saved Signatures
                </p>
                <div className="space-y-1.5">
                  {savedSignatures.map((sig) => (
                    <button
                      key={sig._id}
                      type="button"
                      onClick={() => onInsertSavedSignature?.(sig)}
                      className="w-full flex items-center gap-2 p-2 rounded-lg border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 bg-white text-left transition"
                    >
                      <img
                        src={sig.imageData}
                        alt={sig.name}
                        className="h-7 w-14 object-contain bg-slate-50 rounded border border-slate-100"
                      />
                      <span className="text-xs font-medium text-slate-700 truncate">
                        {sig.name}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <PageThumbnails
            pdfId={pdfId}
            pdfUrl={pdfUrl}
            numPages={numPages}
            currentPage={currentPage}
            pageUpdating={pageUpdating}
            onSelectPage={onSelectPage}
            onApplyPageOperations={onApplyPageOperations}
            onExtractPages={onExtractPages}
          />
        )}
      </div>
    </aside>
  );
};

export default ToolSidebar;
