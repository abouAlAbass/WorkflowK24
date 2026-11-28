import type { SmartFormSubmission } from '../../types/smartform';
import { getWorkflowRepository, repositoryManager } from '../../services/repositoryManager';
import type { SubmissionsSlice, SmartFormSliceCreator } from './types';
import {
  DEMO_SUBMISSIONS_KEY,
  saveDemoForms,
  getApiConfig,
  generateIdempotencyKey
} from './initialForms';

export const createSubmissionsSlice: SmartFormSliceCreator<SubmissionsSlice> = (set, get) => ({
  submissions: {},
  mySubmissions: [],

  uploadAttachment: async (file) => {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });

    if (repositoryManager.getMode() === 'connected') {
      const { baseUrl, headers } = getApiConfig();
      const res = await fetch(`${baseUrl}/attachments/upload`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          fileName: file.name,
          contentType: file.type || 'application/octet-stream',
          base64Content: dataUrl
        })
      });
      if (!res.ok) {
        const errText = await res.text();
        let cleanMessage = errText;
        try {
          const parsed = JSON.parse(errText);
          if (parsed?.error) cleanMessage = parsed.error;
        } catch {
          // keep raw error text
        }
        throw new Error(`Upload rejected (${res.status}): ${cleanMessage}`);
      }
      const meta = await res.json();
      return {
        id: meta.id,
        fileName: meta.fileName,
        contentType: meta.contentType,
        sizeBytes: meta.sizeBytes,
        sha256Hash: meta.sha256Hash,
        downloadUrl: `${baseUrl.replace(/\/api$/, '')}${meta.downloadUrl}`,
        previewDataUrl: dataUrl
      };
    }

    if (file.size > 10 * 1024 * 1024) {
      throw new Error('File exceeds maximum allowed size of 10 MB.');
    }
    if (!/\.(pdf|png|jpe?g|docx|xlsx)$/i.test(file.name)) {
      throw new Error('INVALID_FILE_TYPE: Only PDF, PNG, JPEG, DOCX, and XLSX files are allowed.');
    }

    return {
      id: `att-${Date.now().toString(36)}`,
      fileName: file.name,
      contentType: file.type || 'application/octet-stream',
      sizeBytes: file.size,
      sha256Hash: 'demo-sha256-verified',
      previewDataUrl: dataUrl
    };
  },

  downloadAttachment: async (attachment) => {
    if (repositoryManager.getMode() === 'connected' && attachment.downloadUrl) {
      const { session } = getApiConfig();
      const headers: Record<string, string> = {};
      if (session?.token) headers['Authorization'] = `Bearer ${session.token}`;

      const res = await fetch(attachment.downloadUrl, { headers });
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(
          res.status === 403
            ? 'Access denied (403): You are not authorized to download this attachment.'
            : `Download failed (${res.status}): ${errText}`
        );
      }

      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      try {
        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = attachment.fileName || 'attachment';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
      return;
    }

    if (attachment.previewDataUrl) {
      const link = document.createElement('a');
      link.href = attachment.previewDataUrl;
      link.download = attachment.fileName || 'attachment';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  },

  fetchMySubmissions: async () => {
    const repo = getWorkflowRepository();
    const userEmail = repo.getAuthSession()?.user.email || 'mohamed.fetni@enterprise.com';

    if (repositoryManager.getMode() === 'connected') {
      const { baseUrl, headers } = getApiConfig();
      const res = await fetch(`${baseUrl}/smartforms/my-submissions`, { headers });
      if (res.ok) {
        const list: SmartFormSubmission[] = await res.json();
        set({ mySubmissions: list });
        return list;
      }
      return get().mySubmissions;
    }

    try {
      const raw = localStorage.getItem(DEMO_SUBMISSIONS_KEY);
      const parsed: Record<string, SmartFormSubmission[]> = raw ? JSON.parse(raw) : {};
      const formsById = new Map(get().forms.map((f) => [f.id, f]));
      const all: SmartFormSubmission[] = [];
      for (const subs of Object.values(parsed)) {
        if (!Array.isArray(subs)) continue;
        for (const s of subs) {
          if (!s.submittedBy || s.submittedBy.toLowerCase() === userEmail.toLowerCase()) {
            const fm = formsById.get(s.smartFormId);
            all.push({
              ...s,
              status: s.status || 'Submitted',
              smartFormTitle: s.smartFormTitle || fm?.title || s.smartFormId,
              smartFormCategory: s.smartFormCategory || fm?.category || 'General'
            });
          }
        }
      }
      all.sort(
        (a, b) => new Date(b.updatedAt || b.submittedAt).getTime() - new Date(a.updatedAt || a.submittedAt).getTime()
      );
      set({ mySubmissions: all });
      return all;
    } catch {
      return get().mySubmissions;
    }
  },

  saveDraft: async (formId, data, draftId) => {
    const form = get().forms.find((f) => f.id === formId);
    if (!form) throw new Error(`Form '${formId}' not found.`);

    const userEmail = getWorkflowRepository().getAuthSession()?.user.email || 'mohamed.fetni@enterprise.com';

    if (repositoryManager.getMode() === 'connected') {
      const { baseUrl, headers } = getApiConfig();
      const res = await fetch(`${baseUrl}/smartforms/${encodeURIComponent(formId)}/drafts`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ data, draftId: draftId || null })
      });
      if (!res.ok) {
        const errText = await res.text();
        let message = `Failed to save draft (${res.status}).`;
        try {
          const parsed = JSON.parse(errText);
          if (parsed?.error) message = parsed.error;
        } catch {
          if (errText) message = errText;
        }
        throw new Error(message);
      }
      const savedDraft: SmartFormSubmission = await res.json();
      set((s) => ({
        mySubmissions: [savedDraft, ...s.mySubmissions.filter((item) => item.id !== savedDraft.id)]
      }));
      return savedDraft;
    }

    const now = new Date().toISOString();
    const draft: SmartFormSubmission = {
      id: draftId || `drf-${Date.now().toString(36)}`,
      smartFormId: formId,
      submittedBy: userEmail,
      data,
      linkedInstanceId: null,
      submittedAt: now,
      updatedAt: now,
      status: 'Draft',
      smartFormTitle: form.title,
      smartFormCategory: form.category
    };

    try {
      const prevRaw = localStorage.getItem(DEMO_SUBMISSIONS_KEY);
      const prev: Record<string, SmartFormSubmission[]> = prevRaw ? JSON.parse(prevRaw) : {};
      const existingList = Array.isArray(prev[formId]) ? prev[formId] : [];
      prev[formId] = [draft, ...existingList.filter((item) => item.id !== draft.id)];
      localStorage.setItem(DEMO_SUBMISSIONS_KEY, JSON.stringify(prev));
    } catch {
      // ignore
    }

    set((s) => ({
      mySubmissions: [draft, ...s.mySubmissions.filter((item) => item.id !== draft.id)]
    }));
    return draft;
  },

  submitForm: async (formId, data, idempotencyKey, draftId) => {
    const form = get().forms.find((f) => f.id === formId);
    if (!form) throw new Error(`Form '${formId}' not found.`);

    const repo = getWorkflowRepository();
    const userEmail = repo.getAuthSession()?.user.email || 'mohamed.fetni@enterprise.com';

    if (repositoryManager.getMode() === 'connected') {
      const { baseUrl, headers } = getApiConfig();
      const res = await fetch(`${baseUrl}/smartforms/${encodeURIComponent(formId)}/submit`, {
        method: 'POST',
        headers: { ...headers, 'Idempotency-Key': idempotencyKey || generateIdempotencyKey() },
        body: JSON.stringify({ data, startLinkedWorkflow: true, draftId: draftId || null })
      });
      if (res.ok) {
        const sub: SmartFormSubmission = await res.json();
        set((s) => ({
          forms: s.forms.map((f) => (f.id === formId ? { ...f, submissionsCount: f.submissionsCount + 1 } : f)),
          submissions: {
            ...s.submissions,
            [formId]: [sub, ...(s.submissions[formId] || []).filter((x) => x.id !== sub.id)]
          },
          mySubmissions: [sub, ...s.mySubmissions.filter((x) => x.id !== sub.id)]
        }));
        return sub;
      }

      if (res.status >= 400 && res.status < 500) {
        const errBody = await res.text();
        let message = `Form validation failed (${res.status}).`;
        let fieldErrors: Record<string, string> | undefined;
        try {
          const parsed = JSON.parse(errBody);
          if (parsed?.error) message = parsed.error;
          else if (parsed?.detail) message = parsed.detail;
          if (parsed?.errors && typeof parsed.errors === 'object') {
            fieldErrors = {};
            for (const [k, msgs] of Object.entries(parsed.errors)) {
              if (Array.isArray(msgs) && msgs.length > 0) fieldErrors[k] = String(msgs[0]);
            }
          }
        } catch {
          if (errBody) message = errBody;
        }
        const validationErr = new Error(message) as Error & { fieldErrors?: Record<string, string> };
        validationErr.fieldErrors = fieldErrors;
        throw validationErr;
      }
    }

    if (form.linkedSmartObjectId) {
      await repo.addSmartObjectRecord(form.linkedSmartObjectId, {
        ...data,
        SubmittedAt: new Date().toISOString().slice(0, 10)
      });
    }

    let linkedInstanceId: string | null = null;
    if (form.linkedWorkflowKey) {
      const started = await repo.startInstance(form.linkedWorkflowKey, userEmail, data);
      linkedInstanceId = started.id;
    }

    const now = new Date().toISOString();
    const demoSub: SmartFormSubmission = {
      id: draftId || `SUB-${Math.floor(1000 + Math.random() * 9000)}`,
      smartFormId: formId,
      submittedBy: userEmail,
      data,
      linkedInstanceId,
      submittedAt: now,
      updatedAt: now,
      status: 'Submitted',
      smartFormTitle: form.title,
      smartFormCategory: form.category,
      instanceStatus: linkedInstanceId ? 'RUNNING' : null
    };

    const updatedForms = get().forms.map((f) =>
      f.id === formId ? { ...f, submissionsCount: f.submissionsCount + 1 } : f
    );
    saveDemoForms(updatedForms);

    try {
      const prevRaw = localStorage.getItem(DEMO_SUBMISSIONS_KEY);
      const prev = prevRaw ? JSON.parse(prevRaw) : {};
      const existingList: SmartFormSubmission[] = Array.isArray(prev[formId]) ? prev[formId] : [];
      prev[formId] = [demoSub, ...existingList.filter((x) => x.id !== demoSub.id)];
      localStorage.setItem(DEMO_SUBMISSIONS_KEY, JSON.stringify(prev));
    } catch {
      // ignore
    }

    set((s) => ({
      forms: updatedForms,
      submissions: {
        ...s.submissions,
        [formId]: [demoSub, ...(s.submissions[formId] || []).filter((x) => x.id !== demoSub.id)]
      },
      mySubmissions: [demoSub, ...s.mySubmissions.filter((x) => x.id !== demoSub.id)]
    }));

    return demoSub;
  }
});
