const cloudinary = require("../config/cloudinary");
const streamifier = require("streamifier");

exports.uploadToCloudinary = (fileBuffer, folder = "chat-media") => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      { folder, resource_type: "auto" },
      (error, result) => {
        if (error) return reject(error);
        resolve(result.secure_url);
      }
    );
    // Pipe buffer into Cloudinary's upload stream
    streamifier.createReadStream(fileBuffer).pipe(uploadStream);
  });
};