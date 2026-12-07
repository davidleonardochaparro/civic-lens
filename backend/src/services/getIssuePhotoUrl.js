const { GetObjectCommand } = require("@aws-sdk/client-s3");
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");
const { s3, bucketName } = require("./s3");

async function getIssuePhotoUrl(photoKey) {
  if (!photoKey) return null;

  const command = new GetObjectCommand({
    Bucket: bucketName,
    Key: photoKey,
  });

  return getSignedUrl(s3, command, { expiresIn: 15 * 60 });
}

module.exports = { getIssuePhotoUrl };
