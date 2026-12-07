import { useState } from "react";
import { useEffect } from "react";
import type { ChangeEvent } from "react";
import DialogContentText from "@mui/material/DialogContentText";
import Box from "@mui/material/Box";

type ImgUploadProps = {
  file: File | null;
  onFileChange: (file: File | null) => void;
};

export default function ImgUpload({ file, onFileChange }: ImgUploadProps) {
  const [url, setUrl] = useState<string>("");
  const [fileError, setFileError] = useState("");

  function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const selected = input.files?.[0] ?? null;
    let message = "";

    if (selected) {
      if (!["image/jpeg", "image/png"].includes(selected.type)) {
        message = "Choose a JPEG or PNG image.";
      } else if (selected.size === 0) {
        message = "Choose a non-empty image.";
      } else if (selected.size > 5 * 1024 * 1024) {
        message = "The image must be 5 MiB or smaller.";
      }
    }

    input.setCustomValidity(message);
    setFileError(message);
    onFileChange(message ? null : selected);
  }

  useEffect(() => {
    if (!file) {
      setUrl("");
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    setUrl(previewUrl);

    return () => URL.revokeObjectURL(previewUrl);
  }, [file]);

  return (
    <>
      <input
        type="file"
        id="image-file"
        name="image"
        accept="image/png, image/jpeg, image/jpg"
        onChange={handleFile}
      />
      {fileError && (
        <DialogContentText role="alert" color="error">
          {fileError}
        </DialogContentText>
      )}
      {file && url && (
        <Box>
          <Box>
            <DialogContentText>File name: {file.name}</DialogContentText>
            <DialogContentText>
              Size: {(file.size / 1024).toFixed(2)} KB
            </DialogContentText>
            <DialogContentText>Type: {file.type}</DialogContentText>
          </Box>
          <Box>
            <img src={url} style={{ maxWidth: "100%" }} />
          </Box>
        </Box>
      )}
    </>
  );
}
