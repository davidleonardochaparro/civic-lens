const { DeleteObjectCommand } = require("@aws-sdk/client-s3");
const { s3, bucketName } = require("./s3");

async function deletePublishedPhoto(photoKey) {
  if (typeof photoKey !== "string" || !photoKey.startsWith("issue-photos/")) {
    throw new Error("Expected a published issue photo key.");
  }

  await s3.send(
    new DeleteObjectCommand({
      Bucket: bucketName,
      Key: photoKey,
    }),
  );
}

module.exports = { deletePublishedPhoto };
