// Node modules
const { randomUUID } = require("node:crypto");
const { PutObjectCommand } = require("@aws-sdk/client-s3");

// Custom modules
const { s3, bucketName } = require("./s3");
const { readPendingPhoto } = require("./readPendingPhoto");
const { prepareIssuePhoto } = require("./prepareIssuePhoto");

async function publishIssuePhoto(userId, uploadId) {
  const bytes = await readPendingPhoto(userId, uploadId);
  const { body, contentType, extension } = await prepareIssuePhoto(bytes);
  const photoKey = `issue-photos/${randomUUID()}.${extension}`;

  await s3.send(
    new PutObjectCommand({
      Bucket: bucketName,
      Key: photoKey,
      Body: body,
      ContentType: contentType,
    }),
  );

  return photoKey;
}

module.exports = { publishIssuePhoto };
