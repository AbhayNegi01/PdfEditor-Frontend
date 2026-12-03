import { X } from "lucide-react";

const PreviewModal = ({
  showPreview,
  isPreviewLoading,
  previewUrl,
  closePreview,
}) => {
  if (!showPreview && !isPreviewLoading) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-5xl h-[88vh] flex flex-col overflow-hidden">
        <div className="flex justify-between items-center px-5 py-3.5 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">Flattened PDF Preview</h2>
          <button
            type="button"
            onClick={closePreview}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 text-sm font-medium"
            aria-label="Close preview modal"
          >
            <X className="w-4 h-4" /> Close
          </button>
        </div>

        <div className="flex-1 bg-slate-100 p-3 flex">
          {isPreviewLoading ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-3 text-slate-600 text-sm">
              <div className="animate-spin rounded-full h-10 w-10 border-2 border-indigo-600 border-t-transparent" />
              <span>Rendering preview...</span>
            </div>
          ) : previewUrl ? (
            <iframe
              src={previewUrl}
              className="w-full h-full border border-slate-300 rounded-xl bg-white"
              title="PDF Preview"
            />
          ) : (
            <div className="flex-1 flex items-center justify-center text-slate-500 text-sm">
              No preview available.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PreviewModal;
