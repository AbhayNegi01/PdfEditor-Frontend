import {
  alignFields,
  generateClientId,
  getFieldId,
  normalizeFieldCoordinates,
} from "../utils/pdfHelper";

const MAX_HISTORY = 50;

export const initialEditorState = {
  fields: [],
  past: [],
  future: [],
  selectedIds: [],
  docName: "Untitled Document.pdf",
  status: "draft",
  pageDimensions: {}, // { [pageNumber]: { width, height } } in PDF points
  snapToGrid: false,
  gridSize: 8,
  showGuides: true,
  isDirty: false,
  lastSavedAt: null,
  batchBaseline: null,
};

function pushHistory(state, nextFields, markDirty = true) {
  const past = [...state.past.slice(-(MAX_HISTORY - 1)), state.fields];
  return {
    ...state,
    fields: nextFields,
    past,
    future: [],
    isDirty: markDirty ? true : state.isDirty,
  };
}

export function editorReducer(state, action) {
  switch (action.type) {
    case "INIT_DOCUMENT": {
      const normalized = normalizeFieldCoordinates(
        action.fields || [],
        action.coordinateSpace || "pdfPoints",
        action.pageDimensions || state.pageDimensions
      );
      return {
        ...initialEditorState,
        fields: normalized,
        docName: action.docName || "Untitled Document.pdf",
        status: action.status || "draft",
        pageDimensions: action.pageDimensions || {},
        isDirty: false,
        lastSavedAt: action.lastSavedAt || null,
      };
    }

    case "SET_PAGE_DIMENSIONS": {
      return {
        ...state,
        pageDimensions: {
          ...state.pageDimensions,
          [action.pageNumber]: action.dimensions,
        },
      };
    }

    case "ADD_FIELD": {
      const nextFields = [...state.fields, action.field];
      const nextState = pushHistory(state, nextFields);
      return {
        ...nextState,
        selectedIds: [getFieldId(action.field)],
      };
    }

    case "START_INTERACTION": {
      return {
        ...state,
        batchBaseline: state.fields,
      };
    }

    case "COMMIT_INTERACTION": {
      const targetId = action.id;
      const patch = action.patch;
      const nextFields = patch
        ? state.fields.map((f) => {
            if (getFieldId(f) !== targetId) return f;
            return {
              ...f,
              ...patch,
              position: patch.position ? { ...f.position, ...patch.position } : f.position,
              style: patch.style ? { ...f.style, ...patch.style } : f.style,
            };
          })
        : state.fields;

      const baseline = state.batchBaseline || state.fields;
      const past = [...state.past.slice(-(MAX_HISTORY - 1)), baseline];
      return {
        ...state,
        fields: nextFields,
        past,
        future: [],
        batchBaseline: null,
        isDirty: true,
      };
    }

    case "UPDATE_FIELD": {
      const targetId = action.id;
      const patch = action.patch;
      const nextFields = state.fields.map((f) => {
        if (getFieldId(f) !== targetId) return f;
        return {
          ...f,
          ...patch,
          position: patch.position ? { ...f.position, ...patch.position } : f.position,
          style: patch.style ? { ...f.style, ...patch.style } : f.style,
        };
      });
      return action.skipHistory
        ? { ...state, fields: nextFields, isDirty: true }
        : pushHistory(state, nextFields);
    }

    case "SET_RADIO_VALUE": {
      const { id, groupName, checked } = action;
      const nextFields = state.fields.map((f) => {
        const fid = getFieldId(f);
        if (fid === id) {
          return { ...f, value: checked ? "true" : "false" };
        }
        if (
          checked &&
          groupName &&
          f.fieldType === "radio" &&
          f.groupName === groupName
        ) {
          return { ...f, value: "false" };
        }
        return f;
      });
      return pushHistory(state, nextFields);
    }

    case "DELETE_FIELDS": {
      const ids = action.ids?.length ? action.ids : state.selectedIds;
      if (!ids || ids.length === 0) return state;
      const idSet = new Set(ids);
      const nextFields = state.fields.filter((f) => !idSet.has(getFieldId(f)));
      return {
        ...pushHistory(state, nextFields),
        selectedIds: [],
      };
    }

    case "DUPLICATE_FIELDS": {
      const ids = action.ids?.length ? action.ids : state.selectedIds;
      if (!ids || ids.length === 0) return state;
      const idSet = new Set(ids);
      const clones = [];
      for (const f of state.fields) {
        if (idSet.has(getFieldId(f))) {
          const cloned = {
            ...f,
            _id: undefined,
            clientId: generateClientId(),
            position: {
              x: f.position.x + 16,
              y: f.position.y + 16,
            },
            style: f.style ? { ...f.style } : undefined,
            options: f.options ? [...f.options] : [],
          };
          clones.push(cloned);
        }
      }
      if (clones.length === 0) return state;
      const nextFields = [...state.fields, ...clones];
      return {
        ...pushHistory(state, nextFields),
        selectedIds: clones.map(getFieldId),
      };
    }

    case "SELECT_FIELD": {
      const { id, additive } = action;
      if (!id) {
        return { ...state, selectedIds: [] };
      }
      if (additive) {
        const exists = state.selectedIds.includes(id);
        return {
          ...state,
          selectedIds: exists
            ? state.selectedIds.filter((s) => s !== id)
            : [...state.selectedIds, id],
        };
      }
      return { ...state, selectedIds: [id] };
    }

    case "SELECT_ALL_ON_PAGE": {
      const ids = state.fields
        .filter((f) => f.pageNumber === action.pageNumber)
        .map(getFieldId);
      return { ...state, selectedIds: ids };
    }

    case "ALIGN_SELECTED": {
      if (state.selectedIds.length === 0) return state;
      const pageDims = state.pageDimensions[action.pageNumber] || {
        width: 612,
        height: 792,
      };
      const aligned = alignFields(
        state.fields,
        state.selectedIds,
        action.alignment,
        pageDims
      );
      return pushHistory(state, aligned);
    }

    case "UNDO": {
      if (state.past.length === 0) return state;
      const previous = state.past[state.past.length - 1];
      return {
        ...state,
        fields: previous,
        past: state.past.slice(0, -1),
        future: [state.fields, ...state.future].slice(0, MAX_HISTORY),
        selectedIds: [],
        isDirty: true,
      };
    }

    case "REDO": {
      if (state.future.length === 0) return state;
      const [next, ...rest] = state.future;
      return {
        ...state,
        fields: next,
        past: [...state.past, state.fields].slice(-MAX_HISTORY),
        future: rest,
        selectedIds: [],
        isDirty: true,
      };
    }

    case "SET_META": {
      return {
        ...state,
        docName: action.docName ?? state.docName,
        status: action.status ?? state.status,
        isDirty: true,
      };
    }

    case "MARK_SAVED": {
      const updatedFields = action.savedFields
        ? normalizeFieldCoordinates(
            action.savedFields,
            "pdfPoints",
            state.pageDimensions
          )
        : state.fields;
      return {
        ...state,
        fields: updatedFields,
        isDirty: false,
        lastSavedAt: new Date(),
      };
    }

    case "TOGGLE_GRID":
      return { ...state, snapToGrid: !state.snapToGrid };

    case "TOGGLE_GUIDES":
      return { ...state, showGuides: !state.showGuides };

    default:
      return state;
  }
}
