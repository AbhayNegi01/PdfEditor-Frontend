import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  Layers,
  Lock,
  PenTool,
  Sliders,
  Sparkles,
  Wrench,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const FEATURES = [
  {
    title: "Precision Drag & Drop Form Fields",
    description:
      "Place text boxes, checkboxes, grouped radio buttons, dropdowns, dates, images, and signatures with zoom-accurate PDF coordinate mapping.",
    Icon: Sliders,
  },
  {
    title: "Electronic Signatures & Reusable Vault",
    description:
      "Draw smooth signatures on canvas or upload transparent PNGs, save them securely to your account, and stamp documents in one click.",
    Icon: PenTool,
  },
  {
    title: "Multi-Page Page Organizer",
    description:
      "Navigate via lazy-loaded thumbnails, zoom or fit-to-page, rotate 90°, reorder, duplicate, delete, and extract selected pages.",
    Icon: Layers,
  },
  {
    title: "Built-In PDF Processing Suite",
    description:
      "Merge multiple PDFs, split by custom page ranges, optimize file size, and convert PNG/JPEG images into clean multi-page PDFs.",
    Icon: Wrench,
  },
  {
    title: "Undo/Redo & Smart Alignment",
    description:
      "Multi-select elements, align with smart center/edge guides, snap to grid, undo/redo up to 50 steps, and autosave continuously.",
    Icon: Sparkles,
  },
  {
    title: "Private, Ownership-Enforced Storage",
    description:
      "Authenticated workspaces backed by MongoDB and Cloudinary with magic-byte validation, rate limiting, and per-user access control.",
    Icon: Lock,
  },
];

const STEPS = [
  {
    step: "01",
    title: "Upload Your Document",
    detail: "Drop any PDF from your computer or create one from images using our built-in converter.",
  },
  {
    step: "02",
    title: "Design, Fill & Sign",
    detail: "Drag interactive fields onto pages, customize typography and colors, and apply your saved signature.",
  },
  {
    step: "03",
    title: "Export Clean PDF",
    detail: "Preview the flattened output in real time and export a crisp, ready-to-share PDF document.",
  },
];

const Landing = () => {
  const { isAuthenticated } = useAuth();

  return (
    <div className="bg-white">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-b from-indigo-50/70 via-white to-white">
        <div className="w-full px-4 sm:px-6 lg:px-10 py-20 lg:py-28">
          <div className="max-w-4xl mx-auto text-center space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-100/80 text-indigo-700 text-xs font-semibold border border-indigo-200">
              <FileCheck2 className="w-3.5 h-3.5" />
              <span>Modern PDF Workspace & Form Builder</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 leading-[1.1]">
              Edit, sign, and organize PDFs{" "}
              <span className="text-indigo-600">with SaaS precision.</span>
            </h1>

            <p className="text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
              pdfEase turns static PDFs into interactive, fillable documents. Place custom form fields,
              capture electronic signatures, reorganize pages, and export pixel-accurate PDFs directly in your browser.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                to={isAuthenticated ? "/dashboard" : "/register"}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-lg shadow-indigo-600/20 transition"
              >
                <span>{isAuthenticated ? "Open Dashboard" : "Get Started Free"}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 pt-4 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Exact PDF-point positioning
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Undo/redo & autosave
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Merge, split & compress tools
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="w-full px-4 sm:px-6 lg:px-10 py-20">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <h2 className="text-3xl font-bold text-slate-900 tracking-tight">
            Everything needed for modern document workflows
          </h2>
          <p className="mt-3 text-slate-600">
            Built for speed and accuracy, from single-page forms to multi-page contract packets.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {FEATURES.map((feat) => {
            const FeatureIcon = feat.Icon;
            return (
              <div
                key={feat.title}
                className="p-6 rounded-2xl border border-slate-200 bg-white hover:border-indigo-200 hover:shadow-md transition"
              >
                <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
                  <FeatureIcon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-semibold text-slate-900 mb-2">{feat.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{feat.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* How it Works */}
      <section className="bg-slate-50 border-t border-slate-200 py-20">
        <div className="w-full px-4 sm:px-6 lg:px-10">
          <div className="text-center max-w-xl mx-auto mb-12">
            <h2 className="text-3xl font-bold text-slate-900">How pdfEase Works</h2>
            <p className="mt-2 text-slate-600 text-sm">
              Go from raw PDF to signed, finalized document in three streamlined steps.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {STEPS.map((item) => (
              <div
                key={item.step}
                className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm"
              >
                <span className="inline-block text-xs font-bold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-md mb-4">
                  STEP {item.step}
                </span>
                <h3 className="text-lg font-semibold text-slate-900 mb-2">{item.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default Landing;
