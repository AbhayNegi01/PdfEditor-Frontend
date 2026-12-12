# pdfEase Frontend

Web app for **pdfEase** — an interactive PDF editor, fillable form builder, signature pad, and PDF toolkit built with React and Vite.

## What It Does

- **Form & Document Editor (`/edit`)**: Drag and drop text, checkbox, radio, dropdown, date, signature, and image fields onto any PDF page with zoom, alignment guides, undo/redo, and autosave.
- **Signatures**: Draw or upload signatures and save them to your account for reuse.
- **Page Organizer**: Rotate, reorder, duplicate, delete, or extract pages, then preview and export the flattened PDF.
- **Dashboard (`/dashboard`)**: Upload, search, filter, rename, duplicate, and download your documents.
- **PDF Tools (`/tools`)**: Merge PDFs, split by page range or interval, compress files, and convert PNG/JPEG images to PDF.

## Stack

- React 19, Vite 6, React Router 7, Tailwind CSS
- `react-pdf` (`pdfjs-dist`) & `pdf-lib`
- `react-dnd` & `react-rnd` for drag, drop, and resize
- Axios (with cookie credentials and automatic token refresh)
- Vitest & React Testing Library

## Setup

Make sure the backend API is running first, then:

```bash
npm install
```

Create a `.env` file in the root directory:

```env
VITE_BACKEND_URL=http://localhost:8000
```

Start the dev server:

```bash
npm run dev
```

App runs on `http://localhost:5173`.

## Scripts

- `npm run dev` — start Vite dev server
- `npm run build` — production build (`dist/`)
- `npm run preview` — preview production build
- `npm run lint` — run ESLint
- `npm test` — run Vitest unit and component tests
