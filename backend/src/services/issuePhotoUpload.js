// Node modules
const { randomUUID } = require("node:crypto");
const { createPresignedPost } = require("@aws-sdk/s3-presigned-post");

// Custom modules
const { s3, bucketName } = require("./s3");

// Constants
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

function getPendingPhotoKey(userId, uploadId) {
  return `pending/${userId}/${uploadId}`;
}

async function createIssuePhotoUpload(userId, contentType) {
  if (!["image/jpeg", "image/png"].includes(contentType)) {
    throw new Error("Choose a JPEG or PNG image.");
  }

  const uploadId = randomUUID();
  const key = getPendingPhotoKey(userId, uploadId);

  const { url, fields } = await createPresignedPost(s3, {
    Bucket: bucketName,
    Key: key,
    Fields: { "Content-Type": contentType },
    Conditions: [["content-length-range", 1, MAX_PHOTO_BYTES]],
    Expires: 300,
  });

  return { uploadId, url, fields };
}

module.exports = {
  createIssuePhotoUpload,
  getPendingPhotoKey,
  MAX_PHOTO_BYTES,
};
