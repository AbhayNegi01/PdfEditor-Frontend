import { useEffect, useRef, useState } from "react";
import { Eraser, PenTool, Trash2, Upload } from "lucide-react";
import { useToast } from "../../context/ToastContext";
import { getErrorMessage } from "../../services/api";

const SignatureModal = ({
  isOpen,
  onClose,
  onApplySignature,
  savedSignatures = [],
  onSaveSignature,
  onDeleteSignature,
}) => {
  const toast = useToast();
  const canvasRef = useRef(null);
  const [tab, setTab] = useState("draw"); // 'draw' | 'upload' | 'saved'
  const [penColor, setPenColor] = useState("#0f172a");
  const [strokeWidth, setStrokeWidth] = useState(2.5);
  const [sigName, setSigName] = useState("My Signature");
  const [saveReusable, setSaveReusable] = useState(true);
  const [uploadedDataUrl, setUploadedDataUrl] = useState("");
  const [hasDrawn, setHasDrawn] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const drawingRef = useRef(false);

  useEffect(() => {
    if (!isOpen) {
      setUploadedDataUrl("");
      return;
    }
    if (tab !== "draw") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawn(false);
  }, [isOpen, tab]);

  if (!isOpen) return null;

  const getPointerPos = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e) => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const pos = getPointerPos(e);
    drawingRef.current = true;
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = penColor;
    ctx.lineWidth = strokeWidth;
    setHasDrawn(true);
  };

  const handlePointerMove = (e) => {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const pos = getPointerPos(e);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawn(false);
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/jpg"].includes(file.type)) {
      toast.error("Please select a PNG or JPEG signature image");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setUploadedDataUrl(String(reader.result || ""));
    reader.readAsDataURL(file);
  };

  const handleConfirm = async () => {
    let dataUrl = "";
    if (tab === "draw") {
      if (!hasDrawn) {
        toast.error("Please draw your signature first");
        return;
      }
      dataUrl = canvasRef.current.toDataURL("image/png");
    } else if (tab === "upload") {
      if (!uploadedDataUrl) {
        toast.error("Please upload a signature image");
        return;
      }
      dataUrl = uploadedDataUrl;
    }

    if (!dataUrl) return;

    try {
      setIsSaving(true);
      let signatureId = "";
      if (saveReusable && onSaveSignature) {
        const saved = await onSaveSignature({
          name: sigName.trim() || "My Signature",
          imageData: dataUrl,
          width: 240,
          height: 90,
        });
        signatureId = saved?._id || "";
      }
      onApplySignature({ imageData: dataUrl, signatureId });
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to save signature"));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <PenTool className="w-5 h-5 text-indigo-600" />
            <h2 className="text-base font-semibold text-slate-900">Electronic Signature</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 text-sm font-medium"
          >
            Close
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-200 px-5 gap-6 text-sm font-medium">
          {[
            { id: "draw", label: "Draw" },
            { id: "upload", label: "Upload Image" },
            { id: "saved", label: `Saved (${savedSignatures.length})` },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`py-3 border-b-2 transition-colors ${
                tab === item.id
                  ? "border-indigo-600 text-indigo-600"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="p-5 space-y-4">
          {tab === "draw" && (
            <>
              <div className="flex items-center justify-between gap-3 text-xs text-slate-600">
                <div className="flex items-center gap-2">
                  <span>Ink:</span>
                  {["#0f172a", "#1d4ed8", "#334155"].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setPenColor(c)}
                      className={`w-5 h-5 rounded-full border-2 ${
                        penColor === c ? "border-indigo-600 scale-110" : "border-white shadow"
                      }`}
                      style={{ backgroundColor: c }}
                      aria-label={`Select ink color ${c}`}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <span>Thickness</span>
                  <input
                    type="range"
                    min={1}
                    max={6}
                    step={0.5}
                    value={strokeWidth}
                    onChange={(e) => setStrokeWidth(Number(e.target.value))}
                    className="w-20 accent-indigo-600"
                  />
                  <button
                    type="button"
                    onClick={handleClear}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 hover:bg-slate-50 text-slate-700"
                  >
                    <Eraser className="w-3.5 h-3.5" /> Clear
                  </button>
                </div>
              </div>

              <div className="border-2 border-dashed border-slate-300 rounded-xl bg-slate-50 overflow-hidden">
                <canvas
                  ref={canvasRef}
                  width={460}
                  height={170}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerLeave={handlePointerUp}
                  className="w-full h-44 touch-none cursor-crosshair block"
                />
              </div>
            </>
          )}

          {tab === "upload" && (
            <div className="space-y-3">
              <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 rounded-xl p-6 bg-slate-50 hover:bg-slate-100 cursor-pointer transition">
                <Upload className="w-6 h-6 text-indigo-600 mb-2" />
                <span className="text-sm font-medium text-slate-700">
                  Choose PNG or JPEG signature image
                </span>
                <input
                  type="file"
                  accept="image/png,image/jpeg"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
              {uploadedDataUrl && (
                <div className="p-3 border border-slate-200 rounded-xl bg-white flex justify-center">
                  <img
                    src={uploadedDataUrl}
                    alt="Signature preview"
                    className="max-h-28 object-contain"
                  />
                </div>
              )}
            </div>
          )}

          {tab === "saved" && (
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {savedSignatures.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-8">
                  No saved signatures yet. Draw or upload one and save it for reuse.
                </p>
              ) : (
                savedSignatures.map((sig) => (
                  <div
                    key={sig._id}
                    className="flex items-center justify-between gap-3 p-2.5 border border-slate-200 rounded-xl hover:border-indigo-300 transition"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onApplySignature({
                          imageData: sig.imageData,
                          signatureId: sig._id,
                        });
                        onClose();
                      }}
                      className="flex items-center gap-3 flex-1 text-left"
                    >
                      <img
                        src={sig.imageData}
                        alt={sig.name}
                        className="h-12 w-28 object-contain bg-slate-50 rounded border border-slate-100 p-1"
                      />
                      <div>
                        <p className="text-sm font-medium text-slate-800">{sig.name}</p>
                        <p className="text-xs text-indigo-600">Click to insert</p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSignature?.(sig._id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600"
                      aria-label="Delete saved signature"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {tab !== "saved" && (
            <div className="space-y-3 pt-2 border-t border-slate-200">
              <div className="flex items-center justify-between gap-3">
                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={saveReusable}
                    onChange={(e) => setSaveReusable(e.target.checked)}
                    className="accent-indigo-600"
                  />
                  Save to reusable signatures
                </label>
                {saveReusable && (
                  <input
                    type="text"
                    value={sigName}
                    onChange={(e) => setSigName(e.target.value)}
                    placeholder="Signature name"
                    className="px-2.5 py-1 text-xs border border-slate-300 rounded-lg w-40"
                  />
                )}
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={handleConfirm}
                  className="px-4 py-2 text-sm font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50"
                >
                  {isSaving ? "Applying..." : "Apply Signature"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SignatureModal;
