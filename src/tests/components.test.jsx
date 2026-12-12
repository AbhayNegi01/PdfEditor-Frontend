import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { ToastProvider } from "../context/ToastContext";
import PropertiesPanel from "../components/editor/PropertiesPanel";
import PageThumbnails from "../components/editor/PageThumbnails";
import GuestRoute from "../routes/GuestRoute";
import Header from "../components/header/Header";
import { Login, Register } from "../pages/AuthPages";
import Dashboard from "../pages/Dashboard";
import { initialEditorState } from "../context/editorReducer";
import { createFieldTemplate } from "../utils/pdfHelper";

vi.mock("react-pdf", () => ({
  pdfjs: { GlobalWorkerOptions: { workerSrc: "" } },
  Document: ({ children }) => <div>{children}</div>,
  Page: ({ pageNumber }) => <div>Page Canvas {pageNumber}</div>,
}));

const mockRegister = vi.fn();
const mockLogout = vi.fn();
vi.mock("../context/AuthContext", () => ({
  useAuth: () => ({
    user: { _id: "u1", name: "Test User", email: "test@example.com" },
    isAuthenticated: true,
    loading: false,
    register: mockRegister,
    login: vi.fn(),
    logout: mockLogout,
  }),
}));

const mockListPdfs = vi.fn();
const mockRemovePdf = vi.fn();
vi.mock("../services/api", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    pdfApi: {
      ...actual.pdfApi,
      list: (...args) => mockListPdfs(...args),
      remove: (...args) => mockRemovePdf(...args),
    },
  };
});

describe("Frontend Component & Form Validation Tests", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("PropertiesPanel hides Field Label for dropdown and shows it for checkbox", () => {
    const dropdownField = createFieldTemplate("dropdown", 1, { x: 40, y: 80 });
    const dispatch = vi.fn();

    const { rerender } = render(
      <PropertiesPanel
        selectedFields={[dropdownField]}
        currentPage={1}
        state={initialEditorState}
        dispatch={dispatch}
        onOpenSignatureModal={vi.fn()}
        onOpenImagePicker={vi.fn()}
      />
    );

    expect(screen.queryByText("Field Label")).not.toBeInTheDocument();

    // Clicking Add when input is empty adds "Option 4"
    fireEvent.click(screen.getByRole("button", { name: /add option/i }));
    expect(dispatch).toHaveBeenCalledWith({
      type: "UPDATE_FIELD",
      id: dropdownField.clientId,
      patch: { options: ["Option 1", "Option 2", "Option 3", "Option 4"] },
    });

    // Add custom named dropdown option via Enter
    const newOptInput = screen.getByPlaceholderText("New option (optional)...");
    fireEvent.change(newOptInput, { target: { value: "Canada" } });
    fireEvent.keyDown(newOptInput, { key: "Enter" });
    expect(dispatch).toHaveBeenCalledWith({
      type: "UPDATE_FIELD",
      id: dropdownField.clientId,
      patch: { options: ["Option 1", "Option 2", "Option 3", "Canada"] },
    });

    // Checkbox shows Field Label and dispatches updates
    const checkboxField = createFieldTemplate("checkbox", 1, { x: 40, y: 120 });
    rerender(
      <PropertiesPanel
        selectedFields={[checkboxField]}
        currentPage={1}
        state={initialEditorState}
        dispatch={dispatch}
        onOpenSignatureModal={vi.fn()}
        onOpenImagePicker={vi.fn()}
      />
    );

    const labelInput = screen.getByDisplayValue("Checkbox Option");
    fireEvent.change(labelInput, { target: { value: "Accept terms" } });
    expect(dispatch).toHaveBeenCalledWith({
      type: "UPDATE_FIELD",
      id: checkboxField.clientId,
      patch: { label: "Accept terms" },
    });
  });

  it("Register form validates minimum password length before calling API", async () => {
    render(
      <MemoryRouter>
        <ToastProvider>
          <Register />
        </ToastProvider>
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText("Full name"), {
      target: { value: "Alex" },
    });
    fireEvent.change(screen.getByLabelText("Email address"), {
      target: { value: "alex@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password (min. 8 characters)"), {
      target: { value: "short" },
    });

    fireEvent.submit(screen.getByRole("button", { name: /create account/i }).closest("form"));
    expect(mockRegister).not.toHaveBeenCalled();
    expect(
      await screen.findByText(/at least 8 characters/i)
    ).toBeInTheDocument();
  });

  it("Password field eye button toggles password visibility", () => {
    render(
      <MemoryRouter>
        <ToastProvider>
          <Login />
        </ToastProvider>
      </MemoryRouter>
    );

    const passwordInput = screen.getByLabelText("Password");
    expect(passwordInput).toHaveAttribute("type", "password");

    const toggleBtn = screen.getByRole("button", { name: /show password/i });
    fireEvent.click(toggleBtn);
    expect(passwordInput).toHaveAttribute("type", "text");

    fireEvent.click(screen.getByRole("button", { name: /hide password/i }));
    expect(passwordInput).toHaveAttribute("type", "password");
  });

  it("Dashboard loads documents and confirms before deleting", async () => {
    mockListPdfs.mockResolvedValue({
      data: {
        data: {
          items: [
            {
              _id: "pdf1",
              name: "Offer-Letter.pdf",
              status: "in_progress",
              pageCount: 2,
              fileSize: 20480,
              fields: [{ fieldType: "text" }],
              createdAt: "2026-12-01T10:00:00Z",
              updatedAt: "2026-12-02T10:00:00Z",
            },
          ],
          counts: { all: 1, draft: 1, completed: 0 },
        },
      },
    });
    mockRemovePdf.mockResolvedValue({ data: { success: true } });

    render(
      <MemoryRouter>
        <ToastProvider>
          <Dashboard />
        </ToastProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText("Offer-Letter.pdf")).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText("Delete document"));
    expect(screen.getByText(/permanently delete/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^delete$/i }));
    await waitFor(() => {
      expect(mockRemovePdf).toHaveBeenCalledWith("pdf1");
    });
  });

  it("GuestRoute redirects authenticated users away from /login to /dashboard", () => {
    render(
      <MemoryRouter initialEntries={["/login"]}>
        <ToastProvider>
          <Routes>
            <Route
              path="/login"
              element={
                <GuestRoute>
                  <Login />
                </GuestRoute>
              }
            />
            <Route path="/dashboard" element={<div>Dashboard Destination</div>} />
          </Routes>
        </ToastProvider>
      </MemoryRouter>
    );

    expect(screen.getByText("Dashboard Destination")).toBeInTheDocument();
    expect(screen.queryByText(/sign in to pdfease/i)).not.toBeInTheDocument();
  });

  it("Header user icon opens dropdown with user details and log out button", async () => {
    mockLogout.mockResolvedValue(undefined);
    render(
      <MemoryRouter>
        <Header />
      </MemoryRouter>
    );

    expect(screen.queryByText("test@example.com")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /open user menu/i }));
    expect(screen.getByText("test@example.com")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("menuitem", { name: /log out/i }));
    await waitFor(() => {
      expect(mockLogout).toHaveBeenCalledTimes(1);
    });
  });

  it("PageThumbnails supports both anticlockwise and clockwise 90° page rotation", () => {
    const onApplyPageOperations = vi.fn().mockResolvedValue(undefined);
    render(
      <PageThumbnails
        pdfId="pdf1"
        pdfUrl="blob:sample"
        numPages={2}
        currentPage={1}
        pageUpdating={false}
        onSelectPage={vi.fn()}
        onApplyPageOperations={onApplyPageOperations}
        onExtractPages={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Rotate page 1 anticlockwise" }));
    expect(onApplyPageOperations).toHaveBeenCalledWith([
      { sourcePage: 1, rotateDelta: -90 },
      { sourcePage: 2, rotateDelta: 0 },
    ]);

    fireEvent.click(screen.getByRole("button", { name: "Rotate page 2 clockwise" }));
    expect(onApplyPageOperations).toHaveBeenCalledWith([
      { sourcePage: 1, rotateDelta: 0 },
      { sourcePage: 2, rotateDelta: 90 },
    ]);
  });
});
