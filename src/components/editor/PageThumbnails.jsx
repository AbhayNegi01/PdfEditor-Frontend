import { useEffect, useRef, useState } from "react";
import { Document, Page } from "react-pdf";
import "../../utils/pdfWorker";
import {
  ArrowDown,
  ArrowUp,
  CopyPlus,
  FileOutput,
  Loader2,
  RotateCcw,
  RotateCw,
  Trash2,
} from "lucide-react";

const LazyThumbnail = ({ pageNumber, isActive, isChecked, onSelectPage, onToggleCheck }) => {
  const hostRef = useRef(null);
  const [visible, setVisible] = useState(pageNumber <= 6);

  useEffect(() => {
    if (visible) return;
    const el = hostRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "160px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [visible]);

  return (
    <div
      ref={hostRef}
      onClick={() => onSelectPage(pageNumber)}
      className={`group relative rounded-xl border p-2 cursor-pointer transition-all bg-white ${
        isActive
          ? "border-indigo-600 ring-2 ring-indigo-100 shadow-sm"
          : "border-slate-200 hover:border-slate-300"
      }`}
    >
      <div className="flex items-center justify-between mb-1.5 px-0.5">
        <label
          onClick={(e) => e.stopPropagation()}
          className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 cursor-pointer"
        >
          <input
            type="checkbox"
            checked={isChecked}
            onChange={() => onToggleCheck(pageNumber)}
            className="w-3.5 h-3.5 accent-indigo-600 rounded"
            aria-label={`Select page ${pageNumber}`}
          />
          <span>Page {pageNumber}</span>
        </label>
      </div>

      <div className="flex justify-center bg-slate-100 rounded-lg overflow-hidden min-h-[120px] items-center">
        {visible ? (
          <Page
            pageNumber={pageNumber}
            width={130}
            renderTextLayer={false}
            renderAnnotationLayer={false}
            loading={<div className="h-[140px] w-[100px] bg-slate-200 animate-pulse rounded" />}
          />
        ) : (
          <div className="h-[140px] w-[100px] bg-slate-200/70 rounded" />
        )}
      </div>
    </div>
  );
};

const PageThumbnails = ({
  pdfUrl,
  numPages,
  currentPage,
  pdfId,
  pageUpdating,
  onSelectPage,
  onApplyPageOperations,
  onExtractPages,
}) => {
  const [selectedPages, setSelectedPages] = useState([]);

  const toggleCheck = (pageNum) => {
    setSelectedPages((prev) =>
      prev.includes(pageNum)
        ? prev.filter((p) => p !== pageNum)
        : [...prev, pageNum].sort((a, b) => a - b)
    );
  };

  const buildBasePlan = () =>
    Array.from({ length: numPages }, (_, i) => ({
      sourcePage: i + 1,
      rotateDelta: 0,
    }));

  const handleRotatePage = (pageNum, delta = 90) => {
    const plan = buildBasePlan().map((item) =>
      item.sourcePage === pageNum ? { ...item, rotateDelta: delta } : item
    );
    onApplyPageOperations(plan);
  };

  const handleDuplicatePage = (pageNum) => {
    const plan = [];
    for (let i = 1; i <= numPages; i++) {
      plan.push({ sourcePage: i, rotateDelta: 0 });
      if (i === pageNum) {
        plan.push({ sourcePage: i, rotateDelta: 0 });
      }
    }
    onApplyPageOperations(plan);
  };

  const handleDeletePage = (pageNum) => {
    if (numPages <= 1) return;
    const plan = buildBasePlan().filter((item) => item.sourcePage !== pageNum);
    onApplyPageOperations(plan);
    if (currentPage > plan.length) {
      onSelectPage(plan.length);
    }
  };

  const handleMovePage = (pageNum, direction) => {
    const idx = pageNum - 1;
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= numPages) return;
    const plan = buildBasePlan();
    const [moved] = plan.splice(idx, 1);
    plan.splice(targetIdx, 0, moved);
    onApplyPageOperations(plan).then(() => onSelectPage(targetIdx + 1));
  };

  if (!pdfUrl || numPages === 0) {
    return (
      <div className="p-4 text-xs text-slate-500 text-center py-10">
        Load a PDF to inspect and organize pages.
      </div>
    );
  }

  return (
    <div className="p-3 space-y-3 relative">
      {pageUpdating && (
        <div className="flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-medium border border-indigo-200">
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
          <span>Updating pages...</span>
        </div>
      )}

      {selectedPages.length > 0 && pdfId && (
        <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-2.5 space-y-2">
          <p className="text-xs font-medium text-indigo-900">
            {selectedPages.length} page(s) selected
          </p>
          <div className="flex gap-1.5">
            <button
              type="button"
              disabled={pageUpdating}
              onClick={() => onExtractPages(selectedPages, false)}
              className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50"
            >
              <FileOutput className="w-3.5 h-3.5" /> Extract PDF
            </button>
            <button
              type="button"
              disabled={pageUpdating}
              onClick={() => onExtractPages(selectedPages, true)}
              className="px-2 py-1.5 text-[11px] font-medium bg-white border border-indigo-200 text-indigo-700 rounded-lg hover:bg-indigo-100 disabled:opacity-50"
            >
              Save Copy
            </button>
          </div>
        </div>
      )}

      <Document key={pdfUrl} file={pdfUrl} loading={null} error={null}>
        <div className="space-y-3">
          {Array.from({ length: numPages }, (_, i) => i + 1).map((pageNum) => (
            <div key={pageNum} className="space-y-1">
              <LazyThumbnail
                pageNumber={pageNum}
                isActive={currentPage === pageNum}
                isChecked={selectedPages.includes(pageNum)}
                onSelectPage={onSelectPage}
                onToggleCheck={toggleCheck}
              />
              <div className="flex items-center justify-center gap-1 px-1">
                <button
                  type="button"
                  disabled={pageUpdating}
                  onClick={() => handleRotatePage(pageNum, -90)}
                  className="p-1 rounded hover:bg-slate-200 text-slate-600 disabled:opacity-30"
                  title="Rotate 90° anticlockwise"
                  aria-label={`Rotate page ${pageNum} anticlockwise`}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={pageUpdating}
                  onClick={() => handleRotatePage(pageNum, 90)}
                  className="p-1 rounded hover:bg-slate-200 text-slate-600 disabled:opacity-30"
                  title="Rotate 90° clockwise"
                  aria-label={`Rotate page ${pageNum} clockwise`}
                >
                  <RotateCw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={pageUpdating || pageNum === 1}
                  onClick={() => handleMovePage(pageNum, -1)}
                  className="p-1 rounded hover:bg-slate-200 text-slate-600 disabled:opacity-30"
                  title="Move page up"
                  aria-label={`Move page ${pageNum} up`}
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={pageUpdating || pageNum === numPages}
                  onClick={() => handleMovePage(pageNum, 1)}
                  className="p-1 rounded hover:bg-slate-200 text-slate-600 disabled:opacity-30"
                  title="Move page down"
                  aria-label={`Move page ${pageNum} down`}
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={pageUpdating}
                  onClick={() => handleDuplicatePage(pageNum)}
                  className="p-1 rounded hover:bg-slate-200 text-slate-600 disabled:opacity-30"
                  title="Duplicate page"
                  aria-label={`Duplicate page ${pageNum}`}
                >
                  <CopyPlus className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={pageUpdating || numPages <= 1}
                  onClick={() => handleDeletePage(pageNum)}
                  className="p-1 rounded hover:bg-rose-100 text-rose-600 disabled:opacity-30"
                  title="Delete page"
                  aria-label={`Delete page ${pageNum}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </Document>
    </div>
  );
};

export default PageThumbnails;
