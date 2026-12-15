import { v2 as cloudinary } from "cloudinary";
import streamifier from "streamifier";
import dotenv from "dotenv";

dotenv.config();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Multer gives us the uploaded file as a Buffer in memory (see routes/messageRoutes.js).
// Cloudinary's SDK expects either a file path or a stream, not a raw buffer,
// so "streamifier" converts the buffer into a readable stream on the fly.
// This function wraps that in a Promise so we can simply `await` it in the controller.
export const uploadBufferToCloudinary = (buffer, folder = "counseling-hub") => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      { folder, resource_type: "auto" }, // "auto" lets Cloudinary detect image/video/pdf etc.
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );
    streamifier.createReadStream(buffer).pipe(uploadStream);
  });
};

export default cloudinary;
