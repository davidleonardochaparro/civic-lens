const { GetObjectCommand } = require("@aws-sdk/client-s3");
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");
const { s3, bucketName } = require("./s3");

const PHOTO_URL_TTL_SECONDS = 15 * 60;

async function getIssuePhotoUrl(photoKey) {
  if (!photoKey) return null;

  try {
    const command = new GetObjectCommand({
      Bucket: bucketName,
      Key: photoKey,
    });

    // "return await" (not just "return") so a rejection is caught below
    return await getSignedUrl(s3, command, {
      expiresIn: PHOTO_URL_TTL_SECONDS,
    });
  } catch (error) {
    // A photo that cannot be signed must not take the whole feed down.
    console.error(
      "Could not sign issue photo URL",
      photoKey,
      error instanceof Error ? `${error.name}: ${error.message}` : error,
    );
    return null;
  }
}

module.exports = { getIssuePhotoUrl };
