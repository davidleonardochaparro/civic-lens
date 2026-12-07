const { paginateListObjectsV2 } = require("@aws-sdk/client-s3");
const { s3, bucketName } = require("./s3");

async function* listOlderPublishedPhotoKeys() {
  const cutoff = Date.now() - 24 * 60 * 60 * 1000;
  const pages = paginateListObjectsV2(
    { client: s3 },
    { Bucket: bucketName, Prefix: "issue-photos/" },
  );

  for await (const page of pages) {
    for (const object of page.Contents ?? []) {
      if (object.Key && object.LastModified?.getTime() < cutoff) {
        yield object.Key;
      }
    }
  }
}

module.exports = { listOlderPublishedPhotoKeys };
