import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowDown,
  ArrowUp,
  Combine,
  FileArchive,
  Image as ImageIcon,
  Loader2,
  Scissors,
  Trash2,
} from "lucide-react";
import { getErrorMessage, pdfApi, toolsApi } from "../services/api";
import { useToast } from "../context/ToastContext";
import { formatBytes } from "../utils/pdfHelper";

const TABS = [
  { id: "merge", label: "Merge PDFs", Icon: Combine },
  { id: "split", label: "Split PDF", Icon: Scissors },
  { id: "compress", label: "Compress PDF", Icon: FileArchive },
  { id: "images", label: "Images to PDF", Icon: ImageIcon },
];

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

const Tools = () => {
  const toast = useToast();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("merge");
  const [workspaceDocs, setWorkspaceDocs] = useState([]);
  const [processing, setProcessing] = useState(false);

  // Merge state
  const [mergeFiles, setMergeFiles] = useState([]);
  const [mergeSelectedIds, setMergeSelectedIds] = useState([]);
  const [mergeOutputName, setMergeOutputName] = useState("merged-document.pdf");

  // Split state
  const [splitFile, setSplitFile] = useState(null);
  const [splitDocId, setSplitDocId] = useState("");
  const [splitMode, setSplitMode] = useState("ranges");
  const [splitRanges, setSplitRanges] = useState("1-2, 3-4");
  const [splitEveryN, setSplitEveryN] = useState(1);

  // Compress state
  const [compressFile, setCompressFile] = useState(null);
  const [compressDocId, setCompressDocId] = useState("");
  const [stripMetadata, setStripMetadata] = useState(true);
  const [compressResult, setCompressResult] = useState(null);

  // Images to PDF state
  const [imageFiles, setImageFiles] = useState([]);
  const [pageSize, setPageSize] = useState("a4");
  const [imagesOutputName, setImagesOutputName] = useState("images-converted.pdf");

  const splitInputRef = useRef(null);
  const compressInputRef = useRef(null);

  const refreshWorkspaceDocs = useCallback(() => {
    pdfApi
      .list({ limit: 50 })
      .then((res) => setWorkspaceDocs(res.data?.data?.items || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    refreshWorkspaceDocs();
  }, [refreshWorkspaceDocs]);

  const moveItem = (arr, idx, dir) => {
    const next = [...arr];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return next;
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    return next;
  };

  const handleMerge = async (saveToWorkspace) => {
    try {
      setProcessing(true);
      const fd = new FormData();
      fd.append("outputName", mergeOutputName || "merged-document.pdf");
      fd.append("saveToWorkspace", String(saveToWorkspace));

      if (mergeFiles.length >= 2) {
        mergeFiles.forEach((f) => fd.append("files", f));
      } else if (mergeSelectedIds.length >= 2) {
        fd.append("pdfIds", JSON.stringify(mergeSelectedIds));
      } else {
        toast.error("Select at least 2 local PDFs or 2 workspace documents to merge.");
        return;
      }

      const res = await toolsApi.merge(fd, saveToWorkspace);
      setMergeFiles([]);
      setMergeSelectedIds([]);
      setMergeOutputName("merged-document.pdf");

      if (saveToWorkspace) {
        const saved = res.data?.data;
        toast.success("Merged PDF saved to workspace");
        if (saved?._id) navigate(`/edit/${saved._id}`);
      } else {
        triggerDownload(new Blob([res.data], { type: "application/pdf" }), mergeOutputName || "merged.pdf");
        toast.success("Merged PDF downloaded");
      }
    } catch (err) {
      toast.error(getErrorMessage(err, "Merge failed"));
    } finally {
      setProcessing(false);
    }
  };

  const handleSplit = async (saveToWorkspace) => {
    if (!splitFile && !splitDocId) {
      toast.error("Choose a PDF file or workspace document to split.");
      return;
    }
    try {
      setProcessing(true);
      const fd = new FormData();
      if (splitFile) fd.append("file", splitFile);
      else fd.append("pdfId", splitDocId);
      fd.append("mode", splitMode);
      fd.append("ranges", splitRanges);
      fd.append("everyN", String(splitEveryN));
      fd.append("saveToWorkspace", String(saveToWorkspace));

      const res = await toolsApi.split(fd, saveToWorkspace);
      setSplitFile(null);
      setSplitDocId("");
      if (splitInputRef.current) splitInputRef.current.value = "";

      if (saveToWorkspace) {
        toast.success(res.data?.message || "Split PDFs saved to workspace");
        navigate("/dashboard");
      } else {
        const contentType = res.headers?.["content-type"] || "";
        const isZip = contentType.includes("zip");
        triggerDownload(
          new Blob([res.data], { type: isZip ? "application/zip" : "application/pdf" }),
          isZip ? "split-pages.zip" : "split-part-1.pdf"
        );
        toast.success("Split complete");
      }
    } catch (err) {
      toast.error(getErrorMessage(err, "Split failed"));
    } finally {
      setProcessing(false);
    }
  };

  const handleCompress = async (saveToWorkspace) => {
    if (!compressFile && !compressDocId) {
      toast.error("Choose a PDF file or workspace document to compress.");
      return;
    }
    try {
      setProcessing(true);
      setCompressResult(null);
      const fd = new FormData();
      if (compressFile) fd.append("file", compressFile);
      else fd.append("pdfId", compressDocId);
      fd.append("stripMetadata", String(stripMetadata));
      fd.append("saveToWorkspace", String(saveToWorkspace));

      const res = await toolsApi.compress(fd, saveToWorkspace);
      setCompressFile(null);
      setCompressDocId("");
      if (compressInputRef.current) compressInputRef.current.value = "";

      if (saveToWorkspace) {
        const data = res.data?.data;
        setCompressResult({
          originalSize: data.originalSize,
          compressedSize: data.compressedSize,
        });
        refreshWorkspaceDocs();
        toast.success("Compressed PDF saved to workspace");
      } else {
        const originalSize = Number(res.headers?.["x-original-size"] || 0);
        const compressedSize = Number(res.headers?.["x-compressed-size"] || res.data?.size || 0);
        setCompressResult({ originalSize, compressedSize });
        triggerDownload(new Blob([res.data], { type: "application/pdf" }), "compressed.pdf");
        toast.success("Compressed PDF downloaded");
      }
    } catch (err) {
      toast.error(getErrorMessage(err, "Compression failed"));
    } finally {
      setProcessing(false);
    }
  };

  const handleImagesToPdf = async (saveToWorkspace) => {
    if (imageFiles.length === 0) {
      toast.error("Upload at least one PNG or JPEG image.");
      return;
    }
    try {
      setProcessing(true);
      const fd = new FormData();
      imageFiles.forEach((f) => fd.append("images", f));
      fd.append("pageSize", pageSize);
      fd.append("outputName", imagesOutputName || "images-converted.pdf");
      fd.append("saveToWorkspace", String(saveToWorkspace));

      const res = await toolsApi.imagesToPdf(fd, saveToWorkspace);
      const outFileName = imagesOutputName || "images-converted.pdf";
      setImageFiles([]);
      setImagesOutputName("images-converted.pdf");

      if (saveToWorkspace) {
        const saved = res.data?.data;
        toast.success("PDF created and saved to workspace");
        if (saved?._id) navigate(`/edit/${saved._id}`);
      } else {
        triggerDownload(
          new Blob([res.data], { type: "application/pdf" }),
          outFileName
        );
        toast.success("PDF downloaded");
      }
    } catch (err) {
      toast.error(getErrorMessage(err, "Conversion failed"));
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">PDF Processing Utilities</h1>
        <p className="text-sm text-slate-500 mt-1">
          Merge, split, optimize, and convert images into PDFs—download directly or save straight to your workspace.
        </p>
      </div>

      {/* Tool Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {TABS.map((tab) => {
          const TabIcon = tab.Icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center justify-center gap-2 p-3 rounded-xl border text-sm font-semibold transition ${
                activeTab === tab.id
                  ? "bg-indigo-600 border-indigo-600 text-white shadow-sm"
                  : "bg-white border-slate-200 text-slate-700 hover:border-indigo-300"
              }`}
            >
              <TabIcon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tool Panels */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
        {activeTab === "merge" && (
          <>
            <div className="space-y-3">
              <label className="block text-sm font-semibold text-slate-800">
                Upload PDF files to merge (in order)
              </label>
              <input
                type="file"
                accept=".pdf,application/pdf"
                multiple
                onChange={(e) => {
                  const picked = Array.from(e.target.files || []);
                  setMergeFiles((prev) => [...prev, ...picked]);
                  e.target.value = "";
                }}
                className="block w-full text-sm text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
              />

              {mergeFiles.length > 0 && (
                <ul className="space-y-1.5 pt-2">
                  {mergeFiles.map((f, idx) => (
                    <li
                      key={`${f.name}-${idx}`}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs"
                    >
                      <span className="font-medium text-slate-800 truncate">
                        {idx + 1}. {f.name} ({formatBytes(f.size)})
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setMergeFiles((p) => moveItem(p, idx, -1))}
                          className="p-1 hover:bg-slate-200 rounded"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setMergeFiles((p) => moveItem(p, idx, 1))}
                          className="p-1 hover:bg-slate-200 rounded"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setMergeFiles((p) => p.filter((_, i) => i !== idx))
                          }
                          className="p-1 text-rose-600 hover:bg-rose-50 rounded"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {mergeFiles.length === 0 && workspaceDocs.length >= 2 && (
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <p className="text-xs font-semibold text-slate-600">
                  Or select 2+ documents from your workspace:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto">
                  {workspaceDocs.map((doc) => {
                    const checked = mergeSelectedIds.includes(doc._id);
                    return (
                      <label
                        key={doc._id}
                        className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs cursor-pointer ${
                          checked ? "border-indigo-500 bg-indigo-50" : "border-slate-200"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setMergeSelectedIds((prev) =>
                              checked
                                ? prev.filter((i) => i !== doc._id)
                                : [...prev, doc._id]
                            )
                          }
                          className="accent-indigo-600"
                        />
                        <span className="truncate font-medium text-slate-800">{doc.name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Output Filename
              </label>
              <input
                type="text"
                value={mergeOutputName}
                onChange={(e) => setMergeOutputName(e.target.value)}
                className="w-full sm:w-80 px-3 py-2 text-sm border border-slate-300 rounded-xl"
              />
            </div>

            <div className="flex flex-wrap gap-2.5 pt-2">
              <button
                type="button"
                disabled={processing}
                onClick={() => handleMerge(false)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold disabled:opacity-50"
              >
                {processing && <Loader2 className="w-4 h-4 animate-spin" />}
                Merge & Download
              </button>
              <button
                type="button"
                disabled={processing}
                onClick={() => handleMerge(true)}
                className="px-4 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-800 text-sm font-semibold disabled:opacity-50"
              >
                Save to Workspace
              </button>
            </div>
          </>
        )}

        {activeTab === "split" && (
          <>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Upload local PDF
                </label>
                <input
                  ref={splitInputRef}
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={(e) => {
                    setSplitFile(e.target.files?.[0] || null);
                    setSplitDocId("");
                  }}
                  className="block w-full text-sm text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700"
                />
              </div>
              <div className="pt-3 border-t border-slate-100">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Or pick from workspace
                </label>
                <select
                  value={splitDocId}
                  onChange={(e) => {
                    setSplitDocId(e.target.value);
                    setSplitFile(null);
                    if (splitInputRef.current) splitInputRef.current.value = "";
                  }}
                  className="w-full sm:max-w-md px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
                >
                  <option value="">Select a workspace PDF...</option>
                  {workspaceDocs.map((d) => (
                    <option key={d._id} value={d._id}>
                      {d.name} ({d.pageCount}p)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <div className="flex gap-4 text-sm">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    checked={splitMode === "ranges"}
                    onChange={() => setSplitMode("ranges")}
                    className="accent-indigo-600"
                  />
                  Custom page ranges
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    checked={splitMode === "everyN"}
                    onChange={() => setSplitMode("everyN")}
                    className="accent-indigo-600"
                  />
                  Fixed page interval
                </label>
              </div>

              {splitMode === "ranges" ? (
                <div>
                  <label className="block text-xs text-slate-600 mb-1">
                    Page groups (comma-separated, e.g. <code>1-2, 3, 4-6</code>)
                  </label>
                  <input
                    type="text"
                    value={splitRanges}
                    onChange={(e) => setSplitRanges(e.target.value)}
                    className="w-full sm:w-80 px-3 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-xs text-slate-600 mb-1">
                    Pages per split PDF
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={splitEveryN}
                    onChange={(e) => setSplitEveryN(Math.max(1, Number(e.target.value) || 1))}
                    className="w-32 px-3 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-2.5 pt-2">
              <button
                type="button"
                disabled={processing}
                onClick={() => handleSplit(false)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold disabled:opacity-50"
              >
                {processing && <Loader2 className="w-4 h-4 animate-spin" />}
                Split & Download
              </button>
              <button
                type="button"
                disabled={processing}
                onClick={() => handleSplit(true)}
                className="px-4 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-800 text-sm font-semibold disabled:opacity-50"
              >
                Save Parts to Workspace
              </button>
            </div>
          </>
        )}

        {activeTab === "compress" && (
          <>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Upload local PDF
                </label>
                <input
                  ref={compressInputRef}
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={(e) => {
                    setCompressFile(e.target.files?.[0] || null);
                    setCompressDocId("");
                    setCompressResult(null);
                  }}
                  className="block w-full text-sm text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700"
                />
              </div>
              <div className="pt-3 border-t border-slate-100">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Or pick from workspace
                </label>
                <select
                  value={compressDocId}
                  onChange={(e) => {
                    setCompressDocId(e.target.value);
                    setCompressFile(null);
                    setCompressResult(null);
                    if (compressInputRef.current) compressInputRef.current.value = "";
                  }}
                  className="w-full sm:max-w-md px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
                >
                  <option value="">Select a workspace PDF...</option>
                  {workspaceDocs.map((d) => (
                    <option key={d._id} value={d._id}>
                      {d.name} ({formatBytes(d.fileSize)})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={stripMetadata}
                onChange={(e) => setStripMetadata(e.target.checked)}
                className="accent-indigo-600"
              />
              Strip redundant document metadata & optimize object streams
            </label>

            {compressResult && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                Original: <strong>{formatBytes(compressResult.originalSize)}</strong> → Optimized:{" "}
                <strong>{formatBytes(compressResult.compressedSize)}</strong>
              </div>
            )}

            <div className="flex flex-wrap gap-2.5 pt-2">
              <button
                type="button"
                disabled={processing}
                onClick={() => handleCompress(false)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold disabled:opacity-50"
              >
                {processing && <Loader2 className="w-4 h-4 animate-spin" />}
                Compress & Download
              </button>
              <button
                type="button"
                disabled={processing}
                onClick={() => handleCompress(true)}
                className="px-4 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-800 text-sm font-semibold disabled:opacity-50"
              >
                Save to Workspace
              </button>
            </div>
          </>
        )}

        {activeTab === "images" && (
          <>
            <div className="space-y-3">
              <label className="block text-sm font-semibold text-slate-800">
                Select PNG or JPEG images (1 image per PDF page)
              </label>
              <input
                type="file"
                accept="image/png,image/jpeg"
                multiple
                onChange={(e) => {
                  const picked = Array.from(e.target.files || []);
                  setImageFiles((prev) => [...prev, ...picked]);
                  e.target.value = "";
                }}
                className="block w-full text-sm text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700"
              />

              {imageFiles.length > 0 && (
                <ul className="space-y-1.5">
                  {imageFiles.map((f, idx) => (
                    <li
                      key={`${f.name}-${idx}`}
                      className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs"
                    >
                      <span className="truncate font-medium text-slate-800">
                        {idx + 1}. {f.name}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setImageFiles((p) => p.filter((_, i) => i !== idx))
                        }
                        className="p-1 text-rose-600 hover:bg-rose-50 rounded"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Page Size
                </label>
                <select
                  value={pageSize}
                  onChange={(e) => setPageSize(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
                >
                  <option value="a4">A4 (Centered with margin)</option>
                  <option value="letter">US Letter (Centered with margin)</option>
                  <option value="fit">Fit to Image Dimensions</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Output Filename
                </label>
                <input
                  type="text"
                  value={imagesOutputName}
                  onChange={(e) => setImagesOutputName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-2">
              <button
                type="button"
                disabled={processing}
                onClick={() => handleImagesToPdf(false)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold disabled:opacity-50"
              >
                {processing && <Loader2 className="w-4 h-4 animate-spin" />}
                Convert & Download PDF
              </button>
              <button
                type="button"
                disabled={processing}
                onClick={() => handleImagesToPdf(true)}
                className="px-4 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-800 text-sm font-semibold disabled:opacity-50"
              >
                Save to Workspace
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Tools;
