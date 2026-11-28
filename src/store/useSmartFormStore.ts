import { create } from 'zustand';
import type { SmartFormStoreState } from './smartform/types';
import { createFieldsSlice } from './smartform/fieldsSlice';
import { createRulesSlice } from './smartform/rulesSlice';
import { createVersionsSlice } from './smartform/versionsSlice';
import { createSubmissionsSlice } from './smartform/submissionsSlice';

export { generateIdempotencyKey } from './smartform/initialForms';
export type { SmartFormStoreState } from './smartform/types';

export const useSmartFormStore = create<SmartFormStoreState>((...a) => ({
  ...createFieldsSlice(...a),
  ...createRulesSlice(...a),
  ...createVersionsSlice(...a),
  ...createSubmissionsSlice(...a)
}));
