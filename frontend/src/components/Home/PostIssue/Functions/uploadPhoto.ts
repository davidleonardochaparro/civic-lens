export type PhotoUploadForm = {
  uploadId: string;
  url: string;
  fields: Record<string, string>;
};

export async function uploadIssuePhoto(file: File, form: PhotoUploadForm) {
  const body = new FormData();

  for (const [name, value] of Object.entries(form.fields)) {
    body.append(name, value);
  }
  body.append("file", file);

  const response = await fetch(form.url, { method: "POST", body });

  if (!response.ok) {
    throw new Error(`Photo upload failed (HTTP ${response.status}).`);
  }

  return form.uploadId;
}
