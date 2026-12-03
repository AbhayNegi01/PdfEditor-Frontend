import { describe, it, expect } from "vitest";
import { editorReducer, initialEditorState } from "../context/editorReducer";
import { createFieldTemplate } from "../utils/pdfHelper";

describe("editorReducer history, selection, and radio exclusivity", () => {
  it("supports undo and redo across field mutations", () => {
    let state = editorReducer(initialEditorState, {
      type: "INIT_DOCUMENT",
      fields: [],
      docName: "test.pdf",
    });

    const f1 = createFieldTemplate("text", 1, { x: 20, y: 30 });
    state = editorReducer(state, { type: "ADD_FIELD", field: f1 });
    expect(state.fields).toHaveLength(1);
    expect(state.isDirty).toBe(true);

    state = editorReducer(state, {
      type: "UPDATE_FIELD",
      id: f1.clientId,
      patch: { value: "Hello World" },
    });
    expect(state.fields[0].value).toBe("Hello World");

    state = editorReducer(state, { type: "UNDO" });
    expect(state.fields[0].value).toBe("");

    state = editorReducer(state, { type: "UNDO" });
    expect(state.fields).toHaveLength(0);

    state = editorReducer(state, { type: "REDO" });
    expect(state.fields).toHaveLength(1);
  });

  it("enforces mutual exclusivity among radio buttons sharing a groupName", () => {
    const r1 = { ...createFieldTemplate("radio", 1, { x: 10, y: 10 }), groupName: "tier", value: "false" };
    const r2 = { ...createFieldTemplate("radio", 1, { x: 10, y: 50 }), groupName: "tier", value: "true" };

    let state = editorReducer(initialEditorState, {
      type: "INIT_DOCUMENT",
      fields: [r1, r2],
    });

    state = editorReducer(state, {
      type: "SET_RADIO_VALUE",
      id: r1.clientId,
      groupName: "tier",
      checked: true,
    });

    expect(state.fields[0].value).toBe("true");
    expect(state.fields[1].value).toBe("false");
  });

  it("duplicates and deletes selected fields", () => {
    const f1 = createFieldTemplate("checkbox", 1, { x: 40, y: 40 });
    let state = editorReducer(initialEditorState, {
      type: "INIT_DOCUMENT",
      fields: [f1],
    });

    state = editorReducer(state, { type: "SELECT_FIELD", id: f1.clientId });
    state = editorReducer(state, { type: "DUPLICATE_FIELDS" });
    expect(state.fields).toHaveLength(2);
    expect(state.fields[1].position).toEqual({ x: 56, y: 56 });

    state = editorReducer(state, { type: "DELETE_FIELDS" });
    expect(state.fields).toHaveLength(1);
  });

  it("streams real-time drag updates without polluting undo stack until COMMIT_INTERACTION", () => {
    const f1 = createFieldTemplate("text", 1, { x: 10, y: 20 });
    let state = editorReducer(initialEditorState, {
      type: "INIT_DOCUMENT",
      fields: [f1],
    });

    state = editorReducer(state, { type: "START_INTERACTION" });
    state = editorReducer(state, {
      type: "UPDATE_FIELD",
      id: f1.clientId,
      patch: { position: { x: 45, y: 60 } },
      skipHistory: true,
    });
    state = editorReducer(state, {
      type: "UPDATE_FIELD",
      id: f1.clientId,
      patch: { position: { x: 80, y: 110 } },
      skipHistory: true,
    });
    expect(state.fields[0].position).toEqual({ x: 80, y: 110 });
    expect(state.past).toHaveLength(0);

    state = editorReducer(state, {
      type: "COMMIT_INTERACTION",
      id: f1.clientId,
      patch: { position: { x: 100, y: 120 } },
    });
    expect(state.fields[0].position).toEqual({ x: 100, y: 120 });
    expect(state.past).toHaveLength(1);

    // One undo returns directly to the pre-drag position (10, 20)
    state = editorReducer(state, { type: "UNDO" });
    expect(state.fields[0].position).toEqual({ x: 10, y: 20 });
  });
});
