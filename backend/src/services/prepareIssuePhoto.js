const sharp = require("sharp");

async function prepareIssuePhoto(bytes) {
  const image = sharp(bytes, { limitInputPixels: 32_000_000 });
  const { format } = await image.metadata();

  if (format !== "jpeg" && format !== "png") {
    throw new Error("The photo must be a JPEG or PNG image.");
  }

  const body = await image.autoOrient().toBuffer();

  return {
    body,
    contentType: `image/${format}`,
    extension: format === "jpeg" ? "jpg" : "png",
  };
}

module.exports = { prepareIssuePhoto };
