const { attributesValidation, norm } = require("../helpers/validIssueHelper");

function isValidUploadId(value) {
  const uuidV4 =
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
  return typeof value === "string" && uuidV4.test(value);
}

const entriesValidation = (req, res, next) => {
  const { title, description, category, status } = req.body;
  // Validation helper call
  const validationResult = attributesValidation(
    title,
    description,
    category,
    status,
  );

  if (validationResult.error) {
    return res
      .status(validationResult.error.status)
      .json({ message: validationResult.error.message });
  }

  const { uploadId } = req.body;

  if (uploadId !== undefined) {
    if (!isValidUploadId(uploadId)) {
      return res.status(400).json({ message: "Invalid photo upload ID." });
    }

    req.uploadId = uploadId;
  }

  const newIssue = { ...validationResult.data };
  // Attach the issue to the request
  req.newIssue = newIssue;
  next();
};

const bodyNormalized = (req, res, next) => {
  const { title, description, category, status, uploadId, removePhoto } =
    req.body ?? {};

  if (uploadId !== undefined && !isValidUploadId(uploadId)) {
    return res.status(400).json({ message: "Invalid photo upload ID." });
  }

  if (removePhoto !== undefined && typeof removePhoto !== "boolean") {
    return res.status(400).json({ message: "removePhoto must be a boolean." });
  }

  if (uploadId !== undefined && removePhoto === true) {
    return res
      .status(400)
      .json({ message: "Choose either replacement or removal." });
  }

  const hasPhotoChange = uploadId !== undefined || removePhoto === true;

  // Validation helper call
  const validationResult = norm(
    title,
    description,
    category,
    status,
    hasPhotoChange,
  );

  if (validationResult.error) {
    return res
      .status(validationResult.error.status)
      .json({ message: validationResult.error.message });
  }

  const newIssue = validationResult.data;
  req.newIssue = newIssue;
  req.uploadId = uploadId;
  req.removePhoto = removePhoto === true;
  next();
};

module.exports = { entriesValidation, bodyNormalized };
