import { pdfjs } from "react-pdf";

// Must run after importing react-pdf because react-pdf initializes workerSrc to 'pdf.worker.mjs'
pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url
).toString();

export { pdfjs };
