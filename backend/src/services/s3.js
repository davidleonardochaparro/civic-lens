const { S3Client } = require("@aws-sdk/client-s3");
const { awsConfig } = require("../config/index.js");

const s3 = new S3Client({ region: awsConfig.REGION });
const bucketName = awsConfig.S3_BUCKET;

module.exports = { s3, bucketName };
