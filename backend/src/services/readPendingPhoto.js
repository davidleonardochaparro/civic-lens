// Node modules
const { GetObjectCommand } = require("@aws-sdk/client-s3");

// Custom modules
const { s3, bucketName } = require("./s3");
const { getPendingPhotoKey, MAX_PHOTO_BYTES } = require("./issuePhotoUpload");

async function readPendingPhoto(userId, uploadId) {
  const { Body, ContentLength } = await s3.send(
    new GetObjectCommand({
      Bucket: bucketName,
      Key: getPendingPhotoKey(userId, uploadId),
    }),
  );

  if (!Body) {
    throw new Error("S3 returned no photo data.");
  }

  if (
    !Number.isSafeInteger(ContentLength) ||
    ContentLength < 1 ||
    ContentLength > MAX_PHOTO_BYTES
  ) {
    Body.destroy();
    throw new Error("The stored photo must be between 1 byte and 5 MiB");
  }

  return Buffer.from(await Body.transformToByteArray());
}

module.exports = { readPendingPhoto };
