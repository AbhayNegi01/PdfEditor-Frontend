import { useCallback, useEffect, useRef, useState } from "react";
import { Document, Page } from "react-pdf";
import "../utils/pdfWorker";
import { useDrop } from "react-dnd";
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import PdfFieldOverlay from "./PdfFieldOverlay";
import { createFieldTemplate, screenToPdfRect } from "../utils/pdfHelper";

const BASE_FIT_WIDTH = 780;

const PdfViewer = ({
  pdfUrl,
  numPages,
  currentPage,
  setNumPages,
  setCurrentPage,
  state,
  dispatch,
  onOpenSignatureModal,
  onOpenImagePicker,
}) => {
  const scrollWrapRef = useRef(null);
  const pageSurfaceRef = useRef(null);
  const [zoom, setZoom] = useState(1);
  const [containerWidth, setContainerWidth] = useState(BASE_FIT_WIDTH);

  useEffect(() => {
    const el = scrollWrapRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect?.width;
      if (width) {
        setContainerWidth(Math.max(300, Math.min(920, width - 48)));
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const currentDims = state.pageDimensions[currentPage] || { width: 612, height: 792 };
  const renderedWidth = Math.round(containerWidth * zoom);
  const scale = renderedWidth / currentDims.width;
  const renderedHeight = Math.round(currentDims.height * scale);

  const handleFitWidth = () => setZoom(1);

  const handleFitPage = () => {
    const el = scrollWrapRef.current;
    if (!el) return;
    const availH = Math.max(400, el.clientHeight - 72);
    const widthNeededForHeight = (availH * currentDims.width) / currentDims.height;
    const nextZoom = Math.max(0.4, Math.min(2, widthNeededForHeight / containerWidth));
    setZoom(Math.round(nextZoom * 100) / 100);
  };

  const [{ isOver }, drop] = useDrop(
    () => ({
      accept: "FIELD",
      drop: (item, monitor) => {
        if (!pageSurfaceRef.current) return;
        const surfaceRect = pageSurfaceRef.current.getBoundingClientRect();
        const clientOffset = monitor.getClientOffset();
        if (!clientOffset) return;

        const pxX = Math.max(0, clientOffset.x - surfaceRect.left - 40);
        const pxY = Math.max(0, clientOffset.y - surfaceRect.top - 16);
        const pt = screenToPdfRect({ x: pxX, y: pxY, width: 150, height: 32 }, scale);
        const newField = createFieldTemplate(item.fieldType, currentPage, pt);

        dispatch({ type: "ADD_FIELD", field: newField });
      },
      collect: (monitor) => ({
        isOver: monitor.isOver(),
      }),
    }),
    [currentPage, scale, dispatch]
  );

  const attachDropRef = useCallback(
    (node) => {
      pageSurfaceRef.current = node;
      drop(node);
    },
    [drop]
  );

  return (
    <div className="flex flex-col h-full bg-slate-100">
      {/* Canvas Sub-Toolbar (Page Nav + Zoom) */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2 bg-white border-b border-slate-200 text-xs">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage <= 1}
            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40"
            aria-label="Previous page"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="px-2.5 py-1 font-medium text-slate-700">
            Page{" "}
            <input
              type="number"
              min={1}
              max={Math.max(1, numPages)}
              value={currentPage}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (v >= 1 && v <= numPages) setCurrentPage(v);
              }}
              className="w-11 text-center border border-slate-200 rounded py-0.5 mx-1"
            />{" "}
            of {numPages || 1}
          </span>
          <button
            type="button"
            onClick={() => setCurrentPage((p) => Math.min(numPages, p + 1))}
            disabled={currentPage >= numPages}
            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40"
            aria-label="Next page"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.5, Math.round((z - 0.15) * 100) / 100))}
            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50"
            title="Zoom out"
            aria-label="Zoom out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="w-12 text-center font-medium text-slate-700">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.5, Math.round((z + 0.15) * 100) / 100))}
            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50"
            title="Zoom in"
            aria-label="Zoom in"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleFitWidth}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 font-medium"
            title="Fit width"
          >
            <Maximize2 className="w-3.5 h-3.5" /> Fit Width
          </button>
          <button
            type="button"
            onClick={handleFitPage}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 font-medium"
            title="Fit page"
          >
            <Minimize2 className="w-3.5 h-3.5" /> Fit Page
          </button>
        </div>
      </div>

      {/* Scrollable PDF Stage */}
      <div
        ref={scrollWrapRef}
        onMouseDown={() => dispatch({ type: "SELECT_FIELD", id: null })}
        className="flex-1 overflow-auto p-6 flex justify-center items-start"
      >
        {pdfUrl ? (
          <div
            ref={attachDropRef}
            onMouseDown={(e) => e.stopPropagation()}
            className={`relative bg-white shadow-xl border transition-all ${
              isOver ? "ring-4 ring-indigo-300 border-indigo-500" : "border-slate-300"
            }`}
            style={{ width: `${renderedWidth}px`, minHeight: `${renderedHeight}px` }}
          >
            {state.snapToGrid && (
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none z-10 opacity-45"
                style={{
                  backgroundImage:
                    "radial-gradient(circle, #6366f1 1px, transparent 1px)",
                  backgroundSize: `${Math.max(4, state.gridSize * scale)}px ${Math.max(
                    4,
                    state.gridSize * scale
                  )}px`,
                }}
              />
            )}
            <Document
              key={pdfUrl}
              file={pdfUrl}
              onLoadSuccess={({ numPages: total }) => setNumPages(total)}
              loading={
                <div className="flex items-center justify-center h-[600px] text-sm text-slate-500">
                  Rendering PDF...
                </div>
              }
              error={
                <div className="flex items-center justify-center h-[400px] text-sm text-rose-600">
                  Failed to render PDF document.
                </div>
              }
            >
              <Page
                pageNumber={currentPage}
                width={renderedWidth}
                renderTextLayer={false}
                renderAnnotationLayer={false}
                onLoadSuccess={(page) => {
                  const viewport = page.getViewport({ scale: 1 });
                  const existing = state.pageDimensions[currentPage];
                  if (
                    !existing ||
                    Math.abs(existing.width - viewport.width) > 0.5 ||
                    Math.abs(existing.height - viewport.height) > 0.5
                  ) {
                    dispatch({
                      type: "SET_PAGE_DIMENSIONS",
                      pageNumber: currentPage,
                      dimensions: { width: viewport.width, height: viewport.height },
                    });
                  }
                }}
                loading={null}
              />
            </Document>

            <PdfFieldOverlay
              fields={state.fields}
              currentPage={currentPage}
              scale={scale}
              selectedIds={state.selectedIds}
              pageDims={currentDims}
              snapToGrid={state.snapToGrid}
              gridSize={state.gridSize}
              showGuides={state.showGuides}
              onSelectField={(id, additive) =>
                dispatch({ type: "SELECT_FIELD", id, additive })
              }
              onStartInteraction={() => dispatch({ type: "START_INTERACTION" })}
              onCommitInteraction={(id, patch) =>
                dispatch({ type: "COMMIT_INTERACTION", id, patch })
              }
              onUpdateField={(id, patch, skipHistory) =>
                dispatch({ type: "UPDATE_FIELD", id, patch, skipHistory })
              }
              onSetRadio={(id, groupName, checked) =>
                dispatch({ type: "SET_RADIO_VALUE", id, groupName, checked })
              }
              onDeleteField={(id) => dispatch({ type: "DELETE_FIELDS", ids: [id] })}
              onDuplicateField={(id) => dispatch({ type: "DUPLICATE_FIELDS", ids: [id] })}
              onOpenSignatureModal={onOpenSignatureModal}
              onOpenImagePicker={onOpenImagePicker}
            />
          </div>
        ) : (
          <div className="my-16 text-center max-w-md bg-white border border-dashed border-slate-300 rounded-2xl p-10 shadow-sm">
            <p className="text-base font-semibold text-slate-800 mb-1">No PDF loaded</p>
            <p className="text-sm text-slate-500">
              Choose a PDF file from the toolbar above to start placing fields and signatures.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default PdfViewer;
