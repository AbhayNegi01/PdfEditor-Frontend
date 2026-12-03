import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { PDFDocument } from "pdf-lib";
import { editorReducer, initialEditorState } from "../context/editorReducer";
import { getErrorMessage, pdfApi, signatureApi } from "../services/api";
import {
  applyLocalPagePlan,
  generateClientPdfBlobUrl,
  validateRequiredFields,
} from "../utils/pdfHelper";
import { useToast } from "../context/ToastContext";

export const usePdf = (pdfId, localFile) => {
  const toast = useToast();
  const [state, dispatch] = useReducer(editorReducer, initialEditorState);

  const [pdfSourceUrl, setPdfSourceUrl] = useState(null);
  const [pdfBytes, setPdfBytes] = useState(null);
  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pageUpdating, setPageUpdating] = useState(false);
  const [savedSignatures, setSavedSignatures] = useState([]);

  const blobUrlRef = useRef(null);
  const loadSeqRef = useRef(0);
  const autosaveTimerRef = useRef(null);
  const latestStateRef = useRef(state);
  latestStateRef.current = state;

  const revokeSourceBlob = useCallback(() => {
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }
  }, []);

  const extractPageDimsFromBytes = useCallback(async (bytes) => {
    const doc = await PDFDocument.load(bytes);
    const dims = {};
    doc.getPages().forEach((page, index) => {
      const { width, height } = page.getSize();
      const angle = ((page.getRotation()?.angle || 0) % 360 + 360) % 360;
      dims[index + 1] =
        angle === 90 || angle === 270
          ? { width: height, height: width }
          : { width, height };
    });
    return dims;
  }, []);

  const loadSignatures = useCallback(async () => {
    try {
      const res = await signatureApi.list();
      setSavedSignatures(res.data?.data || []);
    } catch {
      // Non-blocking if user isn't authenticated yet
    }
  }, []);

  const loadPdfFromBackend = useCallback(async () => {
    if (!pdfId) return;
    const seq = ++loadSeqRef.current;
    try {
      setLoading(true);
      const [metaRes, fileRes] = await Promise.all([
        pdfApi.getById(pdfId),
        pdfApi.getFileBuffer(pdfId),
      ]);
      if (seq !== loadSeqRef.current) return;

      const data = metaRes.data.data;
      const bytes = new Uint8Array(fileRes.data);
      const dims = await extractPageDimsFromBytes(bytes);
      if (seq !== loadSeqRef.current) return;

      revokeSourceBlob();
      const blobUrl = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
      blobUrlRef.current = blobUrl;

      setPdfBytes(bytes);
      setPdfSourceUrl(blobUrl);
      setNumPages(Object.keys(dims).length || data.pageCount || 1);
      setCurrentPage(1);

      dispatch({
        type: "INIT_DOCUMENT",
        fields: data.fields || [],
        coordinateSpace: data.coordinateSpace || "pdfPoints",
        docName: data.name,
        status: data.status === "completed" ? "completed" : "draft",
        pageDimensions: dims,
        lastSavedAt: data.updatedAt ? new Date(data.updatedAt) : null,
      });
    } catch (err) {
      if (seq === loadSeqRef.current) {
        toast.error(getErrorMessage(err, "Failed to load PDF document"));
      }
    } finally {
      if (seq === loadSeqRef.current) {
        setLoading(false);
      }
    }
  }, [pdfId, extractPageDimsFromBytes, revokeSourceBlob, toast]);

  const loadLocalFile = useCallback(
    async (file) => {
      if (!file) return;
      const seq = ++loadSeqRef.current;
      try {
        setLoading(true);
        const arrayBuf = await file.arrayBuffer();
        if (seq !== loadSeqRef.current) return;

        const bytes = new Uint8Array(arrayBuf);
        const dims = await extractPageDimsFromBytes(bytes);
        if (seq !== loadSeqRef.current) return;

        revokeSourceBlob();
        const blobUrl = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
        blobUrlRef.current = blobUrl;

        setPdfBytes(bytes);
        setPdfSourceUrl(blobUrl);
        setNumPages(Object.keys(dims).length || 1);
        setCurrentPage(1);

        dispatch({
          type: "INIT_DOCUMENT",
          fields: [],
          coordinateSpace: "pdfPoints",
          docName: file.name,
          status: "draft",
          pageDimensions: dims,
        });
      } catch {
        if (seq === loadSeqRef.current) {
          toast.error("Could not read the selected PDF file. It may be corrupted.");
        }
      } finally {
        if (seq === loadSeqRef.current) {
          setLoading(false);
        }
      }
    },
    [extractPageDimsFromBytes, revokeSourceBlob, toast]
  );

  useEffect(() => {
    loadSignatures();
  }, [loadSignatures]);

  useEffect(() => {
    const seqController = loadSeqRef;
    if (localFile) {
      loadLocalFile(localFile);
    } else if (pdfId) {
      loadPdfFromBackend();
    } else {
      seqController.current++;
      revokeSourceBlob();
      setPdfBytes(null);
      setPdfSourceUrl(null);
      setNumPages(0);
      setCurrentPage(1);
      dispatch({ type: "INIT_DOCUMENT", fields: [] });
    }
    return () => {
      seqController.current++;
      revokeSourceBlob();
    };
  }, [pdfId, localFile, loadLocalFile, loadPdfFromBackend, revokeSourceBlob]);

  // Warn user on browser close/refresh when unsaved changes exist
  useEffect(() => {
    const handler = (e) => {
      if (state.isDirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [state.isDirty]);

  const serializeFields = useCallback((fields) => {
    return fields.map((f) => ({
      ...(f._id && /^[a-f\d]{24}$/i.test(f._id) ? { _id: f._id } : {}),
      clientId: f.clientId,
      fieldType: f.fieldType,
      label: f.label || "",
      placeholder: f.placeholder || "",
      defaultValue: f.defaultValue ?? "",
      value: f.value ?? "",
      required: Boolean(f.required),
      groupName: f.groupName || "",
      signatureId: f.signatureId || "",
      imageData: f.imageData || "",
      pageNumber: Number(f.pageNumber) || 1,
      rotation: Number(f.rotation) || 0,
      position: {
        x: Number(f.position?.x) || 0,
        y: Number(f.position?.y) || 0,
      },
      width: Math.max(10, Number(f.width) || 150),
      height: Math.max(10, Number(f.height) || 32),
      options: Array.isArray(f.options) ? f.options : [],
      style: f.style || {},
    }));
  }, []);

  const handleSave = useCallback(
    async ({ silent = false } = {}) => {
      if (!pdfId) return null;
      const snapshot = latestStateRef.current;
      try {
        setSaving(true);
        const res = await pdfApi.update(pdfId, {
          name: (snapshot.docName || "").trim() || "Untitled Document.pdf",
          status: snapshot.status === "completed" ? "completed" : "draft",
          coordinateSpace: "pdfPoints",
          fields: serializeFields(snapshot.fields),
        });
        const updated = res.data?.data;
        dispatch({ type: "MARK_SAVED", savedFields: updated?.fields });
        if (!silent) toast.success("Changes saved");
        return updated;
      } catch (err) {
        toast.error(getErrorMessage(err, "Failed to save changes"));
        throw err;
      } finally {
        setSaving(false);
      }
    },
    [pdfId, serializeFields, toast]
  );

  // Debounced autosave (2.5s) for existing saved documents
  useEffect(() => {
    if (!pdfId || !state.isDirty) return;
    if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    autosaveTimerRef.current = setTimeout(() => {
      handleSave({ silent: true }).catch(() => {});
    }, 2500);
    return () => {
      if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    };
  }, [pdfId, state.isDirty, state.fields, state.docName, state.status, handleSave]);

  const uploadNewPdf = useCallback(
    async (file) => {
      const formData = new FormData();
      formData.append("pdfFile", file);
      formData.append("name", state.docName || file.name);
      if (state.fields.length > 0) {
        formData.append("fields", JSON.stringify(serializeFields(state.fields)));
      }
      try {
        setSaving(true);
        const res = await pdfApi.upload(formData);
        const created = res.data?.data;
        dispatch({ type: "MARK_SAVED", savedFields: created?.fields });
        toast.success("PDF uploaded to workspace");
        return created;
      } catch (err) {
        toast.error(getErrorMessage(err, "Failed to upload PDF"));
        throw err;
      } finally {
        setSaving(false);
      }
    },
    [state.docName, state.fields, serializeFields, toast]
  );

  const generatePreviewPdf = useCallback(async () => {
    if (!pdfBytes) throw new Error("No PDF loaded");
    const sigMap = new Map(savedSignatures.map((s) => [s._id, s.imageData]));
    return generateClientPdfBlobUrl(pdfBytes, state.fields, sigMap);
  }, [pdfBytes, state.fields, savedSignatures]);

  const downloadExportedPdf = useCallback(
    async ({ markCompleted = false } = {}) => {
      const missing = validateRequiredFields(state.fields);
      if (missing.length > 0) {
        toast.error(
          `Please complete required field(s): ${missing
            .map((m) => m.label || m.fieldType)
            .slice(0, 3)
            .join(", ")}`
        );
        return false;
      }

      try {
        setSaving(true);
        let blobUrl;
        if (pdfId) {
          const res = await pdfApi.exportPdf(pdfId, {
            fields: serializeFields(state.fields),
            coordinateSpace: "pdfPoints",
            markCompleted,
          });
          blobUrl = URL.createObjectURL(new Blob([res.data], { type: "application/pdf" }));
          if (markCompleted) {
            dispatch({ type: "SET_META", status: "completed" });
            dispatch({ type: "MARK_SAVED" });
          }
        } else {
          blobUrl = await generatePreviewPdf();
        }

        const link = document.createElement("a");
        link.href = blobUrl;
        link.download = state.docName || "exported-document.pdf";
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
        toast.success("PDF exported successfully");
        return true;
      } catch (err) {
        toast.error(getErrorMessage(err, "Failed to export PDF"));
        return false;
      } finally {
        setSaving(false);
      }
    },
    [pdfId, state.fields, state.docName, serializeFields, generatePreviewPdf, toast]
  );

  const applyPageOperations = useCallback(
    async (pagePlan) => {
      const snapshot = latestStateRef.current;
      try {
        setPageUpdating(true);
        if (pdfId) {
          if (snapshot.isDirty) {
            await handleSave({ silent: true });
          }
          const res = await pdfApi.applyPageOperations(pdfId, pagePlan);
          const updated = res.data?.data;
          const fileRes = await pdfApi.getFileBuffer(pdfId);
          const bytes = new Uint8Array(fileRes.data);
          const dims = await extractPageDimsFromBytes(bytes);

          revokeSourceBlob();
          const blobUrl = URL.createObjectURL(
            new Blob([bytes], { type: "application/pdf" })
          );
          blobUrlRef.current = blobUrl;

          setPdfBytes(bytes);
          setPdfSourceUrl(blobUrl);
          const nextPageCount = Object.keys(dims).length || updated?.pageCount || 1;
          setNumPages(nextPageCount);
          setCurrentPage((p) => Math.min(p, nextPageCount));

          dispatch({
            type: "INIT_DOCUMENT",
            fields: updated?.fields || [],
            coordinateSpace: updated?.coordinateSpace || "pdfPoints",
            docName: updated?.name || snapshot.docName,
            status: updated?.status === "completed" ? "completed" : "draft",
            pageDimensions: dims,
            lastSavedAt: updated?.updatedAt ? new Date(updated.updatedAt) : new Date(),
          });
          toast.success("Page layout updated");
          return updated;
        }

        if (!pdfBytes) return null;
        const result = await applyLocalPagePlan(pdfBytes, pagePlan, snapshot.fields);
        const dims = await extractPageDimsFromBytes(result.bytes);
        revokeSourceBlob();
        const blobUrl = URL.createObjectURL(
          new Blob([result.bytes], { type: "application/pdf" })
        );
        blobUrlRef.current = blobUrl;

        setPdfBytes(result.bytes);
        setPdfSourceUrl(blobUrl);
        setNumPages(result.pageCount);
        setCurrentPage((p) => Math.min(p, result.pageCount));

        dispatch({
          type: "INIT_DOCUMENT",
          fields: result.fields,
          coordinateSpace: "pdfPoints",
          docName: snapshot.docName,
          status: snapshot.status,
          pageDimensions: dims,
        });
        toast.success("Page layout updated");
        return result;
      } catch (err) {
        toast.error(getErrorMessage(err, "Failed to update pages"));
        throw err;
      } finally {
        setPageUpdating(false);
      }
    },
    [pdfId, pdfBytes, handleSave, extractPageDimsFromBytes, revokeSourceBlob, toast]
  );

  const extractPages = useCallback(
    async (pages, saveToWorkspace = false, customName = undefined) => {
      if (!pdfId) {
        toast.info("Upload the PDF first to extract pages.");
        return null;
      }
      try {
        setSaving(true);
        const res = await pdfApi.extractPages(pdfId, {
          pages,
          saveToWorkspace,
          name: customName,
        });
        if (saveToWorkspace) {
          toast.success("Extracted pages saved to your dashboard");
          return res.data?.data;
        }
        const url = URL.createObjectURL(new Blob([res.data], { type: "application/pdf" }));
        const link = document.createElement("a");
        link.href = url;
        link.download = `${(state.docName || "document").replace(/\.pdf$/i, "")}-pages-${pages.join("-")}.pdf`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        toast.success("Extracted PDF downloaded");
        return true;
      } catch (err) {
        toast.error(getErrorMessage(err, "Failed to extract pages"));
        return null;
      } finally {
        setSaving(false);
      }
    },
    [pdfId, state.docName, toast]
  );

  const addSignatureRecord = useCallback(
    async (payload) => {
      const res = await signatureApi.create(payload);
      const created = res.data?.data;
      if (created) {
        setSavedSignatures((prev) => [created, ...prev]);
      }
      return created;
    },
    []
  );

  const deleteSignatureRecord = useCallback(async (sigId) => {
    await signatureApi.remove(sigId);
    setSavedSignatures((prev) => prev.filter((s) => s._id !== sigId));
  }, []);

  const selectedFields = state.fields.filter((f) =>
    state.selectedIds.includes(f.clientId || f._id)
  );

  return {
    state,
    dispatch,
    selectedFields,
    pdfUrl: pdfSourceUrl,
    pdfBytes,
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
  };
};
