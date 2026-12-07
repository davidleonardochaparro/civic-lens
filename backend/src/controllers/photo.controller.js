const {
  createIssuePhotoUpload,
  MAX_PHOTO_BYTES,
} = require("../services/issuePhotoUpload");

async function requestIssuePhotoUpload(req, res) {
  const { contentType, size } = req.body ?? {};

  if (!["image/jpeg", "image/png"].includes(contentType)) {
    return res.status(400).json({ message: "Choose a JPEG or PNG image." });
  }

  if (!Number.isSafeInteger(size) || size < 1) {
    return res.status(400).json({ message: "Choose a non-empty image." });
  }

  if (size > MAX_PHOTO_BYTES) {
    return res
      .status(413)
      .json({ message: "The image must be 5 MiB or smaller." });
  }

  const upload = await createIssuePhotoUpload(req.user.id, contentType);
  return res.set("Cache-Control", "no-store").status(200).json(upload);
}

module.exports = { requestIssuePhotoUpload };
