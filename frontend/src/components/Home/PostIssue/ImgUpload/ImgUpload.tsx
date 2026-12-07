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

  function handleFile(event: ChangeEvent<HTMLInputElement>) {
    onFileChange(event.target.files?.[0] ?? null);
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
