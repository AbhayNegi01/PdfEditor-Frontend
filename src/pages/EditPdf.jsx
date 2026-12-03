import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  CheckCircle2,
  CloudUpload,
  Download,
  Eye,
  Loader2,
  PanelLeft,
  PanelRight,
  Redo2,
  Save,
  Undo2,
  Upload,
} from "lucide-react";
import PdfViewer from "../components/PdfViewer";
import PreviewModal from "../components/PreviewModal";
import ToolSidebar from "../components/editor/ToolSidebar";
import PropertiesPanel from "../components/editor/PropertiesPanel";
import SignatureModal from "../components/editor/SignatureModal";
import { usePdf } from "../hooks/usePdf";
import { useToast } from "../context/ToastContext";
import { createFieldTemplate } from "../utils/pdfHelper";

const EditPdf = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [localFile, setLocalFile] = useState(null);
  const [showPreview, setShowPreview] = useState(false);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [leftOpen, setLeftOpen] = useState(() =>
    typeof window === "undefined" ? true : window.innerWidth >= 768
  );
  const [rightOpen, setRightOpen] = useState(() =>
    typeof window === "undefined" ? true : window.innerWidth >= 1024
  );

  const [sigModalState, setSigModalState] = useState({ open: false, targetFieldId: null });
  const imageInputRef = useRef(null);
  const imageTargetFieldIdRef = useRef(null);

  const {
    state,
    dispatch,
    selectedFields,
    pdfUrl,
    numPages,
    setNumPages,
    currentPage,
    setCurrentPage,
    loading,
    saving,
    pageUpdating,
    savedSignatures,
    handleSave,
    uploadNewPdf,
    generatePreviewPdf,
    downloadExportedPdf,
    applyPageOperations,
    extractPages,
    addSignatureRecord,
    deleteSignatureRecord,
  } = usePdf(id, localFile);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      toast.error("Please select a valid PDF file (.pdf).");
      return;
    }
    setLocalFile(file);
  };

  const handleSaveOrUpload = useCallback(async () => {
    if (id) {
      await handleSave();
      return;
    }
    if (!localFile) {
      toast.error("Choose a PDF file first before uploading.");
      return;
    }
    const created = await uploadNewPdf(localFile);
    if (created?._id) {
      setLocalFile(null);
      navigate(`/edit/${created._id}`, { replace: true });
    }
  }, [id, localFile, handleSave, uploadNewPdf, navigate, toast]);

  const handlePreview = useCallback(async () => {
    if (!pdfUrl) return;
    try {
      setIsPreviewLoading(true);
      setShowPreview(true);
      const url = await generatePreviewPdf();
      setPreviewUrl(url);
    } catch {
      toast.error("Could not generate PDF preview.");
      setShowPreview(false);
    } finally {
      setIsPreviewLoading(false);
    }
  }, [pdfUrl, generatePreviewPdf, toast]);

  const closePreview = useCallback(() => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setShowPreview(false);
  }, [previewUrl]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e) => {
      const target = e.target;
      const isEditingText =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      const mod = e.ctrlKey || e.metaKey;

      if (mod && e.key.toLowerCase() === "s") {
        e.preventDefault();
        handleSaveOrUpload().catch(() => {});
        return;
      }

      if (e.key === "Escape") {
        dispatch({ type: "SELECT_FIELD", id: null });
        return;
      }

      if (isEditingText) return;

      if (mod && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) {
          dispatch({ type: "REDO" });
        } else {
          dispatch({ type: "UNDO" });
        }
      } else if (mod && e.key.toLowerCase() === "y") {
        e.preventDefault();
        dispatch({ type: "REDO" });
      } else if (mod && e.key.toLowerCase() === "d") {
        e.preventDefault();
        dispatch({ type: "DUPLICATE_FIELDS" });
      } else if (mod && e.key.toLowerCase() === "a") {
        e.preventDefault();
        dispatch({ type: "SELECT_ALL_ON_PAGE", pageNumber: currentPage });
      } else if (e.key === "Delete" || e.key === "Backspace") {
        if (state.selectedIds.length > 0) {
          e.preventDefault();
          dispatch({ type: "DELETE_FIELDS" });
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [currentPage, dispatch, handleSaveOrUpload, state.selectedIds.length]);

  const handleQuickAddField = (fieldType) => {
    if (!pdfUrl) {
      toast.info("Load a PDF document first to add fields.");
      return;
    }
    const offset = (state.fields.filter((f) => f.pageNumber === currentPage).length % 6) * 18;
    const field = createFieldTemplate(fieldType, currentPage, {
      x: 72 + offset,
      y: 90 + offset,
    });
    dispatch({ type: "ADD_FIELD", field });
    if (fieldType === "signature") {
      setSigModalState({ open: true, targetFieldId: field.clientId });
    } else if (fieldType === "image") {
      imageTargetFieldIdRef.current = field.clientId;
      imageInputRef.current?.click();
    }
  };

  const handleInsertSavedSignature = (sig) => {
    if (!pdfUrl) {
      toast.info("Load a PDF document first.");
      return;
    }
    const field = createFieldTemplate(
      "signature",
      currentPage,
      { x: 90, y: 120 },
      {
        label: sig.name,
        imageData: sig.imageData,
        signatureId: sig._id,
        width: 180,
        height: 68,
      }
    );
    dispatch({ type: "ADD_FIELD", field });
  };

  const handleApplySignature = ({ imageData, signatureId }) => {
    if (sigModalState.targetFieldId) {
      dispatch({
        type: "UPDATE_FIELD",
        id: sigModalState.targetFieldId,
        patch: { imageData, signatureId },
      });
    } else {
      const field = createFieldTemplate(
        "signature",
        currentPage,
        { x: 90, y: 120 },
        { imageData, signatureId }
      );
      dispatch({ type: "ADD_FIELD", field });
    }
  };

  const handleImageFileSelected = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/jpg"].includes(file.type)) {
      toast.error("Please select a PNG or JPEG image.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const targetId = imageTargetFieldIdRef.current;
      if (targetId) {
        dispatch({
          type: "UPDATE_FIELD",
          id: targetId,
          patch: { imageData: String(reader.result || "") },
        });
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] bg-slate-100 overflow-hidden">
      {/* Top Editor Action Bar */}
      <div className="bg-white border-b border-slate-200 px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900 truncate max-w-[180px] sm:max-w-xs">
              {state.docName}
            </p>
            <div className="flex items-center gap-2 text-[11px] text-slate-500">
              {saving ? (
                <span className="inline-flex items-center gap-1 text-indigo-600">
                  <Loader2 className="w-3 h-3 animate-spin" /> Saving...
                </span>
              ) : state.isDirty ? (
                <span className="text-amber-600 font-medium">Unsaved changes</span>
              ) : id ? (
                <span className="inline-flex items-center gap-1 text-emerald-600">
                  <CheckCircle2 className="w-3 h-3" /> Saved
                </span>
              ) : (
                <span>Local draft</span>
              )}
            </div>
          </div>
        </div>

        {/* Center Undo/Redo & Panel Toggles */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setLeftOpen((v) => !v)}
            className={`p-2 rounded-lg border text-xs ${
              leftOpen
                ? "bg-slate-100 border-slate-300 text-slate-800"
                : "border-slate-200 text-slate-500 hover:bg-slate-50"
            }`}
            title="Toggle tools sidebar"
            aria-label="Toggle left sidebar"
          >
            <PanelLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => dispatch({ type: "UNDO" })}
            disabled={state.past.length === 0}
            className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-35 text-slate-700"
            title="Undo (Ctrl+Z)"
            aria-label="Undo"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => dispatch({ type: "REDO" })}
            disabled={state.future.length === 0}
            className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-35 text-slate-700"
            title="Redo (Ctrl+Y)"
            aria-label="Redo"
          >
            <Redo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setRightOpen((v) => !v)}
            className={`p-2 rounded-lg border text-xs ${
              rightOpen
                ? "bg-slate-100 border-slate-300 text-slate-800"
                : "border-slate-200 text-slate-500 hover:bg-slate-50"
            }`}
            title="Toggle properties panel"
            aria-label="Toggle right sidebar"
          >
            <PanelRight className="w-4 h-4" />
          </button>
        </div>

        {/* Right Document Actions */}
        <div className="flex items-center gap-2">
          {!id && (
            <>
              <label
                htmlFor="editor-pdf-upload"
                className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Choose PDF</span>
              </label>
              <input
                id="editor-pdf-upload"
                type="file"
                accept=".pdf,application/pdf"
                onChange={handleFileChange}
                className="hidden"
              />
            </>
          )}

          <button
            type="button"
            onClick={handlePreview}
            disabled={!pdfUrl || isPreviewLoading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-40 text-xs font-medium text-slate-700"
          >
            {isPreviewLoading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Eye className="w-3.5 h-3.5" />
            )}
            <span className="hidden sm:inline">Preview</span>
          </button>

          <button
            type="button"
            onClick={() => downloadExportedPdf({ markCompleted: Boolean(id) })}
            disabled={!pdfUrl || saving}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-40 text-xs font-medium text-slate-700"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Export PDF</span>
          </button>

          <button
            type="button"
            onClick={handleSaveOrUpload}
            disabled={saving || (!id && !localFile)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-xs font-semibold text-white shadow-sm transition"
          >
            {saving ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : id ? (
              <Save className="w-3.5 h-3.5" />
            ) : (
              <CloudUpload className="w-3.5 h-3.5" />
            )}
            <span>{id ? "Save" : "Save to Workspace"}</span>
          </button>
        </div>
      </div>

      {/* Main 3-Pane Workspace */}
      {loading && id ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-3 text-slate-500">
          <Loader2 className="w-10 h-10 animate-spin text-indigo-600" />
          <p className="text-sm font-medium">Loading PDF workspace...</p>
        </div>
      ) : (
        <div className="relative flex-1 flex min-h-0 overflow-hidden">
          {leftOpen && (
            <div className="absolute md:static inset-y-0 left-0 z-30 w-64 shrink-0 bg-white border-r border-slate-200 overflow-hidden flex flex-col shadow-xl md:shadow-none">
              <ToolSidebar
                pdfId={id}
                pdfUrl={pdfUrl}
                numPages={numPages}
                currentPage={currentPage}
                pageUpdating={pageUpdating}
                savedSignatures={savedSignatures}
                onSelectPage={setCurrentPage}
                onQuickAddField={handleQuickAddField}
                onInsertSavedSignature={handleInsertSavedSignature}
                onApplyPageOperations={applyPageOperations}
                onExtractPages={extractPages}
              />
            </div>
          )}

          <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
            <PdfViewer
              pdfUrl={pdfUrl}
              numPages={numPages}
              currentPage={currentPage}
              setNumPages={setNumPages}
              setCurrentPage={setCurrentPage}
              state={state}
              dispatch={dispatch}
              onOpenSignatureModal={(fieldId) =>
                setSigModalState({ open: true, targetFieldId: fieldId })
              }
              onOpenImagePicker={(fieldId) => {
                imageTargetFieldIdRef.current = fieldId;
                imageInputRef.current?.click();
              }}
            />
          </div>

          {rightOpen && (
            <div className="absolute md:static inset-y-0 right-0 z-30 w-72 shrink-0 bg-white border-l border-slate-200 overflow-y-auto shadow-xl md:shadow-none">
              <PropertiesPanel
                selectedFields={selectedFields}
                currentPage={currentPage}
                state={state}
                dispatch={dispatch}
                onOpenSignatureModal={(fieldId) =>
                  setSigModalState({ open: true, targetFieldId: fieldId })
                }
                onOpenImagePicker={(fieldId) => {
                  imageTargetFieldIdRef.current = fieldId;
                  imageInputRef.current?.click();
                }}
              />
            </div>
          )}
        </div>
      )}

      <input
        ref={imageInputRef}
        type="file"
        accept="image/png,image/jpeg"
        onChange={handleImageFileSelected}
        className="hidden"
      />

      <SignatureModal
        isOpen={sigModalState.open}
        onClose={() => setSigModalState({ open: false, targetFieldId: null })}
        onApplySignature={handleApplySignature}
        savedSignatures={savedSignatures}
        onSaveSignature={addSignatureRecord}
        onDeleteSignature={deleteSignatureRecord}
      />

      <PreviewModal
        showPreview={showPreview}
        isPreviewLoading={isPreviewLoading}
        previewUrl={previewUrl}
        closePreview={closePreview}
      />
    </div>
  );
};

export default EditPdf;
