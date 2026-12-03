import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Copy,
  Download,
  Edit3,
  FileText,
  FolderOpen,
  Loader2,
  Pencil,
  Search,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { getErrorMessage, pdfApi } from "../services/api";
import { useToast } from "../context/ToastContext";
import { formatBytes } from "../utils/pdfHelper";

const STATUS_META = {
  draft: { label: "Draft", badge: "bg-slate-100 text-slate-700 border-slate-200" },
  completed: { label: "Completed", badge: "bg-emerald-50 text-emerald-700 border-emerald-200" },
};

const Dashboard = () => {
  const navigate = useNavigate();
  const toast = useToast();

  const [pdfs, setPdfs] = useState([]);
  const [counts, setCounts] = useState({ all: 0, draft: 0, completed: 0 });
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("updatedAt");
  const [order, setOrder] = useState("desc");

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [renameTarget, setRenameTarget] = useState(null);
  const [renameValue, setRenameValue] = useState("");

  const fetchPdfs = useCallback(async () => {
    try {
      setLoading(true);
      const res = await pdfApi.list({ search, status: statusFilter, sortBy, order });
      const data = res.data?.data;
      setPdfs(data?.items || []);
      setCounts(data?.counts || { all: 0, draft: 0, completed: 0 });
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to load documents"));
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, sortBy, order, toast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchPdfs();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchPdfs]);

  const handleQuickUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      toast.error("Only PDF files (.pdf) are supported.");
      return;
    }
    const formData = new FormData();
    formData.append("pdfFile", file);
    try {
      setUploading(true);
      const res = await pdfApi.upload(formData);
      const created = res.data?.data;
      toast.success("PDF uploaded");
      if (created?._id) {
        navigate(`/edit/${created._id}`);
      } else {
        fetchPdfs();
      }
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to upload PDF"));
    } finally {
      setUploading(false);
    }
  };

  const handleDuplicate = async (pdfId) => {
    try {
      await pdfApi.duplicate(pdfId);
      toast.success("Document duplicated");
      fetchPdfs();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to duplicate document"));
    }
  };

  const handleStatusChange = async (pdfId, nextStatus) => {
    try {
      await pdfApi.patch(pdfId, { status: nextStatus });
      setPdfs((prev) =>
        prev.map((p) => (p._id === pdfId ? { ...p, status: nextStatus } : p))
      );
      toast.success("Status updated");
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to update status"));
    }
  };

  const handleRenameSubmit = async (e) => {
    e.preventDefault();
    if (!renameTarget || !renameValue.trim()) return;
    try {
      const res = await pdfApi.patch(renameTarget._id, { name: renameValue.trim() });
      const updated = res.data?.data;
      setPdfs((prev) =>
        prev.map((p) => (p._id === renameTarget._id ? { ...p, name: updated.name } : p))
      );
      toast.success("Document renamed");
      setRenameTarget(null);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to rename document"));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await pdfApi.remove(deleteTarget._id);
      toast.success("Document deleted");
      setDeleteTarget(null);
      fetchPdfs();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to delete document"));
    }
  };

  const handleDownload = async (pdf) => {
    try {
      const res = await pdfApi.downloadOriginal(pdf._id, (pdf.fields?.length || 0) > 0);
      const url = URL.createObjectURL(new Blob([res.data], { type: "application/pdf" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = pdf.name || "document.pdf";
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to download PDF"));
    }
  };

  const formatDate = (iso) =>
    new Date(iso).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Document Workspace</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage, edit, organize, and export your fillable PDF documents.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <label
            htmlFor="dashboard-quick-upload"
            className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm transition"
          >
            {uploading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <UploadCloud className="w-4 h-4" />
            )}
            <span>{uploading ? "Uploading..." : "Upload PDF"}</span>
          </label>
          <input
            id="dashboard-quick-upload"
            type="file"
            accept=".pdf,application/pdf"
            onChange={handleQuickUpload}
            disabled={uploading}
            className="hidden"
          />
        </div>
      </div>

      {/* Filters & Search Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: "all", label: "All" },
            { id: "draft", label: "Draft" },
            { id: "completed", label: "Completed" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                statusFilter === tab.id
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {tab.label} ({counts[tab.id] ?? 0})
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search documents..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>

          <select
            value={`${sortBy}:${order}`}
            onChange={(e) => {
              const [field, dir] = e.target.value.split(":");
              setSortBy(field);
              setOrder(dir);
            }}
            aria-label="Sort documents"
            className="px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white text-slate-700 outline-none"
          >
            <option value="updatedAt:desc">Last Modified</option>
            <option value="createdAt:desc">Newest Created</option>
            <option value="createdAt:asc">Oldest Created</option>
            <option value="name:asc">Name (A–Z)</option>
          </select>
        </div>
      </div>

      {/* Document Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-44 rounded-2xl bg-white border border-slate-200 animate-pulse p-5" />
          ))}
        </div>
      ) : pdfs.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
            <FolderOpen className="w-6 h-6" />
          </div>
          <h3 className="text-base font-semibold text-slate-900">No documents found</h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            {search || statusFilter !== "all"
              ? "Try clearing your search or status filter."
              : "Upload your first PDF document to start adding fillable fields and signatures."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {pdfs.map((pdf) => {
            const normalizedStatus = pdf.status === "completed" ? "completed" : "draft";
            const st = STATUS_META[normalizedStatus];
            return (
              <div
                key={pdf._id}
                className="bg-white rounded-2xl border border-slate-200 hover:border-indigo-300 hover:shadow-md transition p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <Link
                          to={`/edit/${pdf._id}`}
                          className="block font-semibold text-slate-900 hover:text-indigo-600 truncate text-sm"
                          title={pdf.name}
                        >
                          {pdf.name}
                        </Link>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {pdf.pageCount} {pdf.pageCount === 1 ? "page" : "pages"} •{" "}
                          {formatBytes(pdf.fileSize)} • {pdf.fields?.length || 0} fields
                        </p>
                      </div>
                    </div>

                    <select
                      value={normalizedStatus}
                      onChange={(e) => handleStatusChange(pdf._id, e.target.value)}
                      aria-label={`Change status for ${pdf.name}`}
                      className={`text-[11px] font-semibold px-2 py-1 rounded-full border cursor-pointer outline-none ${st.badge}`}
                    >
                      <option value="draft">Draft</option>
                      <option value="completed">Completed</option>
                    </select>
                  </div>

                  <div className="text-[11px] text-slate-500 flex items-center justify-between pt-1">
                    <span>Created: {formatDate(pdf.createdAt)}</span>
                    <span>Modified: {formatDate(pdf.updatedAt)}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
                  <Link
                    to={`/edit/${pdf._id}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-xs font-semibold transition"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Open Editor
                  </Link>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setRenameTarget(pdf);
                        setRenameValue(pdf.name);
                      }}
                      className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                      title="Rename"
                      aria-label="Rename document"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDuplicate(pdf._id)}
                      className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                      title="Duplicate"
                      aria-label="Duplicate document"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownload(pdf)}
                      className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                      title="Download"
                      aria-label="Download document"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(pdf)}
                      className="p-1.5 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                      title="Delete"
                      aria-label="Delete document"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Rename Modal */}
      {renameTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleRenameSubmit}
            className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md p-6 space-y-4"
          >
            <h3 className="text-base font-semibold text-slate-900">Rename Document</h3>
            <input
              type="text"
              required
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRenameTarget(null)}
                className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
              >
                Save Name
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md p-6 space-y-4">
            <h3 className="text-base font-semibold text-slate-900">Delete Document</h3>
            <p className="text-sm text-slate-600">
              Are you sure you want to permanently delete{" "}
              <span className="font-semibold text-slate-900">{deleteTarget.name}</span>? This cannot be undone.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 text-sm font-semibold bg-rose-600 text-white rounded-lg hover:bg-rose-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
