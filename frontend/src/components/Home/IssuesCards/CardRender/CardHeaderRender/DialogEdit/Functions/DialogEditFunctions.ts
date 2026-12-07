// Node modules
import React from "react";

// Custom modules
import { handleClose } from "../../Functions/CardHeaderFunctions";
import {
  uploadIssuePhoto,
  type PhotoUploadForm,
} from "../../../../../PostIssue/Functions/uploadPhoto";

// Types
import type { SelectChangeEvent } from "@mui/material/Select";

type PutBody = {
  title: string | null;
  category: string | null;
  description: string | null;
  status: string;
  uploadId?: string;
  removePhoto?: boolean;
};

const handleChange = (
  event: SelectChangeEvent,
  setCategory: React.Dispatch<React.SetStateAction<string | null>>,
) => {
  setCategory(event.target.value);
};

async function handleEditPost(
  e: React.SubmitEvent<HTMLFormElement>,
  token: string | null,
  canManageIssue: boolean,
  setError: React.Dispatch<React.SetStateAction<string>>,
  postId: number | null,
  loading: boolean | null,
  issueEditTitle: string | null,
  category: string | null,
  issueDescription: string | null,
  replacementFile: File | null,
  removePhoto: boolean,
  apiCall: <T>(
    method: string,
    endpoint: string,
    headers: Headers,
    body?: object,
  ) => Promise<T>,
  setAnchorEl: React.Dispatch<React.SetStateAction<HTMLElement | null>>,
  setRenderPosts: React.Dispatch<React.SetStateAction<boolean>>,
  closeEditDialog: () => void,
): Promise<void> {
  e.preventDefault();
  if (!canManageIssue) {
    setError("You can only edit your own issues.");
    return;
  }
  if (!postId) {
    setError("Issue doesn' have an id");
    return;
  }
  if (loading) return;

  setError("");

  const body: PutBody = {
    title: issueEditTitle,
    category: category,
    description: issueDescription,
    status: "created",
  };

  const requestHeaders = new Headers();
  requestHeaders.set("Content-Type", "application/json");

  if (token) {
    requestHeaders.set("Authorization", token);
  }

  try {
    if (replacementFile) {
      const form = await apiCall<PhotoUploadForm>(
        "POST",
        "issue-photo-uploads",
        requestHeaders,
        { contentType: replacementFile.type, size: replacementFile.size },
      );

      body.uploadId = await uploadIssuePhoto(replacementFile, form);
    } else if (removePhoto) {
      body.removePhoto = true;
    }
    const res = await apiCall("PUT", `issues/${postId}`, requestHeaders, body);
    console.log(res);
    handleClose(setAnchorEl);
    setRenderPosts((prev) => !prev);
    closeEditDialog();
  } catch (caughtError) {
    setError(
      caughtError instanceof Error
        ? caughtError.message
        : "Could not delete the post.",
    );
  }
}

export { handleChange, handleEditPost };
